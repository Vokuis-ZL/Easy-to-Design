import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactElement, ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  CreditCard,
  Heart,
  Info,
  Lock,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Trash,
  Truck,
  Wallet,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { cn } from '@/lib/utils'
import {
  Alert,
  Badge,
  Button,
  Card,
  Progress,
  Segmented,
  Separator,
  Spinner,
} from '@/components/ui/primitives'
import { Checkbox, Field, Input, Label, RadioGroup, RadioItem, Select } from '@/components/ui/inputs'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  EmptyState,
  Steps,
  Timeline,
  tableVariants,
} from '@/components/ui/data'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/overlays'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const longDayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

const DAY_MS = 86_400_000
const BASE_DAY = Date.UTC(2026, 2, 23)
const TAX_RATE = 0.0825
const FREE_SHIPPING_MIN = 150

function price(value: number): string {
  return currency.format(value)
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function dateLabel(stamp: number): string {
  return dayFormat.format(new Date(stamp))
}

function longDateLabel(stamp: number): string {
  return longDayFormat.format(new Date(stamp))
}

type ArtKind = 'lamp' | 'headphones' | 'coffee' | 'skillet' | 'speaker' | 'duvet'

const ART_FILLS: Record<ArtKind, string> = {
  lamp: 'bg-gradient-to-br from-primary/20 via-surface-2 to-bg',
  headphones: 'bg-gradient-to-tr from-accent/18 via-surface to-bg',
  coffee: 'bg-gradient-to-bl from-surface-2 via-primary/12 to-bg',
  skillet: 'bg-gradient-to-br from-surface via-accent/16 to-bg',
  speaker: 'bg-gradient-to-tl from-primary/16 via-surface-2 to-bg',
  duvet: 'bg-gradient-to-t from-surface-2 via-surface to-primary/8',
}

const ART_PATHS: Record<ArtKind, string[]> = {
  lamp: ['M24 80h48', 'M48 80V46', 'M48 46 33 27', 'M21 17h24l7 12H14z', 'M30 84h36'],
  headphones: [
    'M22 58V45a26 26 0 0 1 52 0v13',
    'M18 56a7 7 0 0 1 14 0v14a7 7 0 0 1-14 0z',
    'M64 56a7 7 0 0 1 14 0v14a7 7 0 0 1-14 0z',
    'M25 26 30 13h10',
  ],
  coffee: [
    'M30 34h36L52 58h-8z',
    'M32 66h32',
    'M38 74h20',
    'M42 24c4 4-4 8 0 12',
    'M54 24c4 4-4 8 0 12',
  ],
  skillet: ['M26 34a22 22 0 1 0 44 0a22 22 0 1 0-44 0', 'M70 28h14', 'M22 76h44'],
  speaker: ['M33 20h30v56H33z', 'M48 44a9 9 0 1 0 0.1 0', 'M41 30h2', 'M53 30h2', 'M42 66h12'],
  duvet: ['M20 44h56v28H20z', 'M26 36h44v28', 'M34 52h28', 'M20 62h56'],
}

function ProductArt({
  kind,
  label,
  className,
  compact = false,
}: {
  kind: ArtKind
  label: string
  className?: string
  compact?: boolean
}): ReactElement {
  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-md border border-line',
        ART_FILLS[kind],
        className,
      )}
    >
      <div className="absolute inset-0" aria-hidden>
        <div className="absolute -top-10 -right-8 size-28 rounded-full bg-primary/12" />
        <div className="absolute -bottom-12 -left-6 size-24 rounded-full bg-accent/10" />
      </div>
      {compact ? null : (
        <svg viewBox="0 0 96 96" className="relative h-full w-full p-3" aria-hidden focusable="false">
          <g fill="none" strokeWidth={1.25} strokeLinecap="round" className="stroke-primary/60">
            {ART_PATHS[kind].map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </svg>
      )}
      <span className="absolute bottom-1.5 left-2 font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">
        {label}
      </span>
    </div>
  )
}

function Stars({ value, count }: { value: number; count: number }): ReactElement {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex items-center gap-px" aria-hidden>
        {[0, 1, 2, 3, 4].map((index) => (
          <svg
            key={index}
            viewBox="0 0 20 20"
            className={cn(
              'size-3',
              index < Math.round(value)
                ? 'fill-warning text-warning'
                : 'fill-transparent text-line-strong',
            )}
          >
            <path d="M10 1.6l2.47 5.34 5.83.72-4.26 4.02 1.09 5.76L10 14.78l-5.13 2.66 1.09-5.76L1.7 7.66l5.83-.72z" />
          </svg>
        ))}
      </span>
      <span className="text-[11px] text-subtle tabular-nums">
        {value.toFixed(1)} · {count.toLocaleString('en-US')} reviews
      </span>
    </span>
  )
}

function PriceTag({
  now,
  compareAt,
  className,
}: {
  now: number
  compareAt?: number
  className?: string
}): ReactElement {
  const off = compareAt !== undefined && compareAt > now
  const percent = off ? Math.round(((compareAt - now) / compareAt) * 100) : 0
  return (
    <span className={cn('flex flex-wrap items-baseline gap-1.5', className)}>
      <span className="font-display text-[15px] font-semibold tracking-tight text-fg tabular-nums">
        {price(now)}
      </span>
      {off ? (
        <>
          <span className="text-xs text-subtle line-through tabular-nums">{price(compareAt)}</span>
          <Badge tone="danger" size="sm">
            −{percent}%
          </Badge>
        </>
      ) : null}
    </span>
  )
}

function Stepper({
  value,
  onChange,
  min = 1,
  max = 9,
  label,
}: {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  label: string
}): ReactElement {
  return (
    <div className="inline-flex items-center rounded-md border border-line bg-surface-2">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
        className="flex size-7 cursor-pointer items-center justify-center rounded-l-md text-muted transition-colors hover:bg-elevated hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="w-7 text-center font-mono text-[13px] text-fg tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
        className="flex size-7 cursor-pointer items-center justify-center rounded-r-md text-muted transition-colors hover:bg-elevated hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}

interface ShopProduct {
  id: string
  name: string
  brand: string
  category: 'Audio' | 'Kitchen' | 'Workspace' | 'Home'
  price: number
  compareAt?: number
  rating: number
  reviews: number
  badge?: string
  art: ArtKind
  blurb: string
}

const CATALOGUE: ShopProduct[] = [
  {
    id: 'aalto-lamp',
    name: 'Aalto Desk Lamp',
    brand: 'Halden',
    category: 'Workspace',
    price: 148,
    compareAt: 189,
    rating: 4.7,
    reviews: 213,
    badge: 'Best seller',
    art: 'lamp',
    blurb: 'Anodised aluminium arm, 2700K dimmable head, magnetic cable management.',
  },
  {
    id: 'kestrel-can',
    name: 'Kestrel Over-Ear',
    brand: 'Halden',
    category: 'Audio',
    price: 329,
    compareAt: 389,
    rating: 4.8,
    reviews: 1042,
    badge: 'New',
    art: 'headphones',
    blurb: '40 mm bio-cellulose drivers, 38 h battery, memory-foam earcups.',
  },
  {
    id: 'meridian-pour',
    name: 'Meridian Pour-Over Set',
    brand: 'Ferrous & Co',
    category: 'Kitchen',
    price: 86,
    rating: 4.5,
    reviews: 388,
    art: 'coffee',
    blurb: 'Stoneware cone, walnut collar and a 600 ml borosilicate carafe.',
  },
  {
    id: 'foundry-skillet',
    name: 'Foundry Skillet 26 cm',
    brand: 'Foundry',
    category: 'Kitchen',
    price: 124,
    compareAt: 152,
    rating: 4.9,
    reviews: 654,
    badge: 'Low stock',
    art: 'skillet',
    blurb: 'Machine-smoothed cast iron, pre-seasoned with flaxseed oil.',
  },
  {
    id: 'lumen-speaker',
    name: 'Lumen Desk Speaker',
    brand: 'Halden',
    category: 'Audio',
    price: 212,
    rating: 4.3,
    reviews: 96,
    art: 'speaker',
    blurb: 'Two-way 3″ woofer, 0.75″ silk tweeter, 24-bit USB-C input.',
  },
  {
    id: 'solace-duvet',
    name: 'Solace Linen Duvet',
    brand: 'Northwind Home',
    category: 'Home',
    price: 268,
    compareAt: 310,
    rating: 4.6,
    reviews: 281,
    badge: 'Free returns',
    art: 'duvet',
    blurb: 'Stonewashed European flax, queen size, breathable for summer nights.',
  },
]

function findProduct(id: string): ShopProduct {
  const found = CATALOGUE.find((item) => item.id === id)
  return found ?? CATALOGUE[0]
}

interface CartLine {
  id: string
  productId: string
  qty: number
  variant?: string
}

interface LineRow {
  label: ReactNode
  amount: number
  tone?: 'muted' | 'success' | 'primary'
  strong?: boolean
}

function SummaryRows({ rows, total }: { rows: LineRow[]; total: number }): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((row, index) => (
        <div key={index} className="flex items-center justify-between gap-3">
          <span className={cn('text-[13px]', row.strong ? 'text-fg' : 'text-muted')}>{row.label}</span>
          <span
            className={cn(
              'font-mono text-[13px] tabular-nums',
              row.strong && 'text-[15px] text-fg',
              !row.strong && row.tone === 'success' && 'text-success',
              !row.strong && row.tone === 'muted' && 'text-subtle',
              !row.strong && !row.tone && 'text-fg',
            )}
          >
            {price(row.amount)}
          </span>
        </div>
      ))}
      <Separator className="my-1.5" />
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-fg">Total</span>
        <span className="font-display text-lg font-semibold tracking-tight text-fg tabular-nums">
          {price(total)}
        </span>
      </div>
    </div>
  )
}

function ProductGrid(): ReactElement {
  const [sort, setSort] = useState<'featured' | 'price-low' | 'rating'>('featured')
  const [saved, setSaved] = useState<string[]>(['solace-duvet'])
  const [cart, setCart] = useState<Record<string, number>>({})

  const rows = useMemo(() => {
    if (sort === 'price-low') return [...CATALOGUE].sort((a, b) => a.price - b.price)
    if (sort === 'rating') return [...CATALOGUE].sort((a, b) => b.rating - a.rating)
    return CATALOGUE
  }, [sort])

  const cartCount = Object.values(cart).reduce((sum, count) => sum + count, 0)

  const toggleSaved = (id: string): void => {
    setSaved((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    )
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
            Halden — Spring edit
          </h3>
          <p className="text-[11px] text-subtle">
            {rows.length} pieces · free standard delivery over {price(FREE_SHIPPING_MIN)}
          </p>
        </div>
        <Segmented<'featured' | 'price-low' | 'rating'>
          size="sm"
          value={sort}
          onChange={setSort}
          label="Sort products"
          options={[
            { value: 'featured', label: 'Featured' },
            { value: 'price-low', label: 'Price' },
            { value: 'rating', label: 'Rating' },
          ]}
        />
        <Badge tone="neutral" size="sm" className="ml-auto">
          <ShoppingBag className="size-3" aria-hidden />
          {cartCount} in bag
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((item) => {
          const inCart = cart[item.id] ?? 0
          const isSaved = saved.includes(item.id)
          return (
            <Card key={item.id} interactive className="flex flex-col p-2.5">
              <div className="relative">
                <ProductArt kind={item.art} label={item.brand} className="h-28 w-full" />
                {item.badge ? (
                  <Badge tone={item.badge === 'Low stock' ? 'warning' : 'primary'} size="sm" className="absolute top-2 left-2">
                    {item.badge}
                  </Badge>
                ) : null}
                <button
                  type="button"
                  onClick={() => toggleSaved(item.id)}
                  aria-pressed={isSaved}
                  aria-label={`${isSaved ? 'Remove' : 'Save'} ${item.name}`}
                  className={cn(
                    'absolute top-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-md border border-line bg-surface/80 backdrop-blur-sm transition-colors',
                    isSaved ? 'text-primary' : 'text-subtle hover:text-fg',
                  )}
                >
                  <Heart className={cn('size-3.5', isSaved && 'fill-primary')} aria-hidden />
                </button>
              </div>

              <div className="mt-2.5 flex min-w-0 flex-1 flex-col gap-1">
                <p className="truncate text-[13px] font-medium text-fg">{item.name}</p>
                <p className="line-clamp-2 text-[11px] leading-snug text-subtle">{item.blurb}</p>
                <Stars value={item.rating} count={item.reviews} />
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <PriceTag now={item.price} compareAt={item.compareAt} />
                <Button
                  size="xs"
                  variant={inCart > 0 ? 'secondary' : 'primary'}
                  onClick={() =>
                    setCart((previous) => ({ ...previous, [item.id]: (previous[item.id] ?? 0) + 1 }))
                  }
                >
                  {inCart > 0 ? (
                    <>
                      <Check className="size-3.5" aria-hidden />
                      {inCart}
                    </>
                  ) : (
                    'Add'
                  )}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function ProductDetail(): ReactElement {
  const item = findProduct('foundry-skillet')
  const [thumb, setThumb] = useState(0)
  const [colour, setColour] = useState(0)
  const [size, setSize] = useState(1)
  const [qty, setQty] = useState(1)

  const sizes = ['20 cm', '24 cm', '26 cm', '28 cm']
  const colours = [
    { name: 'Charcoal', className: 'bg-surface-2 border-line-strong' },
    { name: 'Sandstone', className: 'bg-accent/70 border-accent/40' },
    { name: 'Oxblood', className: 'bg-primary/60 border-primary/30' },
  ]
  const sizeSurcharge = [0, 0, 14, 22][size]
  const unit = item.price + sizeSurcharge
  const lineTotal = round2(unit * qty)
  const shots = ['Front', 'Handle', 'Base', 'Seasoned']

  return (
    <div className="flex w-full flex-col gap-3">
      <nav className="flex items-center gap-1 text-[11px] text-subtle">
        <span>Shop</span>
        <ChevronRight className="size-3" aria-hidden />
        <span>Kitchen</span>
        <ChevronRight className="size-3" aria-hidden />
        <span className="text-fg">{item.name}</span>
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex gap-2">
          <div className="flex shrink-0 gap-1.5 sm:flex-col">
            {shots.map((shot, index) => (
              <button
                key={shot}
                type="button"
                onClick={() => setThumb(index)}
                aria-pressed={thumb === index}
                aria-label={`View ${shot.toLowerCase()} shot`}
                className={cn(
                  'w-14 cursor-pointer overflow-hidden rounded-md border p-0.5 transition-colors',
                  thumb === index ? 'border-primary' : 'border-line hover:border-line-strong',
                )}
              >
                <ProductArt
                  kind={item.art}
                  label={String(index + 1)}
                  compact
                  className={cn('h-10 w-full', thumb === index ? 'opacity-100' : 'opacity-60')}
                />
              </button>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <ProductArt kind={item.art} label={shots[thumb]} className="h-48 w-full sm:h-56" />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] tracking-[0.14em] text-subtle uppercase">{item.brand}</span>
            <h3 className="font-display text-base font-semibold tracking-tight text-fg">{item.name}</h3>
            <Stars value={item.rating} count={item.reviews} />
          </div>

          <PriceTag now={unit} compareAt={item.compareAt} />
          <p className="text-[13px] leading-relaxed text-balance text-muted">{item.blurb}</p>

          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] text-subtle">
              Finish — <span className="text-fg">{colours[colour].name}</span>
            </Label>
            <div className="flex items-center gap-1.5">
              {colours.map((option, index) => (
                <button
                  key={option.name}
                  type="button"
                  onClick={() => setColour(index)}
                  aria-pressed={colour === index}
                  aria-label={option.name}
                  className={cn(
                    'size-6 cursor-pointer rounded-full border transition-[transform,box-shadow]',
                    option.className,
                    colour === index && 'ring-2 ring-primary/60 ring-offset-2 ring-offset-[var(--atlas-bg)]',
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] text-subtle">Diameter</Label>
            <div className="flex flex-wrap gap-1.5">
              {sizes.map((option, index) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSize(index)}
                  aria-pressed={size === index}
                  className={cn(
                    'cursor-pointer rounded-md border px-2.5 py-1 text-xs transition-colors',
                    size === index
                      ? 'border-transparent bg-primary text-primary-fg'
                      : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  {option}
                  {index > 2 ? (
                    <span className={cn('ml-1 font-mono text-[10px]', size === index ? 'opacity-80' : 'text-subtle')}>
                      +{price([0, 0, 14, 22][index]).replace('$', '$')}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Stepper value={qty} onChange={setQty} max={8} label={`quantity of ${item.name}`} />
            <Button size="sm">
              <ShoppingBag className="size-4" aria-hidden />
              Add {qty} to bag · {price(lineTotal)}
            </Button>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-line pt-3 text-[11px] text-subtle">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-3.5" aria-hidden />
              Order within 4 h for delivery Thu 26 Mar
            </span>
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw className="size-3.5" aria-hidden />
              30-day returns · 2-year manufacturing warranty
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SizeOption {
  id: string
  label: string
  surcharge: number
}

const VARIANT_SIZES: SizeOption[] = [
  { id: 's', label: 'S', surcharge: 0 },
  { id: 'm', label: 'M', surcharge: 0 },
  { id: 'l', label: 'L', surcharge: 20 },
  { id: 'xl', label: 'XL', surcharge: 20 },
  { id: 'xxl', label: 'XXL', surcharge: 44 },
]

const VARIANT_COLOURS = [
  { id: 'graphite', name: 'Graphite', surcharge: 0, swatch: 'bg-surface-2 border-line-strong' },
  { id: 'sand', name: 'Sand', surcharge: 12, swatch: 'bg-accent/70 border-accent/40' },
  { id: 'sage', name: 'Sage', surcharge: 12, swatch: 'bg-primary/50 border-primary/30' },
  { id: 'cobalt', name: 'Cobalt', surcharge: 26, swatch: 'bg-primary border-primary/40' },
]

const VARIANT_STOCK: Record<string, number> = {
  's-graphite': 8,
  's-sand': 3,
  's-sage': 0,
  's-cobalt': 5,
  'm-graphite': 14,
  'm-sand': 7,
  'm-sage': 4,
  'm-cobalt': 0,
  'l-graphite': 6,
  'l-sand': 11,
  'l-sage': 2,
  'l-cobalt': 9,
  'xl-graphite': 0,
  'xl-sand': 5,
  'xl-sage': 3,
  'xl-cobalt': 1,
  'xxl-graphite': 2,
  'xxl-sand': 0,
  'xxl-sage': 1,
  'xxl-cobalt': 4,
}

function VariantPicker(): ReactElement {
  const item = findProduct('kestrel-can')
  const [size, setSize] = useState('m')
  const [colour, setColour] = useState('graphite')
  const [qty, setQty] = useState(1)

  const sizeOption = VARIANT_SIZES.find((entry) => entry.id === size) ?? VARIANT_SIZES[1]
  const colourOption =
    VARIANT_COLOURS.find((entry) => entry.id === colour) ?? VARIANT_COLOURS[0]
  const stock = VARIANT_STOCK[`${size}-${colour}`] ?? 0
  const unit = round2(item.price + sizeOption.surcharge + colourOption.surcharge)
  const total = round2(unit * qty)
  const availablePairs = VARIANT_SIZES.flatMap((s) =>
    VARIANT_COLOURS.map((c) => VARIANT_STOCK[`${s.id}-${c.id}`] ?? 0),
  ).filter((count) => count > 0).length

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-4 p-4 sm:flex-row">
        <ProductArt kind={item.art} label={item.brand} className="h-40 w-full shrink-0 sm:w-44" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-sm font-semibold tracking-tight text-fg">{item.name}</h3>
            <Stars value={item.rating} count={item.reviews} />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-[11px] text-subtle">Colour</Label>
              <span className="text-[11px] text-fg">
                {colourOption.name}
                {colourOption.surcharge > 0 ? ` · +${price(colourOption.surcharge)}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {VARIANT_COLOURS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setColour(option.id)}
                  aria-pressed={colour === option.id}
                  aria-label={option.name}
                  className={cn(
                    'size-7 cursor-pointer rounded-full border transition-shadow',
                    option.swatch,
                    colour === option.id &&
                      'ring-2 ring-primary/60 ring-offset-2 ring-offset-[var(--atlas-bg)]',
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-[11px] text-subtle">Size</Label>
              <button type="button" className="cursor-pointer text-[11px] text-primary hover:underline">
                Size guide
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VARIANT_SIZES.map((option) => {
                const out = (VARIANT_STOCK[`${option.id}-${colour}`] ?? 0) === 0
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={out}
                    onClick={() => setSize(option.id)}
                    aria-pressed={size === option.id}
                    className={cn(
                      'min-w-11 cursor-pointer rounded-md border px-2.5 py-1.5 text-[13px] transition-colors',
                      size === option.id
                        ? 'border-transparent bg-primary text-primary-fg'
                        : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                      out && 'cursor-not-allowed border-dashed opacity-45 hover:border-dashed',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-[11px] text-subtle">Quantity</Label>
              <span
                className={cn(
                  'text-[11px]',
                  stock === 0 ? 'text-danger' : stock <= 3 ? 'text-warning' : 'text-success',
                )}
              >
                {stock === 0
                  ? 'Sold out in this combination'
                  : `${stock} left in ${colourOption.name} / ${sizeOption.label}`}
              </span>
            </div>
            <Progress
              value={(stock / 14) * 100}
              tone={stock === 0 ? 'danger' : stock <= 3 ? 'warning' : 'success'}
              className="h-1.5"
            />
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[13px] text-muted">
            {sizeOption.label} · {colourOption.name} × {qty}
          </span>
          <PriceTag now={unit} compareAt={item.compareAt} />
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[11px]">
          <dt className="text-subtle">Base price</dt>
          <dd className="text-right font-mono text-muted tabular-nums">{price(item.price)}</dd>
          <dt className="text-subtle">Size {sizeOption.label}</dt>
          <dd className="text-right font-mono text-muted tabular-nums">
            {sizeOption.surcharge > 0 ? `+${price(sizeOption.surcharge)}` : 'Included'}
          </dd>
          <dt className="text-subtle">Colour {colourOption.name}</dt>
          <dd className="text-right font-mono text-muted tabular-nums">
            {colourOption.surcharge > 0 ? `+${price(colourOption.surcharge)}` : 'Included'}
          </dd>
          <Separator className="col-span-2 my-1" />
          <dt className="text-[13px] font-medium text-fg">Line total ({qty} × {price(unit)})</dt>
          <dd className="text-right font-mono text-[13px] font-medium text-fg tabular-nums">
            {price(total)}
          </dd>
        </dl>

        <div className="flex flex-wrap items-center gap-2">
          <Stepper value={qty} onChange={setQty} max={Math.max(1, stock)} label="quantity" />
          <Button size="sm" disabled={stock === 0}>
            <ShoppingBag className="size-4" aria-hidden />
            {stock === 0 ? 'Out of stock' : `Add to bag · ${price(total)}`}
          </Button>
          <span className="text-[11px] text-subtle">
            {availablePairs} of {VARIANT_SIZES.length * VARIANT_COLOURS.length} combinations in stock
          </span>
        </div>
      </Card>
    </div>
  )
}

function CartDrawer(): ReactElement {
  const [lines, setLines] = useState<CartLine[]>([
    { id: 'l1', productId: 'aalto-lamp', qty: 1, variant: 'Sandstone' },
    { id: 'l2', productId: 'meridian-pour', qty: 2 },
    { id: 'l3', productId: 'lumen-speaker', qty: 1, variant: 'Walnut' },
  ])

  const detailed = lines.map((line) => ({ line, product: findProduct(line.productId) }))
  const subtotal = round2(
    detailed.reduce((sum, entry) => sum + entry.product.price * entry.line.qty, 0),
  )
  const itemCount = lines.reduce((sum, line) => sum + line.qty, 0)
  const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : 9
  const tax = round2(subtotal * TAX_RATE)
  const remaining = Math.max(0, FREE_SHIPPING_MIN - subtotal)

  const setQty = (id: string, qty: number): void => {
    setLines((previous) => previous.map((line) => (line.id === id ? { ...line, qty } : line)))
  }

  const body = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {lines.length === 0 ? (
          <EmptyState
            className="py-8"
            icon={<ShoppingBag className="size-5" aria-hidden />}
            title="Your bag is empty"
            description="Add a piece from the Spring edit to start a delivery."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {detailed.map(({ line, product }) => (
              <li key={line.id} className="flex items-start gap-2.5 py-2.5 first:pt-0">
                <ProductArt kind={product.art} label={product.brand} className="h-12 w-12 shrink-0" compact />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{product.name}</span>
                    <span className="font-mono text-[13px] text-fg tabular-nums">
                      {price(round2(product.price * line.qty))}
                    </span>
                  </span>
                  <span className="truncate text-[11px] text-subtle">
                    {line.variant ? `${line.variant} · ` : ''}
                    {price(product.price)} each
                  </span>
                  <span className="flex items-center gap-2">
                    <Stepper value={line.qty} onChange={(qty) => setQty(line.id, qty)} label={product.name} />
                    <button
                      type="button"
                      onClick={() =>
                        setLines((previous) => previous.filter((entry) => entry.id !== line.id))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-subtle transition-colors hover:text-danger"
                    >
                      <Trash className="size-3" aria-hidden />
                      Remove
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-subtle">
            {remaining > 0 ? `${price(remaining)} to free delivery` : 'Free delivery unlocked'}
          </span>
          <span className="font-mono text-subtle tabular-nums">
            {price(Math.min(subtotal, FREE_SHIPPING_MIN))} / {price(FREE_SHIPPING_MIN)}
          </span>
        </div>
        <Progress value={(Math.min(subtotal, FREE_SHIPPING_MIN) / FREE_SHIPPING_MIN) * 100} className="h-1.5" />
      </div>

      <SummaryRows
        rows={[
          { label: `Subtotal (${itemCount} items)`, amount: subtotal },
          { label: 'Standard delivery', amount: shipping, tone: shipping === 0 ? 'success' : 'muted' },
          { label: `Estimated tax (${(TAX_RATE * 100).toFixed(3)}%)`, amount: tax, tone: 'muted' },
        ]}
        total={round2(subtotal + shipping + tax)}
      />
    </div>
  )

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
          <ShoppingBag className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-fg">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} in your bag
          </p>
          <p className="text-[11px] text-subtle">
            {remaining > 0
              ? `Spend ${price(remaining)} more for free standard delivery`
              : 'Free standard delivery applied'}
          </p>
        </div>
        <Sheet modal={false}>
          <SheetTrigger asChild>
            <Button size="sm" variant="secondary">
              Open bag
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle className="font-display text-sm font-semibold text-fg">
                Your bag ({itemCount})
              </SheetTitle>
            </SheetHeader>
            <SheetBody>{body}</SheetBody>
            <SheetFooter className="flex-col items-stretch gap-2">
              <Button block>
                Checkout · {price(round2(subtotal + shipping + tax))}
              </Button>
              <p className="text-[11px] text-subtle">
                Taxes are estimated from your delivery country and confirmed at payment.
              </p>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-medium text-fg">In your bag</h3>
          <Badge tone="neutral" size="sm">
            {lines.length} lines
          </Badge>
        </div>
        {body}
      </Card>
    </div>
  )
}

function CartLineItem(): ReactElement {
  const item = findProduct('aalto-lamp')
  const [qty, setQty] = useState(2)
  const [removed, setRemoved] = useState(false)
  const [saved, setSaved] = useState(false)
  const [restored, setRestored] = useState(false)

  const unit = item.price
  const lineTotal = round2(unit * qty)
  const unitWithTax = round2(unit * (1 + TAX_RATE))

  if (removed) {
    return (
      <div className="flex w-full flex-col gap-3">
        <Alert tone="warning" title={`${item.name} removed from your bag`}>
          Saved items stay in your account for 90 days.
        </Alert>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setRemoved(false)
              setRestored(true)
            }}
          >
            <RotateCcw className="size-4" aria-hidden />
            Undo removal
          </Button>
          <Button size="sm" variant="ghost">
            Continue shopping
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <ProductArt kind={item.art} label={item.brand} className="h-20 w-20 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[11px] tracking-[0.14em] text-subtle uppercase">{item.brand}</span>
            <h3 className="truncate text-[13px] font-medium text-fg">{item.name}</h3>
            <p className="truncate text-[11px] text-subtle">
              Sandstone · Ships in 1–2 days · SKU HL-AAL-26
            </p>
            <Stars value={item.rating} count={item.reviews} />
          </div>
          <button
            type="button"
            onClick={() => setRemoved(true)}
            aria-label={`Remove ${item.name} from bag`}
            className="shrink-0 cursor-pointer rounded-xs p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-danger"
          >
            <Trash className="size-4" aria-hidden />
          </button>
        </div>

        <Separator />

        <div className="flex flex-wrap items-center gap-3">
          <Stepper value={qty} onChange={setQty} max={8} label={`quantity of ${item.name}`} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[11px] text-subtle">Line total</span>
            <span className="font-display text-[15px] font-semibold text-fg tabular-nums">
              {price(lineTotal)}
            </span>
          </div>
          <span className="text-[11px] text-subtle tabular-nums">
            {qty} × {price(unit)} · {price(unitWithTax)} incl. tax
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="xs"
            variant="secondary"
            onClick={() => setSaved((value) => !value)}
            aria-pressed={saved}
          >
            <Heart className={cn('size-3.5', saved && 'fill-primary')} aria-hidden />
            {saved ? 'Moved to saved' : 'Move to saved'}
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setQty(1)} disabled={qty === 1}>
            Reduce to one
          </Button>
          {saved ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-success">
              <CircleCheck className="size-3.5" aria-hidden />
              We will tell you if the price drops
            </span>
          ) : null}
        </div>
      </Card>

      {restored ? (
        <Alert tone="success" title="Item restored">
          {qty} × {item.name} is back in your bag for {price(lineTotal)}.
        </Alert>
      ) : null}

      <div className="rounded-md border border-dashed border-line p-3">
        <p className="text-[11px] leading-relaxed text-subtle">
          Moving an item to saved keeps its colour and size. Saved items are never restocked
          automatically — you get one reminder 30 days before it expires.
        </p>
      </div>
    </div>
  )
}

function OrderSummary(): ReactElement {
  const [lines, setLines] = useState<CartLine[]>([
    { id: 's1', productId: 'kestrel-can', qty: 1, variant: 'Graphite / M' },
    { id: 's2', productId: 'solace-duvet', qty: 1 },
    { id: 's3', productId: 'meridian-pour', qty: 3 },
  ])

  const detailed = lines.map((line) => ({ line, product: findProduct(line.productId) }))
  const subtotal = round2(
    detailed.reduce((sum, entry) => sum + entry.product.price * entry.line.qty, 0),
  )
  const compareTotal = round2(
    detailed.reduce(
      (sum, entry) => sum + (entry.product.compareAt ?? entry.product.price) * entry.line.qty,
      0,
    ),
  )
  const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : 9
  const tax = round2(subtotal * TAX_RATE)
  const total = round2(subtotal + shipping + tax)
  const saved = round2(compareTotal - subtotal)

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1.2fr_0.8fr]">
        <Card className="flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h3 className="text-[13px] font-medium text-fg">Order summary</h3>
            <Badge tone="neutral" size="sm">
              {lines.reduce((sum, line) => sum + line.qty, 0)} items
            </Badge>
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {detailed.map(({ line, product }) => (
              <li key={line.id} className="flex items-center gap-3 px-4 py-3">
                <ProductArt kind={product.art} label={product.brand} className="h-11 w-11 shrink-0" compact />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[13px] text-fg">{product.name}</span>
                  <span className="truncate text-[11px] text-subtle">
                    {line.variant ?? product.brand}
                  </span>
                </div>
                <Stepper
                  value={line.qty}
                  onChange={(qty) =>
                    setLines((previous) =>
                      previous.map((entry) =>
                        entry.id === line.id ? { ...entry, qty } : entry,
                      ),
                    )
                  }
                  max={9}
                  label={`quantity of ${product.name}`}
                />
                <span className="w-20 shrink-0 text-right font-mono text-[13px] text-fg tabular-nums">
                  {price(round2(product.price * line.qty))}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2">
            <h3 className="text-[13px] font-medium text-fg">Payment summary</h3>
            <Lock className="size-3.5 text-subtle" aria-hidden />
          </div>
          <SummaryRows
            rows={[
              { label: 'Subtotal', amount: subtotal },
              {
                label: 'Standard delivery',
                amount: shipping,
                tone: shipping === 0 ? 'success' : 'muted',
              },
              {
                label: `Tax (${(TAX_RATE * 100).toFixed(3)}% of ${price(subtotal)})`,
                amount: tax,
                tone: 'muted',
              },
            ]}
            total={total}
          />
          <p className="text-[11px] leading-relaxed text-subtle">
            You save {price(saved)} against list price. Tax is charged on the discounted
            merchandise total, not on delivery.
          </p>
          <Button block>
            Continue to delivery
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </Card>
      </div>

      <Alert tone="info" icon={<Info className="size-4 shrink-0 text-info" aria-hidden />}>
        Changing a quantity recalculates the delivery threshold: free delivery kicks in above{' '}
        {price(FREE_SHIPPING_MIN)}.
      </Alert>
    </div>
  )
}

interface AddressFields {
  name: string
  street: string
  unit: string
  city: string
  postcode: string
  email: string
}

const EMPTY_ADDRESS: AddressFields = {
  name: '',
  street: '',
  unit: '',
  city: '',
  postcode: '',
  email: '',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const POSTCODE_PATTERN = /^\d{5}(-\d{4})?$/

function validateAddress(values: AddressFields): Partial<Record<keyof AddressFields, string>> {
  const errors: Partial<Record<keyof AddressFields, string>> = {}
  if (values.name.trim().length < 2) errors.name = 'Enter the name on the delivery.'
  if (values.street.trim().length < 4) errors.street = 'Enter a street and house number.'
  if (values.city.trim().length < 2) errors.city = 'Enter a city.'
  if (!POSTCODE_PATTERN.test(values.postcode.trim())) errors.postcode = 'Use 5 digits, e.g. 11203.'
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email for the receipt.'
  return errors
}

function CheckoutAddress(): ReactElement {
  const [values, setValues] = useState<AddressFields>(EMPTY_ADDRESS)
  const [country, setCountry] = useState('NL')
  const [newsletter, setNewsletter] = useState(true)
  const [submitted, setSubmitted] = useState(false)

  const errors = validateAddress(values)
  const errorList = Object.entries(errors)
  const valid = errorList.length === 0

  const update = (key: keyof AddressFields, value: string): void => {
    setValues((previous) => ({ ...previous, [key]: value }))
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
              Step 2 of 3 — Delivery address
            </h3>
            <Badge tone={submitted && !valid ? 'danger' : 'neutral'} size="sm">
              {errorList.length === 0 ? 'Ready to continue' : `${errorList.length} to fix`}
            </Badge>
          </div>
          <Steps steps={['Bag', 'Address', 'Payment']} current={1} />
        </div>

        <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name" htmlFor="shop-addr-name" error={errors.name}>
              {(control) => (
                <Input
                  id="shop-addr-name"
                  value={values.name}
                  placeholder="Nadia Roussel"
                  onChange={(event) => update('name', event.target.value)}
                  {...control}
                />
              )}
            </Field>
            <Field label="Email for the receipt" htmlFor="shop-addr-email" error={errors.email}>
              {(control) => (
                <Input
                  id="shop-addr-email"
                  type="email"
                  value={values.email}
                  placeholder="nadia@northwind.dev"
                  onChange={(event) => update('email', event.target.value)}
                  {...control}
                />
              )}
            </Field>
          </div>

          <Field label="Street and number" htmlFor="shop-addr-street" error={errors.street}>
            {(control) => (
              <Input
                id="shop-addr-street"
                value={values.street}
                placeholder="Keizersgracht 241"
                onChange={(event) => update('street', event.target.value)}
                {...control}
              />
            )}
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Apartment, floor (optional)" htmlFor="shop-addr-unit">
              <Input
                id="shop-addr-unit"
                value={values.unit}
                placeholder="3B"
                onChange={(event) => update('unit', event.target.value)}
              />
            </Field>
            <Field label="City" htmlFor="shop-addr-city" error={errors.city}>
              {(control) => (
                <Input
                  id="shop-addr-city"
                  value={values.city}
                  placeholder="Amsterdam"
                  onChange={(event) => update('city', event.target.value)}
                  {...control}
                />
              )}
            </Field>
            <Field
              label="Postcode"
              htmlFor="shop-addr-postcode"
              error={errors.postcode}
              hint={country === 'NL' ? 'Dutch format: 1012 AB' : 'US format: 11203'}
            >
              {(control) => (
                <Input
                  id="shop-addr-postcode"
                  value={values.postcode}
                  placeholder={country === 'NL' ? '1012 AB' : '11203'}
                  onChange={(event) => update('postcode', event.target.value)}
                  {...control}
                />
              )}
            </Field>
          </div>

          <Field label="Country" className="max-w-56">
            <Select
              value={country}
              onValueChange={setCountry}
              options={[
                { value: 'NL', label: 'Netherlands' },
                { value: 'DE', label: 'Germany' },
                { value: 'GB', label: 'United Kingdom' },
                { value: 'US', label: 'United States' },
              ]}
            />
          </Field>

          <Separator />

          <label className="flex cursor-pointer items-start gap-2.5">
            <Checkbox
              checked={newsletter}
              onCheckedChange={(value) => setNewsletter(value === true)}
              className="mt-0.5"
            />
            <span className="text-[13px] text-muted">
              Send me restock alerts for saved pieces
              <span className="mt-0.5 block text-[11px] text-subtle">
                One email a week at most. Unsubscribe in the footer.
              </span>
            </span>
          </label>

          {submitted && !valid ? (
            <Alert tone="danger" title="Check the highlighted fields">
              {errorList.map(([key, message]) => `${key}: ${message}`).join(' · ')}
            </Alert>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">Continue to payment</Button>
            <Button type="button" variant="ghost" onClick={() => setValues(EMPTY_ADDRESS)}>
              Clear form
            </Button>
            <span className="text-[11px] text-subtle">
              {submitted && valid ? 'All fields valid — nothing left to fix.' : 'Validation runs on submit.'}
            </span>
          </div>
        </form>
      </Card>
    </div>
  )
}

const PAYMENT_ORDER_TOTAL = 468.4

function PaymentMethod(): ReactElement {
  const [method, setMethod] = useState('card')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [name, setName] = useState('')
  const [processing, setProcessing] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const digits = cardNumber.replace(/\D/g, '')
  const grouped = digits.replace(/(.{4})/g, '$1 ').trim()
  const cardValid = digits.length >= 15 && /^(\d{2})\/(\d{2})$/.test(expiry) && cvc.length >= 3
  const fee = method === 'paypal' ? 0 : method === 'invoice' ? 0 : 2.9
  const charged = round2(PAYMENT_ORDER_TOTAL + fee)

  const pay = (): void => {
    setProcessing(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setProcessing(false), 1100)
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
            Step 3 of 3 — Payment
          </h3>
          <Steps steps={['Bag', 'Address', 'Payment']} current={2} className="max-w-56" />
        </div>

        <RadioGroup value={method} onValueChange={setMethod} className="gap-2">
          {[
            { id: 'card', label: 'Card', hint: 'Visa, Mastercard, Amex', icon: CreditCard },
            { id: 'paypal', label: 'PayPal', hint: 'No surcharge', icon: Wallet },
            { id: 'invoice', label: 'Invoice · net 30', hint: 'For approved accounts', icon: Store },
          ].map((option) => (
            <div
              key={option.id}
              className={cn(
                'flex items-center gap-2.5 rounded-md border px-3 py-2.5 transition-colors',
                method === option.id ? 'border-primary bg-primary-soft/40' : 'border-line',
              )}
            >
              <RadioItem value={option.id} onClick={() => setMethod(option.id)}>
                {option.label}
              </RadioItem>
              <option.icon className="size-4 shrink-0 text-subtle" aria-hidden />
              <span className="ml-auto text-[11px] text-subtle">{option.hint}</span>
            </div>
          ))}
        </RadioGroup>

        <AnimatePresence initial={false}>
          {method === 'card' ? (
            <motion.div
              key="card-fields"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-3">
                <Field label="Name on card" htmlFor="shop-pay-name">
                  <Input
                    id="shop-pay-name"
                    value={name}
                    placeholder="N R Roussel"
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <Field
                  label="Card number"
                  htmlFor="shop-pay-number"
                  hint="Spaces are added automatically."
                >
                  <Input
                    id="shop-pay-number"
                    inputMode="numeric"
                    value={grouped}
                    placeholder="4242 4242 4242 4242"
                    onChange={(event) => setCardNumber(event.target.value.replace(/\D/g, '').slice(0, 19))}
                    className="font-mono"
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Expiry"
                    htmlFor="shop-pay-expiry"
                    error={
                      expiry.length > 0 && !/^(\d{2})\/(\d{2})$/.test(expiry)
                        ? 'Use MM/YY.'
                        : undefined
                    }
                  >
                    {(control) => (
                      <Input
                        id="shop-pay-expiry"
                        inputMode="numeric"
                        value={expiry}
                        placeholder="08/28"
                        className="font-mono"
                        onChange={(event) => {
                          const value = event.target.value.replace(/\D/g, '').slice(0, 4)
                          setExpiry(value.length > 2 ? `${value.slice(0, 2)}/${value.slice(2)}` : value)
                        }}
                        {...control}
                      />
                    )}
                  </Field>
                  <Field label="CVC" htmlFor="shop-pay-cvc" hint="3 digits on the back.">
                    <Input
                      id="shop-pay-cvc"
                      inputMode="numeric"
                      value={cvc}
                      placeholder="123"
                      className="font-mono"
                      onChange={(event) => setCvc(event.target.value.replace(/\D/g, '').slice(0, 4))}
                    />
                  </Field>
                </div>
              </div>
            </motion.div>
          ) : method === 'paypal' ? (
            <motion.div
              key="paypal-note"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <Alert tone="info" title="You will be redirected to PayPal">
                The delivery window is reserved for 20 minutes while you authorise the payment.
              </Alert>
            </motion.div>
          ) : (
            <motion.div
              key="invoice-note"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <Alert tone="success" title="Invoice PO-4417 on file">
                Net 30 terms apply. The order ships as soon as the credit check passes.
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        <Separator />

        <div className="flex flex-wrap items-center gap-3">
          <Button loading={processing} onClick={pay} disabled={method === 'card' && !cardValid}>
            {processing ? 'Authorising…' : `Pay ${price(charged)}`}
          </Button>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-subtle">Charged today</span>
            <span className="font-display text-sm font-semibold text-fg tabular-nums">
              {price(charged)}
            </span>
          </div>
          <p className="ml-auto max-w-64 text-[11px] leading-relaxed text-subtle">
            {price(PAYMENT_ORDER_TOTAL)} order total
            {fee > 0 ? ` plus a ${price(fee)} card surcharge` : ' with no payment surcharge'}. Charged
            once the parcel is scanned by the carrier.
          </p>
        </div>
      </Card>
    </div>
  )
}

interface ShippingOption {
  id: string
  label: string
  base: number
  days: number
  detail: string
}

const SHIPPING_OPTIONS: ShippingOption[] = [
  { id: 'standard', label: 'Standard', base: 9, days: 4, detail: 'Tracked, carbon-neutral' },
  { id: 'express', label: 'Express', base: 18, days: 2, detail: 'Priority hub, morning slot' },
  { id: 'overnight', label: 'Overnight', base: 42, days: 1, detail: 'Before 10:00 next day' },
  { id: 'pickup', label: 'Store pickup', base: 0, days: 0, detail: 'Amsterdam · ready in 3 h' },
]

function ShippingMethod(): ReactElement {
  const [units, setUnits] = useState(2)
  const [method, setMethod] = useState('express')

  const item = findProduct('aalto-lamp')
  const subtotal = round2(item.price * units)
  const option = SHIPPING_OPTIONS.find((entry) => entry.id === method) ?? SHIPPING_OPTIONS[0]
  const waived = option.id === 'standard' && subtotal >= FREE_SHIPPING_MIN
  const shipping = option.id === 'pickup' ? 0 : waived ? 0 : option.base
  const eta = option.id === 'pickup' ? 'Today, from 17:00' : longDateLabel(BASE_DAY + option.days * DAY_MS)
  const total = round2(subtotal + shipping)

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
              How should it travel?
            </h3>
            <p className="text-[11px] text-subtle">
              Prices update with the {item.name} quantity below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-subtle">Quantity</span>
            <Stepper value={units} onChange={setUnits} max={6} label={`quantity of ${item.name}`} />
          </div>
        </div>

        <RadioGroup value={method} onValueChange={setMethod} className="gap-2">
          {SHIPPING_OPTIONS.map((entry) => {
            const free = entry.id === 'pickup' || (entry.id === 'standard' && subtotal >= FREE_SHIPPING_MIN)
            const cost = free ? 0 : entry.base
            return (
              <div
                key={entry.id}
                className={cn(
                  'flex flex-wrap items-center gap-2 rounded-md border px-3 py-2.5 transition-colors',
                  method === entry.id ? 'border-primary bg-primary-soft/40' : 'border-line',
                )}
              >
                <RadioItem value={entry.id} onClick={() => setMethod(entry.id)}>
                  {entry.label}
                </RadioItem>
                <span className="text-[11px] text-subtle">{entry.detail}</span>
                <span className="ml-auto flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                    <Clock className="size-3" aria-hidden />
                    {entry.id === 'pickup' ? '3 h' : `${entry.days} d`}
                  </span>
                  <span
                    className={cn(
                      'w-16 text-right font-mono text-[13px] tabular-nums',
                      free ? 'text-success' : 'text-fg',
                    )}
                  >
                    {free ? 'Free' : price(cost)}
                  </span>
                </span>
              </div>
            )
          })}
        </RadioGroup>

        <Separator />

        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="flex items-start gap-2.5 p-3">
            <Truck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-fg">Arrives {eta}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-subtle">
                {option.id === 'pickup'
                  ? 'Collect at the Amsterdam store on Keizersgracht. We hold it for 7 days.'
                  : `Shipped from the Halden warehouse in Eindhoven. Estimated ${option.days} working day${option.days === 1 ? '' : 's'} in transit.`}
              </p>
            </div>
          </Card>
          <Card className="flex items-start gap-2.5 p-3">
            <Tag className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-fg">
                {subtotal} · {price(shipping)} delivery
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-subtle">
                {waived
                  ? `Standard delivery is free above ${price(FREE_SHIPPING_MIN)}.`
                  : `Add ${price(Math.max(0, FREE_SHIPPING_MIN - subtotal))} more to unlock free standard delivery.`}
              </p>
            </div>
          </Card>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Continue · {price(total)}</Button>
          <span className="text-[11px] text-subtle">
            Tax of {price(round2(subtotal * TAX_RATE))} is added on the next step.
          </span>
        </div>
      </Card>
    </div>
  )
}

const ORDER_EVENTS = [
  { time: 'Mon 23 Mar · 09:14', title: 'Order placed', description: 'Paid with Visa ending 4242' },
  { time: 'Mon 23 Mar · 09:15', title: 'Payment captured', description: 'Order ML-48213 confirmed' },
  { time: 'Mon 23 Mar · 11:02', title: 'Picked at Eindhoven', description: 'Two items in one parcel' },
  { time: 'Est. Thu 26 Mar', title: 'Out for delivery', description: 'Carrier: Rijn Express' },
  { time: 'Est. Thu 26 Mar', title: 'Delivered', description: 'Signature on delivery' },
]

function OrderConfirmation(): ReactElement {
  const lines: CartLine[] = [
    { id: 'c1', productId: 'kestrel-can', qty: 1, variant: 'Graphite / M' },
    { id: 'c2', productId: 'solace-duvet', qty: 1 },
    { id: 'c3', productId: 'meridian-pour', qty: 2 },
  ]
  const detailed = lines.map((line) => ({ line, product: findProduct(line.productId) }))
  const subtotal = round2(
    detailed.reduce((sum, entry) => sum + entry.product.price * entry.line.qty, 0),
  )
  const shipping = 18
  const tax = round2(subtotal * TAX_RATE)
  const total = round2(subtotal + shipping + tax)

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col items-start gap-3 border-success/30 bg-success/8 p-4 sm:flex-row sm:items-center">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
          <Check className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
            Thanks — order ML-48213 is confirmed
          </h3>
          <p className="mt-0.5 text-[13px] text-muted">
            A receipt is on its way to nadia@northwind.dev. Estimated arrival Thu 26 Mar before 18:00.
          </p>
        </div>
        <Button size="sm" variant="secondary">
          Track parcel
        </Button>
      </Card>

      <div className="grid gap-3 sm:grid-cols-[1fr_0.9fr]">
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-medium text-fg">What is coming</h4>
            <Badge tone="neutral" size="sm">
              {lines.length} lines
            </Badge>
          </div>
          <ul className="flex flex-col divide-y divide-line">
            {detailed.map(({ line, product }) => (
              <li key={line.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <ProductArt kind={product.art} label={product.brand} className="h-10 w-10 shrink-0" compact />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-fg">{product.name}</span>
                  <span className="block truncate text-[11px] text-subtle">
                    {line.variant ?? product.brand} · qty {line.qty}
                  </span>
                </span>
                <span className="font-mono text-[13px] text-fg tabular-nums">
                  {price(round2(product.price * line.qty))}
                </span>
              </li>
            ))}
          </ul>
          <Separator />
          <SummaryRows
            rows={[
              { label: 'Subtotal', amount: subtotal },
              { label: 'Express delivery', amount: shipping, tone: 'muted' },
              { label: `Tax (${(TAX_RATE * 100).toFixed(3)}%)`, amount: tax, tone: 'muted' },
            ]}
            total={total}
          />
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <h4 className="text-[13px] font-medium text-fg">Status timeline</h4>
          <Timeline
            items={ORDER_EVENTS.map((event, index) => ({
              time: event.time,
              title: event.title,
              description: index < 3 ? event.description : 'Pending — updates appear here.',
            }))}
          />
          <div className="rounded-md border border-dashed border-line p-3 text-[11px] leading-relaxed text-subtle">
            Three of five milestones are done. The carrier scan usually lands within 30 minutes of
            the van leaving the depot.
          </div>
        </Card>
      </div>
    </div>
  )
}

const TRACK_STAGES = [
  { id: 'confirmed', label: 'Confirmed', eta: 'Mon 23 Mar' },
  { id: 'packed', label: 'Packed', eta: 'Mon 23 Mar' },
  { id: 'transit', label: 'In transit', eta: 'Tue 24 Mar' },
  { id: 'out', label: 'Out for delivery', eta: 'Thu 26 Mar' },
  { id: 'delivered', label: 'Delivered', eta: 'Thu 26 Mar' },
]

function OrderTracking(): ReactElement {
  const [stage, setStage] = useState(2)

  useEffect(() => {
    if (stage >= TRACK_STAGES.length - 1) return
    const timer = window.setInterval(() => {
      setStage((value) => Math.min(TRACK_STAGES.length - 1, value + 1))
    }, 2600)
    return () => window.clearInterval(timer)
  }, [stage])

  const current = TRACK_STAGES[stage]
  const remaining = TRACK_STAGES.length - 1 - stage
  const percent = (stage / (TRACK_STAGES.length - 1)) * 100

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[11px] text-subtle">
              <Package className="size-3.5" aria-hidden />
              ML-48213 · Rijn Express · 3S9A447102NL
            </span>
            <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
              {current.label} — arrives {current.eta}
            </h3>
          </div>
          <Badge tone={stage === TRACK_STAGES.length - 1 ? 'success' : 'primary'} size="md">
            {remaining === 0 ? 'Delivered' : `${remaining} step${remaining === 1 ? '' : 's'} to go`}
          </Badge>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] text-subtle">
            <span>{TRACK_STAGES[0].label}</span>
            <span className="font-mono tabular-nums">{Math.round(percent)}%</span>
          </div>
          <Progress value={percent} tone={stage === TRACK_STAGES.length - 1 ? 'success' : 'primary'} />
        </div>

        <ol className="grid gap-2 sm:grid-cols-5">
          {TRACK_STAGES.map((entry, index) => {
            const done = index < stage
            const active = index === stage
            return (
              <li
                key={entry.id}
                className={cn(
                  'flex flex-col gap-1 rounded-md border px-2.5 py-2',
                  active ? 'border-primary bg-primary-soft/40' : 'border-line',
                )}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                      done && 'bg-success text-success-fg',
                      active && 'bg-primary text-primary-fg',
                      !done && !active && 'bg-surface-2 text-subtle',
                    )}
                  >
                    {done ? '✓' : index + 1}
                  </span>
                  <span className={cn('text-[11px]', active ? 'text-fg' : 'text-muted')}>
                    {entry.label}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-subtle">{entry.eta}</span>
              </li>
            )
          })}
        </ol>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setStage((v) => Math.min(4, v + 1))}>
            Simulate next scan
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setStage(0)} disabled={stage === 0}>
            Rewind
          </Button>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-subtle">
            <Spinner className="text-primary" />
            Auto-advances every 2.6 s while the parcel is moving
          </span>
        </div>
      </Card>
    </div>
  )
}

function WishlistGrid(): ReactElement {
  const initial = ['solace-duvet', 'lumen-speaker', 'foundry-skillet']
  const [saved, setSaved] = useState<string[]>(initial)
  const [cart, setCart] = useState<Record<string, number>>({})

  const movedCount = Object.values(cart).reduce((sum, value) => sum + value, 0)
  const movedTotal = round2(
    Object.entries(cart).reduce((sum, [id, qty]) => sum + findProduct(id).price * qty, 0),
  )

  const moveToCart = (id: string): void => {
    setCart((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }))
    setSaved((previous) => previous.filter((entry) => entry !== id))
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">Saved pieces</h3>
          <p className="text-[11px] text-subtle">
            {saved.length} saved · {movedCount} moved to bag this session
          </p>
        </div>
        <Button
          size="sm"
          className="ml-auto"
          disabled={saved.length === 0}
          onClick={() => {
            setSaved((previous) => {
              setCart((current) => {
                const next = { ...current }
                for (const id of previous) next[id] = (next[id] ?? 0) + 1
                return next
              })
              return []
            })
          }}
        >
          Move all to bag
        </Button>
      </div>

      {movedCount > 0 ? (
        <Alert tone="success" title={`${movedCount} moved to your bag`}>
          Combined order value {price(movedTotal)}. Nothing was charged yet — checkout is a separate
          step.
        </Alert>
      ) : null}

      {saved.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Heart className="size-5" aria-hidden />}
            title="Your saved list is empty"
            description="Pieces you save from the grid land here and stay for 90 days."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSaved(initial)
                  setCart({})
                }}
              >
                Restore demo list
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((id) => {
            const item = findProduct(id)
            return (
              <Card key={id} className="flex flex-col gap-2.5 p-2.5">
                <ProductArt kind={item.art} label={item.brand} className="h-24 w-full" />
                <div className="flex flex-col gap-1">
                  <p className="truncate text-[13px] font-medium text-fg">{item.name}</p>
                  <p className="text-[11px] text-subtle">
                    Price dropped {price(round2((item.compareAt ?? item.price) - item.price))} since
                    you saved it
                  </p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <PriceTag now={item.price} compareAt={item.compareAt} />
                  <Button size="xs" onClick={() => moveToCart(id)}>
                    Move to bag
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface CouponRule {
  label: string
  rate: number
  minimum: number
  freeShipping: boolean
}

const COUPONS: Record<string, CouponRule> = {
  MARLOW10: { label: '10% off the whole order', rate: 0.1, minimum: 0, freeShipping: false },
  ATLAS25: { label: '25% off orders over $200', rate: 0.25, minimum: 200, freeShipping: false },
  FREESHIP: { label: 'Free standard delivery', rate: 0, minimum: 0, freeShipping: true },
}

function CouponField(): ReactElement {
  const [units, setUnits] = useState(2)
  const [code, setCode] = useState('')
  const [applied, setApplied] = useState<string | null>(null)
  const [error, setError] = useState('')

  const item = findProduct('aalto-lamp')
  const subtotal = round2(item.price * units)
  const rule = applied ? COUPONS[applied] : undefined
  const discount = rule ? round2(subtotal * rule.rate) : 0
  const shipping = rule?.freeShipping || subtotal - discount >= FREE_SHIPPING_MIN ? 0 : 9
  const tax = round2((subtotal - discount) * TAX_RATE)
  const total = round2(subtotal - discount + shipping + tax)

  const apply = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const key = code.trim().toUpperCase()
    const match = COUPONS[key]
    if (!match) {
      setApplied(null)
      setError(key.length === 0 ? 'Enter a code first.' : `${key} is not a valid code.`)
      return
    }
    if (subtotal < match.minimum) {
      setApplied(null)
      setError(`${key} needs a subtotal of at least ${price(match.minimum)}.`)
      return
    }
    setError('')
    setApplied(key)
  }

  const rows: LineRow[] = [
    { label: `Subtotal (${units} × ${price(item.price)})`, amount: subtotal },
  ]
  if (discount > 0) rows.push({ label: `Discount ${applied ?? ''}`, amount: -discount, tone: 'success' })
  rows.push({
    label: 'Standard delivery',
    amount: shipping,
    tone: shipping === 0 ? 'success' : 'muted',
  })
  rows.push({ label: `Tax (${(TAX_RATE * 100).toFixed(3)}%)`, amount: tax, tone: 'muted' })

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_0.85fr]">
        <Card className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
              Have a code?
            </h3>
            <p className="text-[11px] text-subtle">
              One code per order. Try MARLOW10, ATLAS25 or FREESHIP.
            </p>
          </div>

          <form className="flex flex-col gap-2" onSubmit={apply}>
            <Field
              label="Discount code"
              htmlFor="shop-coupon"
              error={error}
              hint={applied ? undefined : 'Codes are case-insensitive.'}
            >
              {(control) => (
                <Input
                  id="shop-coupon"
                  value={code}
                  placeholder="MARLOW10"
                  onChange={(event) => setCode(event.target.value)}
                  className="font-mono uppercase"
                  {...control}
                />
              )}
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" disabled={code.trim().length === 0}>
                Apply code
              </Button>
              {applied ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setApplied(null)
                    setCode('')
                    setError('')
                  }}
                >
                  Remove {applied}
                </Button>
              ) : null}
            </div>
          </form>

          {rule ? (
            <Alert tone="success" title={`${applied} applied`}>
              {rule.label}. You keep {price(round2(total))} today.
            </Alert>
          ) : null}

          <Separator />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-muted">
              {item.name} · quantity
            </span>
            <Stepper value={units} onChange={setUnits} max={6} label={`quantity of ${item.name}`} />
          </div>
          <p className="text-[11px] leading-relaxed text-subtle">
            Free delivery applies above {price(FREE_SHIPPING_MIN)} and is unaffected by codes that do
            not mention shipping. Tax always follows the discounted total.
          </p>
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <h3 className="text-[13px] font-medium text-fg">What you pay</h3>
          <SummaryRows rows={rows} total={total} />
        </Card>
      </div>
    </div>
  )
}

interface StockRow {
  id: string
  productId: string
  variant: string
  stock: number
  restock: string
}

const STOCK_ROWS: StockRow[] = [
  { id: 'st1', productId: 'foundry-skillet', variant: '26 cm · Charcoal', stock: 4, restock: 'Restocks 12 Apr' },
  { id: 'st2', productId: 'kestrel-can', variant: 'M · Graphite', stock: 14, restock: 'Restocks 2 Apr' },
  { id: 'st3', productId: 'aalto-lamp', variant: 'Sandstone', stock: 61, restock: 'Restocks 28 Mar' },
  { id: 'st4', productId: 'solace-duvet', variant: 'Queen · Stone', stock: 0, restock: 'Restocks 9 May' },
]

function StockIndicator(): ReactElement {
  const [notify, setNotify] = useState<string[]>([])
  const cap = 60

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
            Availability by variant
          </h3>
          <Badge tone="warning" size="sm">
            2 need attention
          </Badge>
          <span className="ml-auto text-[11px] text-subtle">Full at {cap} units</span>
        </div>

        <ul className="flex flex-col divide-y divide-line">
          {STOCK_ROWS.map((row) => {
            const product = CATALOGUE.find((entry) => entry.id === row.productId) ?? CATALOGUE[0]
            const out = row.stock === 0
            const low = row.stock > 0 && row.stock <= 5
            const percent = (Math.min(row.stock, cap) / cap) * 100
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <ProductArt kind={product.art} label={product.brand} className="h-10 w-10 shrink-0" compact />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[13px] text-fg">{product.name}</span>
                    <Badge
                      tone={out ? 'danger' : low ? 'warning' : 'success'}
                      size="sm"
                    >
                      {out ? 'Sold out' : low ? 'Low stock' : 'In stock'}
                    </Badge>
                  </span>
                  <span className="truncate text-[11px] text-subtle">
                    {row.variant} · {row.restock}
                  </span>
                  <Progress
                    value={percent}
                    tone={out ? 'danger' : low ? 'warning' : 'success'}
                    className="h-1"
                  />
                </div>
                <span
                  className={cn(
                    'w-16 shrink-0 text-right font-mono text-[13px] tabular-nums',
                    out ? 'text-danger' : low ? 'text-warning' : 'text-fg',
                  )}
                >
                  {out ? '0' : row.stock}
                </span>
                {out ? (
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() =>
                      setNotify((previous) =>
                        previous.includes(row.id) ? previous : [...previous, row.id],
                      )
                    }
                  >
                    {notify.includes(row.id) ? 'Watching' : 'Notify me'}
                  </Button>
                ) : (
                  <span className="w-20 shrink-0 text-right text-[11px] text-subtle">
                    {low ? 'Selling fast' : 'Ships today'}
                  </span>
                )}
              </li>
            )
          })}
        </ul>

        {notify.length > 0 ? (
          <Alert tone="info" title={`${notify.length} restock alert${notify.length === 1 ? '' : 's'} set`}>
            We email you the moment a unit lands. Alerts stay active for 90 days.
          </Alert>
        ) : null}
      </Card>
    </div>
  )
}

function VariantAvailability(): ReactElement {
  const item = findProduct('kestrel-can')
  const [size, setSize] = useState('l')
  const [colour, setColour] = useState('sand')
  const [qty, setQty] = useState(2)

  const sizeOption = VARIANT_SIZES.find((entry) => entry.id === size) ?? VARIANT_SIZES[0]
  const colourOption =
    VARIANT_COLOURS.find((entry) => entry.id === colour) ?? VARIANT_COLOURS[0]
  const stock = VARIANT_STOCK[`${size}-${colour}`] ?? 0
  const unit = round2(item.price + sizeOption.surcharge + colourOption.surcharge)
  const sellThrough = Math.round((Math.min(stock, 14) / 14) * 100)

  const select = (nextSize: string, nextColour: string): void => {
    setSize(nextSize)
    setColour(nextColour)
    const nextStock = VARIANT_STOCK[`${nextSize}-${nextColour}`] ?? 0
    setQty((value) => Math.max(1, Math.min(value, nextStock === 0 ? 1 : nextStock)))
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-medium text-fg">Pick an in-stock combination</h3>
          <span className="text-[11px] text-subtle">
            {sizeOption.label} · {colourOption.name} — {stock > 0 ? `${stock} available` : 'sold out'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/60">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Size
                </th>
                {VARIANT_COLOURS.map((option) => (
                  <th key={option.id} scope="col" className={tableVariants.head}>
                    {option.name}
                    {option.surcharge > 0 ? (
                      <span className="block font-mono text-[10px] font-normal text-subtle">
                        +{price(option.surcharge)}
                      </span>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VARIANT_SIZES.map((sizeEntry) => (
                <tr key={sizeEntry.id}>
                  <th scope="row" className={cn(tableVariants.cell, 'font-medium text-fg')}>
                    {sizeEntry.label}
                    {sizeEntry.surcharge > 0 ? (
                      <span className="block font-mono text-[10px] font-normal text-subtle">
                        +{price(sizeEntry.surcharge)}
                      </span>
                    ) : null}
                  </th>
                  {VARIANT_COLOURS.map((colourEntry) => {
                    const key = `${sizeEntry.id}-${colourEntry.id}`
                    const count = VARIANT_STOCK[key] ?? 0
                    const active = size === sizeEntry.id && colour === colourEntry.id
                    return (
                      <td key={key} className={tableVariants.cell}>
                        <button
                          type="button"
                          onClick={() => select(sizeEntry.id, colourEntry.id)}
                          aria-pressed={active}
                          className={cn(
                            'flex w-full min-w-16 cursor-pointer flex-col items-start gap-0.5 rounded-sm border px-2 py-1.5 text-left transition-colors',
                            active
                              ? 'border-primary bg-primary-soft/40'
                              : count === 0
                                ? 'border-dashed border-line opacity-45'
                                : 'border-line hover:border-line-strong hover:bg-surface-2',
                          )}
                        >
                          <span
                            className={cn(
                              'font-mono text-[13px] tabular-nums',
                              count === 0 ? 'text-subtle line-through' : 'text-fg',
                            )}
                          >
                            {count === 0 ? '—' : count}
                          </span>
                          <span
                            className={cn(
                              'text-[10px]',
                              count === 0
                                ? 'text-subtle'
                                : count <= 3
                                  ? 'text-warning'
                                  : 'text-success',
                            )}
                          >
                            {count === 0 ? 'Sold out' : count <= 3 ? 'Low' : 'Ready'}
                          </span>
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[13px] text-fg">
            {item.name} — {sizeOption.label} / {colourOption.name}
          </span>
          <span className="text-[11px] text-subtle">
            {stock > 0
              ? `${stock} in the Eindhoven warehouse · ${sellThrough}% of a full shelf`
              : 'This combination is between production runs.'}
          </span>
          <Progress
            value={sellThrough}
            tone={stock === 0 ? 'danger' : stock <= 3 ? 'warning' : 'success'}
            className="mt-1.5 h-1 w-40"
          />
        </div>
        <Stepper
          value={qty}
          onChange={setQty}
          max={Math.max(1, stock)}
          label="quantity"
        />
        <PriceTag now={round2(unit * qty)} />
        <Button size="sm" disabled={stock === 0}>
          {stock === 0 ? 'Notify me' : 'Add to bag'}
        </Button>
      </Card>
    </div>
  )
}

function BackInStock(): ReactElement {
  const item = findProduct('meridian-pour')
  const [email, setEmail] = useState('')
  const [variant, setVariant] = useState('Stoneware · 600 ml')
  const [confirmed, setConfirmed] = useState<string | null>(null)
  const [error, setError] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address.')
      setConfirmed(null)
      return
    }
    setError('')
    setConfirmed(`${variant} · ${email.trim()}`)
    setEmail('')
  }

  return (
    <div className="flex w-full flex-col gap-3 sm:grid sm:grid-cols-2">
      <Card className="flex flex-col gap-3 p-4">
        <ProductArt kind={item.art} label={item.brand} className="h-32 w-full" />
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[13px] font-medium text-fg">{item.name}</h3>
            <Badge tone="danger" size="sm">
              Sold out
            </Badge>
          </div>
          <p className="text-[11px] leading-relaxed text-subtle">
            The next batch finishes on 9 May. Sign up and we email you once, the day it lands.
          </p>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-primary" aria-hidden />
          <h4 className="text-[13px] font-medium text-fg">Back-in-stock alert</h4>
        </div>

        <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
          <Field label="Which variant?" htmlFor="shop-bis-variant">
            <Select
              value={variant}
              onValueChange={setVariant}
              options={[
                { value: 'Stoneware · 600 ml', label: 'Stoneware · 600 ml' },
                { value: 'Stoneware · 1 L', label: 'Stoneware · 1 L' },
                { value: 'Gift box · both sizes', label: 'Gift box · both sizes' },
              ]}
            />
          </Field>
          <Field label="Email address" htmlFor="shop-bis-email" error={error}>
            {(control) => (
              <Input
                id="shop-bis-email"
                type="email"
                value={email}
                placeholder="nadia@northwind.dev"
                onChange={(event) => setEmail(event.target.value)}
                {...control}
              />
            )}
          </Field>
          <Button type="submit">Notify me</Button>
        </form>

        <AnimatePresence initial={false}>
          {confirmed ? (
            <motion.div
              key="bis-done"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <Alert tone="success" title="You are on the list">
                Alert set for {confirmed}. One email, then we forget the address.
              </Alert>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Card>
    </div>
  )
}

interface DeliveryDay {
  offset: number
  label: string
  slots: { id: string; window: string; surcharge: number; open: boolean }[]
}

const DELIVERY_DAYS: DeliveryDay[] = Array.from({ length: 7 }, (_, index) => {
  const stamp = BASE_DAY + index * DAY_MS
  const weekday = new Date(stamp).getUTCDay()
  const isSunday = weekday === 0
  const isSaturday = weekday === 6
  const base = [
    { id: 'am', window: '09:00 – 12:00', surcharge: 0, open: true },
    { id: 'pm', window: '13:00 – 17:00', surcharge: 0, open: true },
    { id: 'eve', window: '18:00 – 21:00', surcharge: 4, open: !isSaturday },
  ]
  return {
    offset: index,
    label: dateLabel(stamp),
    slots: isSunday
      ? [{ id: 'closed', window: 'No delivery', surcharge: 0, open: false }]
      : isSaturday
        ? [base[0], base[1]]
        : base.map((slot, slotIndex) => ({
            ...slot,
            open: !(index === 3 && slotIndex === 1),
            surcharge: isSaturday ? 6 : slot.surcharge,
          })),
  }
})

function DeliveryDatePicker(): ReactElement {
  const [dayOffset, setDayOffset] = useState(1)
  const [slotId, setSlotId] = useState('pm')
  const day = DELIVERY_DAYS[dayOffset]
  const slot = day.slots.find((entry) => entry.id === slotId) ?? day.slots[0]
  const goods = 236
  const delivery = goods >= FREE_SHIPPING_MIN ? 0 : 9
  const total = round2(goods + delivery + slot.surcharge)

  return (
    <div className="flex w-full flex-col gap-3">
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDays className="size-4 text-primary" aria-hidden />
          <h3 className="text-[13px] font-medium text-fg">Choose a delivery slot</h3>
          <span className="ml-auto text-[11px] text-subtle">
            Evening slots cost {price(4)} · Saturday {price(6)}
          </span>
        </div>

        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {DELIVERY_DAYS.map((entry) => {
            const available = entry.slots.some((option) => option.open)
            const active = entry.offset === dayOffset
            return (
              <button
                key={entry.offset}
                type="button"
                disabled={!available}
                onClick={() => {
                  setDayOffset(entry.offset)
                  const nextOpen = entry.slots.find((option) => option.open)
                  setSlotId(nextOpen ? nextOpen.id : entry.slots[0].id)
                }}
                aria-pressed={active}
                className={cn(
                  'min-w-20 shrink-0 cursor-pointer rounded-md border px-2.5 py-2 text-left transition-colors',
                  active
                    ? 'border-transparent bg-primary text-primary-fg'
                    : 'border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg',
                  !available && 'cursor-not-allowed border-dashed opacity-45 hover:border-dashed',
                )}
              >
                <span className="block text-[13px] font-medium">{entry.label.split(',')[0]}</span>
                <span
                  className={cn(
                    'block font-mono text-[10px]',
                    active ? 'opacity-80' : 'text-subtle',
                  )}
                >
                  {available ? `${entry.slots.filter((option) => option.open).length} slots` : 'Closed'}
                </span>
              </button>
            )
          })}
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          {day.slots.map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={!option.open}
              onClick={() => setSlotId(option.id)}
              aria-pressed={slotId === option.id}
              className={cn(
                'flex cursor-pointer flex-col items-start gap-0.5 rounded-md border px-3 py-2.5 text-left transition-colors',
                slotId === option.id
                  ? 'border-primary bg-primary-soft/40'
                  : 'border-line bg-surface-2 hover:border-line-strong',
                !option.open && 'cursor-not-allowed border-dashed opacity-45 hover:border-dashed',
              )}
            >
              <span className="text-[13px] text-fg">{option.window}</span>
              <span className="text-[11px] text-subtle">
                {!option.open ? 'Fully booked' : option.surcharge > 0 ? `+${price(option.surcharge)}` : 'Included'}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Truck className="size-4 shrink-0 text-subtle" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[13px] text-fg">
            {day.label} · {slot.window}
          </span>
          <span className="text-[11px] text-subtle">
            Driver arrives within a 3-hour window and texts on approach.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted tabular-nums">
            {price(goods)} + {price(delivery)} + {price(slot.surcharge)}
          </span>
          <Badge tone="primary" size="md">
            {price(total)}
          </Badge>
        </div>
      </Card>
    </div>
  )
}

const RETURN_FAQ = [
  {
    value: 'returns',
    question: 'How long do I have to return something?',
    answer:
      '30 days from delivery, in original packaging. Start the return from your order page and we email a QR code for the drop-off — no printer needed.',
  },
  {
    value: 'refund',
    question: 'When does the refund arrive?',
    answer:
      'Refunds are issued to the original payment method within 3 working days of the parcel being scanned at the depot. We email the confirmation with a traceable reference.',
  },
  {
    value: 'warranty',
    question: 'What does the warranty cover?',
    answer:
      'Two years against manufacturing defects on hardware, including the hinge on the Aalto arm and the battery in the Kestrel. Wear from daily use is not a defect.',
  },
  {
    value: 'shipping',
    question: 'Who pays for return shipping?',
    answer:
      'Faulty or wrong items are free to return. Change-of-mind returns cost a flat $6 within the EU and $11 elsewhere, deducted from the refund.',
  },
  {
    value: 'eu',
    question: 'Can I return inside the EU withdrawal window?',
    answer:
      'Yes. Under the 14-day right of withdrawal you can return for any reason; the only charge is the direct cost of shipping.',
  },
]

function ReturnsWarranty(): ReactElement {
  const [open, setOpen] = useState('returns')
  const [returns, setReturns] = useState<CartLine[]>([
    { id: 'r1', productId: 'foundry-skillet', qty: 1 },
  ])

  const rows = [
    { id: 'r1', label: 'Foundry Skillet 26 cm', value: 'Delivered 21 Mar · 12 days left' },
    { id: 'r2', label: 'Aalto Desk Lamp', value: 'Delivered 4 Mar · outside the window' },
    { id: 'r3', label: 'Meridian Pour-Over Set', value: 'Delivered 26 Mar · 29 days left' },
  ]

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[0.9fr_1.1fr]">
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-success" aria-hidden />
            <h3 className="font-display text-sm font-semibold tracking-tight text-fg">
              Returns &amp; warranty
            </h3>
          </div>
          <p className="text-[13px] leading-relaxed text-balance text-muted">
            Halden covers every piece for two years and takes returns back for thirty days. Faulty
            items always ship free, in either direction.
          </p>

          <dl className="flex flex-col gap-2">
            {[
              ['Return window', '30 days from delivery'],
              ['Warranty', '2 years, transferable'],
              ['Return shipping', 'Free if faulty · $6 change of mind'],
              ['Refund timing', '3 working days after depot scan'],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-start gap-2 rounded-md border border-line bg-surface-2/40 px-3 py-2"
              >
                <dt className="min-w-0 flex-1 text-[12px] text-muted">{label}</dt>
                <dd className="text-right text-[12px] text-fg">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <Dialog modal={false}>
              <DialogTrigger asChild>
                <Button size="sm">Start a return</Button>
              </DialogTrigger>
              <DialogContent size="sm">
                <DialogHeader>
                  <DialogTitle className="font-display text-base font-semibold text-fg">
                    Start a return
                  </DialogTitle>
                </DialogHeader>
                <DialogBody className="flex flex-col gap-2">
                  <p className="text-[13px] text-muted">
                    Pick the order line. We issue a QR code for the nearest drop-off point and hold
                    the refund until the parcel is scanned.
                  </p>
                  <ul className="mt-1 flex flex-col gap-1.5">
                    {rows.map((row) => {
                      const inside = !row.value.includes('outside')
                      return (
                        <li key={row.id}>
                          <button
                            type="button"
                            disabled={!inside}
                            onClick={() =>
                              setReturns((previous) =>
                                previous.some((line) => line.id === row.id)
                                  ? previous
                                  : [...previous, { id: row.id, productId: 'foundry-skillet', qty: 1 }],
                              )
                            }
                            className={cn(
                              'flex w-full cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-left transition-colors hover:border-line-strong hover:bg-surface-2',
                              !inside && 'cursor-not-allowed opacity-45 hover:bg-transparent',
                            )}
                          >
                            <Package className="size-3.5 shrink-0 text-subtle" aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] text-fg">{row.label}</span>
                              <span className="block truncate text-[11px] text-subtle">
                                {row.value}
                              </span>
                            </span>
                            {returns.some((line) => line.id === row.id) ? (
                              <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
                            ) : null}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                  {returns.length > 0 ? (
                    <Alert tone="success" title={`${returns.length} return started`}>
                      A QR code is on its way to your inbox. Drop it off within 7 days.
                    </Alert>
                  ) : null}
                </DialogBody>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button size="sm" variant="secondary">
                      Done
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button size="sm" variant="ghost">
              <Sparkles className="size-4" aria-hidden />
              Warranty claim
            </Button>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-subtle">
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Hygiene items and engraved pieces cannot be returned unless faulty.
          </p>
        </Card>

        <Card className="px-4">
          <div className="border-b border-line py-3">
            <h4 className="text-[13px] font-medium text-fg">Common questions</h4>
          </div>
          <Accordion
            type="single"
            collapsible
            value={open}
            onValueChange={setOpen}
            className="w-full"
          >
            {RETURN_FAQ.map((entry) => (
              <AccordionItem key={entry.value} value={entry.value}>
                <AccordionTrigger className="text-[13px]">{entry.question}</AccordionTrigger>
                <AccordionContent className="text-[13px]">{entry.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'shop-product-grid',
    name: { zh: '商品卡片网格', en: 'Product Card Grid' },
    description: {
      zh: '带角标、评分、现价与划线原价的商品网格，加入购物车即时计数',
      en: 'A product grid with badges, ratings, current and compare-at prices, and live bag counts',
    },
    category: 'commerce',
    tags: ['product', 'grid', 'pricing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ProductGrid,
  },
  {
    id: 'shop-product-detail',
    name: { zh: '商品详情', en: 'Product Detail' },
    description: {
      zh: '缩略图轨切换主图，颜色与尺寸选项叠加价格并汇总行合计',
      en: 'A thumbnail rail driving the main shot, with colour and size options feeding the price',
    },
    category: 'commerce',
    tags: ['product', 'detail', 'variants'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ProductDetail,
  },
  {
    id: 'shop-variant-picker',
    name: { zh: '规格选择器', en: 'Variant Picker' },
    description: {
      zh: '尺码胶囊与颜色色板共同决定单价，逐项列出基础价与加价构成',
      en: 'Size chips and colour swatches both drive the unit price, itemised as an add-on breakdown',
    },
    category: 'commerce',
    tags: ['variants', 'pricing', 'inventory'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: VariantPicker,
  },
  {
    id: 'shop-cart-drawer',
    name: { zh: '购物车抽屉', en: 'Cart Drawer' },
    description: {
      zh: '抽屉内含行项目、增减数量、免运费进度条与含税小计',
      en: 'A side drawer of line items with steppers, a free-shipping progress bar and a taxed subtotal',
    },
    category: 'commerce',
    tags: ['cart', 'drawer', 'pricing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CartDrawer,
  },
  {
    id: 'shop-cart-line-item',
    name: { zh: '购物车行项目', en: 'Cart Line Item' },
    description: {
      zh: '单行商品的数量调节、行合计、移入收藏与删除后撤销',
      en: 'A single line with quantity control, line total, move-to-saved and undoable removal',
    },
    category: 'commerce',
    tags: ['cart', 'line-item', 'actions'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CartLineItem,
  },
  {
    id: 'shop-order-summary',
    name: { zh: '订单摘要', en: 'Order Summary' },
    description: {
      zh: '小计、运费、按税率计算的税费与总价随数量实时重算',
      en: 'Subtotal, shipping, rate-based tax and total, all recomputed from live quantities',
    },
    category: 'commerce',
    tags: ['pricing', 'checkout', 'summary'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: OrderSummary,
  },
  {
    id: 'shop-checkout-address',
    name: { zh: '结算地址步骤', en: 'Checkout Address Step' },
    description: {
      zh: '带邮编与邮箱格式校验的地址表单，提交前汇总待修复字段',
      en: 'An address form with postcode and email validation that tallies outstanding errors',
    },
    category: 'commerce',
    tags: ['checkout', 'form', 'validation'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CheckoutAddress,
  },
  {
    id: 'shop-payment-method',
    name: { zh: '支付方式选择', en: 'Payment Method Selector' },
    description: {
      zh: '单选支付方式，选中卡支付时展开卡号、有效期与安全码字段',
      en: 'A radio list of payment methods that reveals card fields only when card is chosen',
    },
    category: 'commerce',
    tags: ['checkout', 'payment', 'form'],
    engines: ['radix', 'motion'],
    deps: ['lucide-react', 'motion'],
    demo: PaymentMethod,
  },
  {
    id: 'shop-shipping-method',
    name: { zh: '配送方式选择', en: 'Shipping Method Selector' },
    description: {
      zh: '配送方式实时更新费用与预计送达日，满额免运费同步生效',
      en: 'Shipping options that update cost and ETA live, with free delivery applied at the threshold',
    },
    category: 'commerce',
    tags: ['checkout', 'shipping', 'pricing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ShippingMethod,
  },
  {
    id: 'shop-order-confirmation',
    name: { zh: '下单成功页', en: 'Order Confirmation' },
    description: {
      zh: '确认头、明细清单与逐条推进的订单状态时间线',
      en: 'A confirmation header, itemised list and an order status timeline',
    },
    category: 'commerce',
    tags: ['checkout', 'timeline', 'summary'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: OrderConfirmation,
  },
  {
    id: 'shop-order-tracking',
    name: { zh: '订单物流跟踪', en: 'Order Tracking' },
    description: {
      zh: '五段物流步骤条配合进度百分比，定时器推进当前节点',
      en: 'A five-step tracking ladder with a progress percentage advanced by a cleaned-up timer',
    },
    category: 'commerce',
    tags: ['shipping', 'tracking', 'status'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: OrderTracking,
  },
  {
    id: 'shop-wishlist-grid',
    name: { zh: '收藏夹网格', en: 'Wishlist Grid' },
    description: {
      zh: '收藏商品可单个或全部移入购物车，并累计已移动的金额',
      en: 'Saved pieces moved one by one or in bulk, accumulating the value that moved',
    },
    category: 'commerce',
    tags: ['wishlist', 'cart', 'grid'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: WishlistGrid,
  },
  {
    id: 'shop-coupon-field',
    name: { zh: '优惠码输入', en: 'Coupon Field' },
    description: {
      zh: '校验优惠码门槛并展示它实际产生的折扣与最终应付金额',
      en: 'Validates a coupon threshold and shows the discount it produced in the final total',
    },
    category: 'commerce',
    tags: ['pricing', 'promo', 'checkout'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: CouponField,
  },
  {
    id: 'shop-stock-indicator',
    name: { zh: '库存指示器', en: 'Stock Indicator' },
    description: {
      zh: '按库存量分级显示缺货、低库存与现货，并给出补货时间',
      en: 'Stock levels graded into sold out, low and in stock with a restock date per variant',
    },
    category: 'commerce',
    tags: ['inventory', 'urgency', 'status'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: StockIndicator,
  },
  {
    id: 'shop-variant-availability',
    name: { zh: '规格库存表', en: 'Quantity Availability by Variant' },
    description: {
      zh: '尺码与颜色交叉的库存矩阵，选中格决定可选数量与单价',
      en: 'A size-by-colour availability matrix where the selected cell sets the maximum and price',
    },
    category: 'commerce',
    tags: ['inventory', 'variants', 'data-view'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: VariantAvailability,
  },
  {
    id: 'shop-back-in-stock',
    name: { zh: '到货提醒登记', en: 'Back-in-Stock Signup' },
    description: {
      zh: '缺货商品的邮箱提醒表单，校验成功后回执所登记的规格',
      en: 'An email signup for a sold-out piece that echoes back the exact variant registered',
    },
    category: 'commerce',
    tags: ['inventory', 'form', 'notification'],
    engines: ['radix', 'motion'],
    deps: ['lucide-react', 'motion'],
    demo: BackInStock,
  },
  {
    id: 'shop-delivery-date-picker',
    name: { zh: '配送时间选择', en: 'Delivery Date Picker' },
    description: {
      zh: '七日日期条与时段格，关闭日不可选且时段附加费计入总价',
      en: 'A seven-day strip and slot grid where closed days are disabled and surcharges hit the total',
    },
    category: 'commerce',
    tags: ['shipping', 'schedule', 'pricing'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: DeliveryDatePicker,
  },
  {
    id: 'shop-returns-warranty',
    name: { zh: '退换与保修说明', en: 'Returns & Warranty Summary' },
    description: {
      zh: '政策要点表、常见问题手风琴与限定可退订单行的退货弹窗',
      en: 'A policy fact table, an FAQ accordion and a return dialog limited to eligible order lines',
    },
    category: 'commerce',
    tags: ['policy', 'support', 'accordion'],
    engines: ['radix'],
    deps: ['lucide-react'],
    demo: ReturnsWarranty,
  },
]

export default entries
