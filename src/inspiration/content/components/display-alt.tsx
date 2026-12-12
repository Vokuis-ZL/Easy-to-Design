import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Folder,
  Layers,
  Pencil,
  Search,
  TriangleAlert,
} from 'lucide-react'
import type { EntryDraft } from '@/lib/registry/types'
import { Alert, Avatar, Badge, Button, Progress, Segmented, Skeleton, Spinner } from '@/components/ui/primitives'
import { Input, Select } from '@/components/ui/inputs'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  DataTable,
  EmptyState,
  Pagination,
  tableVariants,
} from '@/components/ui/data'
import type { Column } from '@/components/ui/data'
import { cn } from '@/lib/utils'

const FRAME = 'flex h-full w-full justify-center overflow-y-auto p-4'
const BODY = 'my-auto flex w-full max-w-[22rem] flex-col gap-3'

const REGIONS = [
  { id: 'reg-eu', code: 'eu-west-1', city: 'Ireland', seats: 412, mrr: 9888, status: 'healthy' },
  { id: 'reg-us', code: 'us-east-1', city: 'Virginia', seats: 296, mrr: 7104, status: 'healthy' },
  { id: 'reg-ap', code: 'ap-south-1', city: 'Mumbai', seats: 188, mrr: 4512, status: 'degraded' },
  { id: 'reg-sa', code: 'sa-east-1', city: 'São Paulo', seats: 74, mrr: 1776, status: 'healthy' },
]

const STATUS_TONE: Record<string, 'success' | 'warning' | 'neutral'> = {
  healthy: 'success',
  degraded: 'warning',
  paused: 'neutral',
}

function MasterDetailLayout() {
  const [active, setActive] = useState(REGIONS[0].id)
  const current = REGIONS.find((region) => region.id === active) ?? REGIONS[0]

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    const index = REGIONS.findIndex((region) => region.id === active)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive(REGIONS[Math.min(REGIONS.length - 1, index + 1)].id)
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive(REGIONS[Math.max(0, index - 1)].id)
    }
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="grid gap-2 sm:grid-cols-[8.5rem_1fr]">
          <ul
            role="listbox"
            aria-label="Regions"
            tabIndex={0}
            onKeyDown={onKeyDown}
            className="flex max-h-44 flex-col gap-0.5 overflow-y-auto rounded-md border border-line p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {REGIONS.map((region) => (
              <li key={region.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={region.id === active}
                  onClick={() => setActive(region.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-[12px] transition-colors',
                    region.id === active
                      ? 'bg-primary-soft text-primary'
                      : 'text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <span className="truncate font-mono">{region.code}</span>
                  <span
                    className={cn(
                      'size-1.5 shrink-0 rounded-full',
                      region.status === 'healthy' ? 'bg-success' : 'bg-warning',
                    )}
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[13px] text-fg">{current.code}</span>
              <Badge tone={STATUS_TONE[current.status]} size="sm">
                {current.status}
              </Badge>
            </div>
            <dl className="grid gap-1.5 text-[12px]">
              <div className="flex justify-between gap-2">
                <dt className="text-subtle">City</dt>
                <dd className="text-fg">{current.city}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-subtle">Seats</dt>
                <dd className="font-mono text-fg tabular-nums">{current.seats}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-subtle">MRR</dt>
                <dd className="font-mono text-fg tabular-nums">${current.mrr.toLocaleString('en-US')}</dd>
              </div>
            </dl>
          </div>
        </div>
        <p className="text-[11px] text-subtle">List keeps focus; arrows move the selection.</p>
      </div>
    </div>
  )
}

const EVENT_COUNT = 1200
const ROW_HEIGHT = 34
const WINDOW = 9

function VirtualisedEventLog() {
  const [offset, setOffset] = useState(0)

  const start = Math.max(0, Math.min(Math.floor(offset / ROW_HEIGHT), EVENT_COUNT - WINDOW))
  const end = Math.min(EVENT_COUNT, start + WINDOW)
  const visible = useMemo(() => {
    const rows: { index: number; id: string; region: string; ms: number }[] = []
    for (let index = start; index < end; index += 1) {
      const region = REGIONS[index % REGIONS.length]
      rows.push({
        index,
        id: `evt_${String(index + 1).padStart(5, '0')}`,
        region: region.code,
        ms: 40 + ((index * 37) % 900),
      })
    }
    return rows
  }, [start, end])

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-medium text-fg">Event stream</span>
          <span className="font-mono text-[11px] text-subtle tabular-nums">
            {start + 1}–{end} / {EVENT_COUNT}
          </span>
        </div>
        <div
          onScroll={(event) => setOffset(event.currentTarget.scrollTop)}
          className="h-[6.5rem] overflow-y-auto rounded-md border border-line bg-surface"
        >
          <div style={{ height: EVENT_COUNT * ROW_HEIGHT }} className="relative">
            <ul
              className="absolute right-0 left-0"
              style={{ transform: `translateY(${start * ROW_HEIGHT}px)` }}
            >
              {visible.map((row) => (
                <li
                  key={row.index}
                  style={{ height: ROW_HEIGHT }}
                  className="flex items-center justify-between gap-3 border-b border-line/70 px-3 text-[12px]"
                >
                  <span className="truncate font-mono text-muted">{row.id}</span>
                  <span className="shrink-0 font-mono text-subtle">{row.region}</span>
                  <span
                    className={cn(
                      'w-14 shrink-0 text-right font-mono tabular-nums',
                      row.ms > 700 ? 'text-warning' : 'text-subtle',
                    )}
                  >
                    {row.ms}ms
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-[11px] text-subtle">
          Only {WINDOW} of {EVENT_COUNT} rows exist in the DOM; the spacer holds the scroll height.
        </p>
      </div>
    </div>
  )
}

const INFINITE_TOTAL = 240

function InfiniteScrollFeed() {
  const [count, setCount] = useState(24)
  const sentinelRef = useRef<HTMLLIElement>(null)

  useEffect(() => {
    const node = sentinelRef.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCount((previous) => Math.min(INFINITE_TOTAL, previous + 24))
        }
      },
      { rootMargin: '120px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const exhausted = count >= INFINITE_TOTAL

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-medium text-fg">Release notes</span>
          <span className="font-mono text-[11px] text-subtle tabular-nums">
            {count}/{INFINITE_TOTAL}
          </span>
        </div>
        <Progress value={(count / INFINITE_TOTAL) * 100} className="h-1" />
        <ul className="flex max-h-[5.5rem] flex-col gap-1.5 overflow-y-auto rounded-md border border-line bg-surface p-2">
          {Array.from({ length: count }).map((_, index) => (
            <li
              key={index}
              className="flex items-baseline gap-2 rounded-sm px-1.5 py-1 text-[12px] odd:bg-surface-2/50"
            >
              <span className="font-mono text-[11px] text-subtle tabular-nums">v4.{12 - Math.floor(index / 6)}</span>
              <span className="truncate text-muted">
                {index % 4 === 0 ? 'Reduced motion honoured in chart transitions' : 'Token pipeline refreshed'}
              </span>
            </li>
          ))}
          <li ref={sentinelRef} className="flex h-8 items-center justify-center text-subtle">
            {exhausted ? <span className="text-[11px]">End of history</span> : <Spinner label="loading more" />}
          </li>
        </ul>
      </div>
    </div>
  )
}

const LEDGER = [
  { id: 'l-1', account: 'Northlight', plan: 'Enterprise', seats: 240, mrr: 5760, delta: 4.2 },
  { id: 'l-2', account: 'Grid Foundry', plan: 'Team', seats: 64, mrr: 1536, delta: 1.1 },
  { id: 'l-3', account: 'Meridian', plan: 'Enterprise', seats: 180, mrr: 4320, delta: -2.4 },
  { id: 'l-4', account: 'Type & Field', plan: 'Starter', seats: 12, mrr: 288, delta: 0 },
  { id: 'l-5', account: 'Vector Studio', plan: 'Team', seats: 48, mrr: 1152, delta: 8.9 },
]

function StickyHeaderLedger() {
  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="max-h-[6rem] overflow-auto rounded-md border border-line bg-surface">
          <table className={tableVariants.base}>
            <thead className="sticky top-0 z-10 bg-elevated shadow-xs">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Account
                </th>
                <th scope="col" className={tableVariants.head}>
                  Plan
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  Seats
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  MRR
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  Δ
                </th>
              </tr>
            </thead>
            <tbody>
              {[...LEDGER, ...LEDGER, ...LEDGER].map((row, index) => (
                <tr key={`${row.id}-${index}`} className={tableVariants.row}>
                  <td className="truncate px-4 py-2.5 text-[13px] text-fg">{row.account}</td>
                  <td className="px-4 py-2.5 text-[12px] text-muted">{row.plan}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-[13px] text-muted tabular-nums">
                    {row.seats}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[13px] text-fg tabular-nums">
                    ${row.mrr.toLocaleString('en-US')}
                  </td>
                  <td
                    className={cn(
                      'px-4 py-2.5 text-right font-mono text-[12px] tabular-nums',
                      row.delta > 0 ? 'text-success' : row.delta < 0 ? 'text-danger' : 'text-subtle',
                    )}
                  >
                    {row.delta > 0 ? '+' : ''}
                    {row.delta.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-subtle">
          The header is a positioned element inside the scroll port, not a separate overlay.
        </p>
      </div>
    </div>
  )
}

const RESIZE_COLUMNS = [
  { key: 'account', label: 'Account', width: 160, align: 'left' as const },
  { key: 'plan', label: 'Plan', width: 110, align: 'left' as const },
  { key: 'seats', label: 'Seats', width: 76, align: 'right' as const },
  { key: 'mrr', label: 'MRR', width: 96, align: 'right' as const },
]

function ColumnResizeTable() {
  const [widths, setWidths] = useState<Record<string, number>>(() =>
    Object.fromEntries(RESIZE_COLUMNS.map((column) => [column.key, column.width])),
  )
  const [resizing, setResizing] = useState<string | null>(null)
  const drag = useRef<{ key: string; startX: number; startWidth: number } | null>(null)

  useEffect(() => {
    const onMove = (event: PointerEvent): void => {
      const active = drag.current
      if (!active) return
      const next = Math.max(56, active.startWidth + (event.clientX - active.startX))
      setWidths((previous) => ({ ...previous, [active.key]: Math.round(next) }))
    }
    const onUp = (): void => {
      drag.current = null
      setResizing(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  const startDrag = (event: ReactPointerEvent<HTMLSpanElement>, key: string, width: number): void => {
    event.preventDefault()
    drag.current = { key, startX: event.clientX, startWidth: width }
    setResizing(key)
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div
          className={cn(
            'overflow-x-auto rounded-md border border-line bg-surface select-none',
            resizing && 'cursor-col-resize',
          )}
        >
          <table className={tableVariants.base} style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead className="bg-surface-2/70">
              <tr>
                {RESIZE_COLUMNS.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    style={{ width: widths[column.key] }}
                    className={cn(tableVariants.head, 'relative', column.align === 'right' && 'text-right')}
                  >
                    {column.label}
                    <span
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Resize ${column.label} column`}
                      onPointerDown={(event) => startDrag(event, column.key, widths[column.key] ?? column.width)}
                      className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize touch-none bg-transparent transition-colors hover:bg-primary/50"
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LEDGER.map((row) => (
                <tr key={row.id} className={tableVariants.row}>
                  <td className="truncate px-4 py-2.5 text-[13px] text-fg">{row.account}</td>
                  <td className="truncate px-4 py-2.5 text-[12px] text-muted">{row.plan}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-[13px] text-muted tabular-nums">
                    {row.seats}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[13px] text-fg tabular-nums">
                    ${row.mrr.toLocaleString('en-US')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-subtle">
          Drag any header edge; the width is stored per column key and clamped at 56px.
        </p>
      </div>
    </div>
  )
}

const PIPELINE_ROWS = [
  { id: 'p-1', account: 'Northlight', stage: 'Qualified', value: 18400 },
  { id: 'p-2', account: 'Grid Foundry', stage: 'Qualified', value: 7400 },
  { id: 'p-3', account: 'Meridian', stage: 'Proposal', value: 22600 },
  { id: 'p-4', account: 'Type & Field', stage: 'Proposal', value: 3200 },
  { id: 'p-5', account: 'Vector Studio', stage: 'Contracting', value: 9800 },
]

function RowSelectionKeyboard() {
  const [cursor, setCursor] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(() => new Set(['p-1']))

  const toggle = (id: string): void => {
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setCursor((previous) => Math.min(PIPELINE_ROWS.length - 1, previous + 1))
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((previous) => Math.max(0, previous - 1))
    }
    if (event.key === ' ') {
      event.preventDefault()
      const row = PIPELINE_ROWS[cursor]
      if (row) toggle(row.id)
    }
    if (event.key === 'a' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      setSelected(new Set(PIPELINE_ROWS.map((row) => row.id)))
    }
    if (event.key === 'Escape') setSelected(new Set())
  }

  const total = PIPELINE_ROWS.filter((row) => selected.has(row.id)).reduce((sum, row) => sum + row.value, 0)

  return (
    <div className={FRAME}>
      <div
        role="grid"
        tabIndex={0}
        aria-label="Pipeline rows"
        aria-rowcount={PIPELINE_ROWS.length}
        onKeyDown={onKeyDown}
        className={cn(BODY, 'outline-none focus-visible:ring-2 focus-visible:ring-ring/60')}
      >
        <div className="grid grid-cols-[1.25rem_1fr_5.5rem] gap-2 border-b border-line pb-1.5 text-[11px] tracking-wide text-subtle uppercase">
          <span aria-hidden />
          <span>Account</span>
          <span className="text-right">Value</span>
        </div>
        <ul className="flex flex-col gap-0.5">
          {PIPELINE_ROWS.map((row, index) => {
            const isCursor = index === cursor
            const isSelected = selected.has(row.id)
            return (
              <li
                key={row.id}
                role="row"
                aria-rowindex={index + 1}
                aria-selected={isSelected}
                onClick={() => setCursor(index)}
                className={cn(
                  'grid cursor-pointer grid-cols-[1.25rem_1fr_5.5rem] items-center gap-2 rounded-sm px-1 py-1.5 text-[12px] transition-colors',
                  isSelected ? 'bg-primary-soft/60 text-fg' : 'text-muted hover:bg-surface-2',
                  isCursor && 'ring-1 ring-primary/60 ring-inset',
                )}
              >
                <span
                  role="gridcell"
                  aria-hidden
                  className={cn(
                    'flex size-3.5 items-center justify-center rounded-xs border',
                    isSelected ? 'border-transparent bg-primary text-primary-fg' : 'border-line-strong',
                  )}
                >
                  {isSelected ? <Check className="size-2.5" /> : null}
                </span>
                <span className="truncate">{row.account}</span>
                <span className="text-right font-mono tabular-nums">
                  ${row.value.toLocaleString('en-US')}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center justify-between border-t border-line pt-2 text-[11px]">
          <span className="text-subtle tabular-nums">{selected.size} selected</span>
          <span className="font-mono text-fg tabular-nums">${total.toLocaleString('en-US')}</span>
        </div>
      </div>
    </div>
  )
}

function InlineEditableCell() {
  const [rows, setRows] = useState(LEDGER)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const commit = (id: string): void => {
    const parsed = Number.parseInt(draft.replace(/[^\d]/g, ''), 10)
    if (Number.isFinite(parsed)) {
      setRows((previous) =>
        previous.map((row) =>
          row.id === id ? { ...row, seats: Math.max(1, parsed), mrr: Math.max(1, parsed) * 24 } : row,
        ),
      )
    }
    setEditing(null)
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="rounded-md border border-line">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/70">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Account
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  Seats
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  MRR
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={tableVariants.row}>
                  <td className="truncate px-4 py-2 text-[13px] text-fg">{row.account}</td>
                  <td className="px-2 py-1.5 text-right">
                    {editing === row.id ? (
                      <Input
                        autoFocus
                        aria-label={`Seats for ${row.account}`}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onBlur={() => commit(row.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') commit(row.id)
                          if (event.key === 'Escape') setEditing(null)
                        }}
                        className="ml-auto h-7 w-16 text-right font-mono text-[13px] tabular-nums"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(row.id)
                          setDraft(String(row.seats))
                        }}
                        className="group ml-auto flex w-16 items-center justify-end gap-1 rounded-sm px-1 py-0.5 font-mono text-[13px] text-muted tabular-nums transition-colors hover:bg-surface-2 hover:text-fg focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
                      >
                        {row.seats}
                        <Pencil className="size-2.5 text-subtle opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-[13px] text-fg tabular-nums">
                    ${row.mrr.toLocaleString('en-US')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-subtle">Enter commits, Escape reverts, blur commits.</p>
      </div>
    </div>
  )
}

const GROUPED = [
  {
    id: 'g-1',
    group: 'Enterprise',
    rows: [
      { id: 'ge-1', account: 'Northlight', plan: 'Enterprise', seats: 240, mrr: 5760 },
      { id: 'ge-2', account: 'Meridian', plan: 'Enterprise', seats: 180, mrr: 4320 },
    ],
  },
  {
    id: 'g-2',
    group: 'Team',
    rows: [
      { id: 'gt-1', account: 'Grid Foundry', plan: 'Team', seats: 64, mrr: 1536 },
      { id: 'gt-2', account: 'Vector Studio', plan: 'Team', seats: 48, mrr: 1152 },
    ],
  },
  {
    id: 'g-3',
    group: 'Starter',
    rows: [{ id: 'gs-1', account: 'Type & Field', plan: 'Starter', seats: 12, mrr: 288 }],
  },
]

function GroupedAccordionTable() {
  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Accordion type="multiple" defaultValue={['g-1', 'g-2']} className="w-full">
          {GROUPED.map((group) => (
            <AccordionItem key={group.id} value={group.id}>
              <AccordionTrigger className="py-3">
                <span className="flex flex-1 items-baseline justify-between gap-3">
                  <span>{group.group}</span>
                  <span className="font-mono text-[11px] font-normal text-subtle tabular-nums">
                    {group.rows.length} accounts · $
                    {group.rows.reduce((sum, row) => sum + row.mrr, 0).toLocaleString('en-US')}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-3">
                <table className={cn(tableVariants.base, 'rounded-md border border-line')}>
                  <thead className="bg-surface-2/70">
                    <tr>
                      <th scope="col" className={tableVariants.head}>
                        Account
                      </th>
                      <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                        Seats
                      </th>
                      <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                        MRR
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.id} className={tableVariants.row}>
                        <td className="truncate px-3 py-2 text-[13px] text-fg">{row.account}</td>
                        <td className="px-3 py-2 text-right font-mono text-[13px] text-muted tabular-nums">
                          {row.seats}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[13px] text-fg tabular-nums">
                          ${row.mrr.toLocaleString('en-US')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="text-[11px] text-subtle">Group totals are aggregated from the rows inside the panel.</p>
      </div>
    </div>
  )
}

const SNAPSHOTS = [
  {
    id: 'v-3',
    label: 'v2.4 — March',
    rows: [
      { id: 'r1', label: 'Seats', a: 180, b: 240, unit: '' },
      { id: 'r2', label: 'Rate', a: 28, b: 24, unit: '$' },
      { id: 'r3', label: 'SSO', a: 'Required', b: 'Optional', unit: '' },
      { id: 'r4', label: 'Audit retention', a: 30, b: 365, unit: 'd' },
      { id: 'r5', label: 'Region', a: 'eu-west-1', b: 'eu-west-1', unit: '' },
      { id: 'r6', label: 'Support tier', a: 'Standard', b: 'Priority', unit: '' },
    ],
  },
  {
    id: 'v-2',
    label: 'v2.1 — January',
    rows: [
      { id: 'r1', label: 'Seats', a: 150, b: 180, unit: '' },
      { id: 'r2', label: 'Rate', a: 32, b: 28, unit: '$' },
      { id: 'r3', label: 'SSO', a: 'Required', b: 'Required', unit: '' },
      { id: 'r4', label: 'Audit retention', a: 30, b: 30, unit: 'd' },
      { id: 'r5', label: 'Region', a: 'eu-west-1', b: 'eu-west-1', unit: '' },
      { id: 'r6', label: 'Support tier', a: 'Standard', b: 'Standard', unit: '' },
    ],
  },
]

const SNAPSHOT_OPTIONS = SNAPSHOTS.map((snapshot) => ({ value: snapshot.id, label: snapshot.label }))

function RecordComparison() {
  const [leftId, setLeftId] = useState('v-2')
  const [rightId, setRightId] = useState('v-3')
  const [onlyChanges, setOnlyChanges] = useState(false)
  const left = SNAPSHOTS.find((snapshot) => snapshot.id === leftId) ?? SNAPSHOTS[0]
  const right = SNAPSHOTS.find((snapshot) => snapshot.id === rightId) ?? SNAPSHOTS[0]
  const differences = left.rows
    .map((row) => {
      const other = right.rows.find((candidate) => candidate.id === row.id)
      if (!other) return null
      return { row, other, changed: other.a !== row.a }
    })
    .filter((entry) => entry !== null)
  const shown = onlyChanges ? differences.filter((entry) => entry.changed) : differences
  const changedCount = differences.filter((entry) => entry.changed).length

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Select options={SNAPSHOT_OPTIONS} value={leftId} onValueChange={setLeftId} size="sm" />
          <ArrowRight className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <Select options={SNAPSHOT_OPTIONS} value={rightId} onValueChange={setRightId} size="sm" />
        </div>
        <label className="flex items-center gap-2 text-[11px] text-muted">
          <input
            type="checkbox"
            checked={onlyChanges}
            onChange={(event) => setOnlyChanges(event.target.checked)}
            className="size-3.5 accent-[var(--atlas-primary)]"
          />
          Show only changed fields
        </label>
        <div className="rounded-md border border-line">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/70">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Field
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  {left.label.split(' ')[0]}
                </th>
                <th scope="col" className={cn(tableVariants.head, 'text-right')}>
                  {right.label.split(' ')[0]}
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((entry) => (
                <tr
                  key={entry.row.id}
                  className={cn(tableVariants.row, entry.changed && 'bg-accent-soft/40')}
                >
                  <td className="truncate px-3 py-2 text-[12px] text-muted">{entry.row.label}</td>
                  <td
                    className={cn(
                      'px-3 py-2 text-right font-mono text-[12px] text-subtle tabular-nums',
                      entry.changed && 'text-muted line-through decoration-danger/60',
                    )}
                  >
                    {entry.row.unit}
                    {entry.row.a}
                  </td>
                  <td
                    className={cn(
                      'px-3 py-2 text-right font-mono text-[12px] tabular-nums',
                      entry.changed ? 'text-accent' : 'text-subtle',
                    )}
                  >
                    {entry.other.unit}
                    {entry.other.a}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-subtle tabular-nums">
          {changedCount} of {differences.length} fields changed
        </p>
      </div>
    </div>
  )
}

const AUDIT_ROWS = [
  { id: 'a-1', time: '09:12', actor: 'r.okonkwo', action: 'seat.invite', target: 'design-systems', ip: '10.4.18.22' },
  { id: 'a-2', time: '09:14', actor: 'm.haas', action: 'role.change', target: 'motion-library', ip: '10.4.22.07' },
  { id: 'a-3', time: '09:41', actor: 'r.okonkwo', action: 'token.publish', target: 'atlas-default', ip: '10.4.18.22' },
  { id: 'a-4', time: '10:02', actor: 's.iyer', action: 'export.csv', target: 'billing-q1', ip: '10.9.03.51' },
  { id: 'a-5', time: '10:33', actor: 's.iyer', action: 'webhook.create', target: 'deploy-hook', ip: '10.9.03.51' },
  { id: 'a-6', time: '11:07', actor: 'm.haas', action: 'apikey.revoke', target: 'key_9Fq2', ip: '10.4.22.07' },
  { id: 'a-7', time: '11:48', actor: 't.lindqvist', action: 'sso.domain', target: 'northlight.co', ip: '10.1.44.90' },
  { id: 'a-8', time: '12:20', actor: 'r.okonkwo', action: 'plan.change', target: 'team → enterprise', ip: '10.4.18.22' },
]

function AuditLogTable() {
  const [page, setPage] = useState(0)
  const pageSize = 4
  const pageCount = Math.ceil(AUDIT_ROWS.length / pageSize)
  const slice = AUDIT_ROWS.slice(page * pageSize, page * pageSize + pageSize)

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-fg">Audit log</span>
          <Badge tone="neutral" size="sm">
            <Layers className="size-3" aria-hidden />
            Retained 365d
          </Badge>
        </div>
        <div className="rounded-md border border-line">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/70">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Time
                </th>
                <th scope="col" className={tableVariants.head}>
                  Actor
                </th>
                <th scope="col" className={tableVariants.head}>
                  Action
                </th>
                <th scope="col" className={tableVariants.head}>
                  Target
                </th>
              </tr>
            </thead>
            <tbody>
              {slice.map((row) => (
                <tr key={row.id} className={tableVariants.row}>
                  <td className="px-3 py-2 font-mono text-[11px] text-subtle tabular-nums">{row.time}</td>
                  <td className="truncate px-3 py-2 font-mono text-[11px] text-muted">{row.actor}</td>
                  <td className="px-3 py-2">
                    <span className="rounded-xs bg-primary-soft px-1.5 py-0.5 font-mono text-[10px] text-primary">
                      {row.action}
                    </span>
                  </td>
                  <td className="truncate px-3 py-2 text-[11px] text-fg">{row.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageCount={pageCount} onChange={setPage} className="text-[12px]" />
      </div>
    </div>
  )
}

const TAG_USAGE = [
  { tag: 'entrance', count: 148 },
  { tag: 'micro', count: 132 },
  { tag: 'reveal', count: 96 },
  { tag: 'layout', count: 84 },
  { tag: 'tokens', count: 76 },
  { tag: 'keyboard', count: 63 },
  { tag: 'overlay', count: 51 },
  { tag: 'table', count: 44 },
  { tag: 'chart', count: 33 },
  { tag: 'a11y', count: 28 },
  { tag: 'loader', count: 21 },
  { tag: 'webgl', count: 12 },
]

function TagCloud() {
  const [filter, setFilter] = useState<string | null>(null)
  const max = Math.max(...TAG_USAGE.map((item) => item.count))
  const min = Math.min(...TAG_USAGE.map((item) => item.count))

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-medium text-fg">Component tags</span>
          <span className="font-mono text-[11px] text-subtle tabular-nums">
            {TAG_USAGE.reduce((sum, item) => sum + item.count, 0)} usages
          </span>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1.5 rounded-md border border-line bg-surface p-3">
          {TAG_USAGE.map((item) => {
            const ratio = (item.count - min) / (max - min)
            const active = filter === item.tag
            return (
              <button
                key={item.tag}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(active ? null : item.tag)}
                className={cn(
                  'font-mono leading-tight transition-[color,transform] duration-200 hover:-translate-y-px',
                  active ? 'text-primary' : ratio > 0.6 ? 'text-fg' : 'text-subtle',
                )}
                style={{ fontSize: `${11 + Math.round(ratio * 9)}px` }}
              >
                {item.tag}
                <span className="ml-1 text-[10px] text-subtle tabular-nums">{item.count}</span>
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-subtle">
          {filter
            ? `Filtering by “${filter}” — ${TAG_USAGE.find((item) => item.tag === filter)?.count ?? 0} entries.`
            : 'Type size is a linear function of usage count, not of rank.'}
        </p>
      </div>
    </div>
  )
}

interface TreeNode {
  id: string
  label: string
  children?: TreeNode[]
}

const TREE: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'content',
        label: 'content',
        children: [
          {
            id: 'motion',
            label: 'motion',
            children: [
              { id: 'entrance', label: 'entrance' },
              { id: 'loader', label: 'loader' },
              { id: 'parallax', label: 'parallax' },
            ],
          },
          {
            id: 'components',
            label: 'components',
            children: [
              { id: 'form', label: 'form' },
              { id: 'display', label: 'display' },
              { id: 'navigation', label: 'navigation' },
            ],
          },
        ],
      },
      {
        id: 'ui',
        label: 'ui',
        children: [
          { id: 'primitives', label: 'primitives' },
          { id: 'inputs', label: 'inputs' },
          { id: 'overlays', label: 'overlays' },
        ],
      },
    ],
  },
]

function flattenTrail(node: TreeNode, trail: string[]): string[][] {
  const path = [...trail, node.label]
  const rows = [[...path]]
  for (const child of node.children ?? []) rows.push(...flattenTrail(child, path))
  return rows
}

const TRAILS: string[][] = TREE.flatMap((node) => flattenTrail(node, []))

function BreadcrumbTrailTree() {
  const [open, setOpen] = useState<Set<string>>(() => new Set(['src', 'content']))
  const [selected, setSelected] = useState(1)

  const toggle = (id: string): void => {
    setOpen((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const trail = TRAILS[selected] ?? []

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 rounded-md border border-line bg-surface-2/60 px-2 py-1.5">
          {trail.map((segment, index) => (
            <span key={`${segment}-${index}`} className="flex items-center gap-1">
              {index > 0 ? <ChevronRight className="size-3 text-subtle" aria-hidden /> : null}
              <span
                className={cn(
                  'font-mono text-[11px]',
                  index === trail.length - 1 ? 'text-fg' : 'text-subtle',
                )}
              >
                {segment}
              </span>
            </span>
          ))}
        </nav>
        <ul className="flex flex-col gap-0.5">
          {TRAILS.map((row, index) => {
            const depth = row.length - 1
            const isOpen = open.has(row[depth] ?? '')
            const isLeaf = depth >= 2
            return (
              <li key={`${row.join('/')}-${index}`}>
                <button
                  type="button"
                  onClick={() => setSelected(index)}
                  onDoubleClick={() => {
                    if (!isLeaf) toggle(row[depth] ?? '')
                  }}
                  aria-current={index === selected ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-center gap-1.5 rounded-sm py-1 text-left text-[12px] transition-colors',
                    index === selected
                      ? 'bg-primary-soft text-primary'
                      : 'text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                  style={{ paddingLeft: `${depth * 14 + 6}px` }}
                >
                  {isLeaf ? (
                    <span className="w-2.5 shrink-0" aria-hidden />
                  ) : (
                    <span
                      className={cn(
                        'flex size-2.5 shrink-0 items-center justify-center text-subtle transition-transform',
                        isOpen && 'rotate-90',
                      )}
                      aria-hidden
                    >
                      <ChevronRight className="size-2.5" />
                    </span>
                  )}
                  {depth === 0 ? <Folder className="size-3 shrink-0" aria-hidden /> : null}
                  <span className="truncate font-mono">{row[depth]}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="text-[11px] text-subtle">{TRAILS.length} nodes · depth {trail.length}</p>
      </div>
    </div>
  )
}

const CHANNELS = [
  { id: 'deploys', label: 'Deployments', count: 12, kind: 'count' },
  { id: 'reviews', label: 'Review requests', count: 3, kind: 'count' },
  { id: 'billing', label: 'Billing', count: 1, kind: 'count' },
  { id: 'incidents', label: 'Incidents', count: 0, kind: 'dot' },
  { id: 'mentions', label: 'Mentions', count: 0, kind: 'dot' },
] as const

function NotificationBadgeGroup() {
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(CHANNELS.map((channel) => [channel.id, channel.count])),
  )
  const total = CHANNELS.reduce((sum, channel) => sum + (counts[channel.id] ?? 0), 0)

  const clearAll = (): void => setCounts(Object.fromEntries(CHANNELS.map((channel) => [channel.id, 0])))

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-fg">Inbox</span>
          <span className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-subtle tabular-nums">{total} unread</span>
            <Button size="xs" variant="ghost" disabled={total === 0} onClick={clearAll}>
              Mark all read
            </Button>
          </span>
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
          {CHANNELS.map((channel) => {
            const value = counts[channel.id] ?? 0
            return (
              <li key={channel.id}>
                <button
                  type="button"
                  onClick={() =>
                    setCounts((previous) => ({ ...previous, [channel.id]: 0 }))
                  }
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
                >
                  <span className="truncate text-[13px] text-fg">{channel.label}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {channel.kind === 'dot' && value === 0 ? (
                      <span className="size-1.5 rounded-full bg-line-strong" aria-hidden />
                    ) : null}
                    {value > 0 ? (
                      <Badge tone={value > 9 ? 'danger' : 'primary'} size="sm" className="tabular-nums">
                        {value}
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-subtle">Clear</span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

const SERVICES = [
  { id: 'api', label: 'API' },
  { id: 'search', label: 'Search' },
  { id: 'billing', label: 'Billing' },
  { id: 'assets', label: 'Assets' },
]
const MATRIX_STATES = ['healthy', 'healthy', 'degraded', 'paused'] as const

function StatusPillMatrix() {
  const [hovered, setHovered] = useState<string | null>(null)

  const cell = (service: string, region: string): { state: string; tone: 'success' | 'warning' | 'neutral' } => {
    const serviceIndex = SERVICES.findIndex((item) => item.id === service)
    const regionIndex = REGIONS.findIndex((item) => item.id === region)
    const state = MATRIX_STATES[(serviceIndex * 2 + regionIndex) % MATRIX_STATES.length]
    return {
      state,
      tone: state === 'healthy' ? 'success' : state === 'degraded' ? 'warning' : 'neutral',
    }
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/70">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Service
                </th>
                {REGIONS.map((region) => (
                  <th
                    key={region.id}
                    scope="col"
                    className={cn(tableVariants.head, 'text-center font-mono normal-case')}
                  >
                    {region.code.split('-')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SERVICES.map((service) => (
                <tr key={service.id} className={tableVariants.row}>
                  <th scope="row" className="px-4 py-2.5 text-left text-[13px] font-medium text-fg">
                    {service.label}
                  </th>
                  {REGIONS.map((region) => {
                    const { state, tone } = cell(service.id, region.id)
                    const key = `${service.id}-${region.id}`
                    return (
                      <td
                        key={region.id}
                        onMouseEnter={() => setHovered(key)}
                        onMouseLeave={() => setHovered(null)}
                        className="px-2 py-2 text-center"
                      >
                        <span
                          title={`${service.label} in ${region.code}: ${state}`}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-[10px] font-medium transition-transform',
                            tone === 'success'
                              ? 'border-transparent bg-success/15 text-success'
                              : tone === 'warning'
                                ? 'border-transparent bg-warning/15 text-warning'
                                : 'border-line bg-surface-2 text-subtle',
                            hovered === key && 'scale-105',
                          )}
                        >
                          <span
                            className={cn(
                              'size-1.5 rounded-full',
                              tone === 'success'
                                ? 'bg-success'
                                : tone === 'warning'
                                  ? 'bg-warning'
                                  : 'bg-line-strong',
                            )}
                            aria-hidden
                          />
                          {state}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-subtle tabular-nums">
          {SERVICES.length * REGIONS.length} cells · derived from one state function
        </p>
      </div>
    </div>
  )
}

const DETAIL_SECTIONS: { title: string; rows: { label: string; value: string }[] }[] = [
  {
    title: 'Workspace',
    rows: [
      { label: 'Identifier', value: 'ws_2fKq81x' },
      { label: 'Slug', value: 'easy-to-find' },
      { label: 'Created', value: '2026-01-14' },
    ],
  },
  {
    title: 'Billing',
    rows: [
      { label: 'Plan', value: 'Enterprise' },
      { label: 'Rate', value: '$24.00 / seat' },
      { label: 'Next invoice', value: '2026-04-01' },
    ],
  },
]

function KeyValuePanel() {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const copy = (label: string, value: string): void => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    setCopied(label)
    timer.current = window.setTimeout(() => setCopied(null), 1500)
    void navigator.clipboard
      ?.writeText(value)
      .then(() => undefined)
      .catch(() => undefined)
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        {DETAIL_SECTIONS.map((section) => (
          <section key={section.title} className="overflow-hidden rounded-md border border-line">
            <h4 className="border-b border-line bg-surface-2/60 px-3 py-1.5 text-[11px] font-medium tracking-wide text-subtle uppercase">
              {section.title}
            </h4>
            <dl className="divide-y divide-line">
              {section.rows.map((row) => (
                <div key={row.label} className="group flex items-center justify-between gap-3 px-3 py-2">
                  <dt className="shrink-0 text-[12px] text-subtle">{row.label}</dt>
                  <dd className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-mono text-[12px] text-fg">{row.value}</span>
                    <button
                      type="button"
                      aria-label={`Copy ${row.label}`}
                      onClick={() => copy(row.label, row.value)}
                      className="flex size-5 shrink-0 items-center justify-center rounded-xs text-subtle opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none hover:bg-surface-2 hover:text-fg"
                    >
                      {copied === row.label ? (
                        <Check className="size-3 text-success" aria-hidden />
                      ) : (
                        <Copy className="size-3" aria-hidden />
                      )}
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  )
}

const RESPONSIVE_ROWS = [
  { id: 'rr-1', name: 'Entrance preset', owner: 'r.okonkwo', updated: '2h ago', state: 'Published' },
  { id: 'rr-2', name: 'Overlay tokens', owner: 'm.haas', updated: '5h ago', state: 'Draft' },
  { id: 'rr-3', name: 'Data table kit', owner: 's.iyer', updated: '1d ago', state: 'Published' },
]

function ResponsiveCardFallback() {
  return (
    <div className={FRAME}>
      <div className={BODY}>
        <div className="hidden overflow-hidden rounded-md border border-line sm:block">
          <table className={tableVariants.base}>
            <thead className="bg-surface-2/70">
              <tr>
                <th scope="col" className={tableVariants.head}>
                  Preset
                </th>
                <th scope="col" className={tableVariants.head}>
                  Owner
                </th>
                <th scope="col" className={tableVariants.head}>
                  Updated
                </th>
                <th scope="col" className={tableVariants.head}>
                  State
                </th>
              </tr>
            </thead>
            <tbody>
              {RESPONSIVE_ROWS.map((row) => (
                <tr key={row.id} className={tableVariants.row}>
                  <td className="truncate px-4 py-2.5 text-[13px] text-fg">{row.name}</td>
                  <td className="truncate px-4 py-2.5 font-mono text-[11px] text-muted">{row.owner}</td>
                  <td className="px-4 py-2.5 text-[12px] text-subtle">{row.updated}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={row.state === 'Published' ? 'success' : 'neutral'} size="sm">
                      {row.state}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="flex flex-col gap-2 sm:hidden">
          {RESPONSIVE_ROWS.map((row) => (
            <li key={row.id} className="flex flex-col gap-1.5 rounded-md border border-line bg-surface p-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-medium text-fg">{row.name}</span>
                <Badge tone={row.state === 'Published' ? 'success' : 'neutral'} size="sm">
                  {row.state}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-subtle">
                <Avatar fallback={row.owner.slice(0, 2).toUpperCase()} size={18} />
                <span className="font-mono">{row.owner}</span>
                <span aria-hidden>·</span>
                <span>{row.updated}</span>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-subtle">
          Same records, two markups; only one is in the accessibility tree at a time.
        </p>
      </div>
    </div>
  )
}

const SKELETON_ROWS = [
  { id: 'sk-1', name: 'Page transition', tokens: 34, updated: 'just now', state: 'Published' },
  { id: 'sk-2', name: 'Token inspector', tokens: 128, updated: '12 min ago', state: 'Draft' },
  { id: 'sk-3', name: 'Chart theme grid', tokens: 76, updated: '2 h ago', state: 'Published' },
  { id: 'sk-4', name: 'Scroll spy nav', tokens: 19, updated: 'yesterday', state: 'Archived' },
]

function TableSkeletonMirror() {
  const [loading, setLoading] = useState(true)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    timer.current = window.setTimeout(() => setLoading(false), 2600)
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const columns: Column<(typeof SKELETON_ROWS)[number]>[] = [
    { key: 'name', header: 'Preset', render: (row) => row.name },
    { key: 'tokens', header: 'Tokens', align: 'right', render: (row) => row.tokens },
    { key: 'updated', header: 'Updated', align: 'right', render: (row) => row.updated },
    {
      key: 'state',
      header: 'State',
      align: 'right',
      render: (row) => (
        <Badge tone={row.state === 'Published' ? 'success' : 'neutral'} size="sm">
          {row.state}
        </Badge>
      ),
    },
  ]

  return (
    <div className={FRAME}>
      <div className={BODY}>
        {loading ? (
          <div className="overflow-hidden rounded-md border border-line bg-surface">
            <table className={tableVariants.base}>
              <thead className="bg-surface-2/70">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={cn(tableVariants.head, column.align === 'right' && 'text-right')}
                    >
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: SKELETON_ROWS.length }).map((_, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-line">
                    <td className="px-4 py-3">
                      <Skeleton className="h-3 w-28" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="ml-auto h-3 w-8" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="ml-auto h-3 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="ml-auto h-5 w-14 rounded-pill" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={SKELETON_ROWS}
            className="rounded-md"
          />
        )}
        <p className="text-[11px] text-subtle">
          {loading ? 'Placeholder geometry matches the loaded rows exactly.' : 'Same column set, real values.'}
        </p>
      </div>
    </div>
  )
}

const STATE_ROWS = [
  { id: 'st-1', name: 'Entrance preset', owner: 'r.okonkwo' },
  { id: 'st-2', name: 'Overlay tokens', owner: 'm.haas' },
]

function ListEmptyErrorStates() {
  const [state, setState] = useState<'data' | 'empty' | 'error'>('data')
  const [retrying, setRetrying] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const retry = (): void => {
    setRetrying(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setRetrying(false)
      setState('data')
    }, 900)
  }

  return (
    <div className={FRAME}>
      <div className={BODY}>
        <Segmented
          size="sm"
          value={state}
          onChange={(next) => setState(next)}
          options={[
            { value: 'data', label: 'Data' },
            { value: 'empty', label: 'Empty' },
            { value: 'error', label: 'Error' },
          ]}
        />

        <div className="min-h-[11rem] rounded-md border border-line bg-surface">
          {state === 'data' ? (
            <ul className="divide-y divide-line">
              {STATE_ROWS.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="truncate text-[13px] text-fg">{row.name}</span>
                  <span className="truncate font-mono text-[11px] text-subtle">{row.owner}</span>
                </li>
              ))}
            </ul>
          ) : state === 'empty' ? (
            <EmptyState
              className="py-10"
              icon={<Search className="size-5" aria-hidden />}
              title="No presets match this filter"
              description="Clear the owner filter or widen the date range."
              action={
                <Button size="sm" variant="outline" onClick={() => setState('data')}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="flex h-full flex-col justify-center gap-3 p-4">
              <Alert
                tone="danger"
                icon={<TriangleAlert className="size-4 text-danger" aria-hidden />}
                title="Could not load presets"
              >
                The presets service returned 503 after two retries.
              </Alert>
              <Button size="sm" variant="secondary" loading={retrying} onClick={retry}>
                Retry
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const entries: EntryDraft[] = [
  {
    id: 'display2-master-detail',
    name: { zh: '主从双栏布局', en: 'Master Detail Layout' },
    description: {
      zh: '列表保持自身焦点域，方向键在选项内移动选择而非切换页面',
      en: 'The list owns its own focus and arrow keys move the selection instead of the page',
    },
    category: 'display',
    tags: ['layout', 'listbox', 'keyboard'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: MasterDetailLayout,
  },
  {
    id: 'display2-virtualised-list',
    name: { zh: '虚拟滚动长列表', en: 'Virtualised Long List' },
    description: {
      zh: '定高行按滚动偏移切片渲染，撑高占位块保留真实滚动长度',
      en: 'Fixed-height rows are sliced from the scroll offset while a spacer preserves the true scroll length',
    },
    category: 'display',
    tags: ['virtualisation', 'performance', 'list'],
    engines: ['css'],
    deps: [],
    demo: VirtualisedEventLog,
  },
  {
    id: 'display2-infinite-scroll',
    name: { zh: '无限滚动列表', en: 'Infinite Scrolling List' },
    description: {
      zh: '哨兵元素进入视口即追加一页，观察器在卸载时断开',
      en: 'A sentinel element appends the next page on intersection and the observer disconnects on unmount',
    },
    category: 'display',
    tags: ['infinite-scroll', 'observer', 'list'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: InfiniteScrollFeed,
  },
  {
    id: 'display2-sticky-header-table',
    name: { zh: '表头吸顶表格', en: 'Sticky Table Header' },
    description: {
      zh: '表头是滚动容器内的定位元素而非浮层，避免脱离表格层级的绘制顺序',
      en: 'The header is a positioned element inside the scroll port, not an overlay above it',
    },
    category: 'display',
    tags: ['table', 'sticky', 'scroll'],
    engines: ['css'],
    deps: [],
    demo: StickyHeaderLedger,
  },
  {
    id: 'display2-column-resize-table',
    name: { zh: '列宽拖拽表格', en: 'Column Resize Table' },
    description: {
      zh: '指针移动挂在 window 上，按列键存储宽度并设最小值夹取',
      en: 'Pointer move is bound on the window, widths are keyed per column, and a minimum clamps the result',
    },
    category: 'display',
    tags: ['table', 'pointer', 'resize'],
    engines: ['css'],
    deps: [],
    demo: ColumnResizeTable,
  },
  {
    id: 'display2-row-selection',
    name: { zh: '键盘行选择', en: 'Row Selection With Keyboard' },
    description: {
      zh: '网格角色配漫游焦点，空格切换当前行，Escape 清空整组选择',
      en: 'Grid roles pair with a roving cursor, space toggles the current row and Escape clears the set',
    },
    category: 'display',
    tags: ['selection', 'keyboard', 'a11y'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: RowSelectionKeyboard,
  },
  {
    id: 'display2-inline-cell-edit',
    name: { zh: '单元格内联编辑', en: 'Inline Editable Table Cell' },
    description: {
      zh: '数字列以等宽字形对齐，编辑态输入框在提交前不写回源状态',
      en: 'Numeric columns align on tabular figures and the editing input never writes back before commit',
    },
    category: 'display',
    tags: ['table', 'inline-edit', 'numeric'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: InlineEditableCell,
  },
  {
    id: 'display2-grouped-accordion-table',
    name: { zh: '分组折叠表格', en: 'Grouped Accordion Table' },
    description: {
      zh: '折叠标题汇总组内行聚合，面板内再嵌一张对齐相同列的表格',
      en: 'Each trigger aggregates its rows and the panel holds a table aligned to the same column grid',
    },
    category: 'display',
    tags: ['accordion', 'table', 'grouping'],
    engines: ['radix', 'css'],
    deps: [],
    demo: GroupedAccordionTable,
  },
  {
    id: 'display2-record-comparison',
    name: { zh: '两份记录对比', en: 'Comparison Between Two Records' },
    description: {
      zh: '两侧快照共用同一字段标识，差异行以删除线与强调色成对呈现',
      en: 'Both snapshots share one field identity and differences render as a struck value against an emphasised one',
    },
    category: 'display',
    tags: ['diff', 'table', 'comparison'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: RecordComparison,
  },
  {
    id: 'display2-audit-log-table',
    name: { zh: '审计日志表', en: 'Audit Log Table' },
    description: {
      zh: '时间列使用等宽字形分页，动作以等宽标记呈现便于扫读',
      en: 'The time column paginates on tabular figures while actions render as monospace tokens',
    },
    category: 'display',
    tags: ['table', 'audit', 'pagination'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: AuditLogTable,
  },
  {
    id: 'display2-tag-cloud',
    name: { zh: '按使用量排序的标签云', en: 'Tag Cloud By Usage Count' },
    description: {
      zh: '字号是使用次数的线性映射而非名次，点击把某个标签设为筛选条件',
      en: 'Type size is a linear map of usage count, not rank, and a click promotes one tag to a filter',
    },
    category: 'display',
    tags: ['tags', 'scaling', 'filter'],
    engines: ['css'],
    deps: [],
    demo: TagCloud,
  },
  {
    id: 'display2-breadcrumb-tree',
    name: { zh: '带面包屑的目录树', en: 'Breadcrumb Trail Tree' },
    description: {
      zh: '树节点路径被扁平化，任意选中项都能直接还原成面包屑序列',
      en: 'Node paths are flattened so any selection can be rebuilt into a breadcrumb sequence',
    },
    category: 'display',
    tags: ['tree', 'breadcrumb', 'hierarchy'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: BreadcrumbTrailTree,
  },
  {
    id: 'display2-notification-badges',
    name: { zh: '通知徽标分组', en: 'Notification Badge Group' },
    description: {
      zh: '总数由各频道计数聚合，清零动作写入同一份记录而非隐藏徽标',
      en: 'The total aggregates every channel and clearing writes zeros back into the same record',
    },
    category: 'display',
    tags: ['badge', 'notification', 'list'],
    engines: ['css'],
    deps: [],
    demo: NotificationBadgeGroup,
  },
  {
    id: 'display2-status-matrix',
    name: { zh: '状态徽标矩阵', en: 'Status Pill Matrix' },
    description: {
      zh: '行列交叉的色标由单个状态函数求值，避免维护一张手写状态表',
      en: 'Every cell is evaluated by one status function rather than a hand-maintained lookup table',
    },
    category: 'display',
    tags: ['matrix', 'status', 'table'],
    engines: ['css'],
    deps: [],
    demo: StatusPillMatrix,
  },
  {
    id: 'display2-key-value-panel',
    name: { zh: '键值详情面板', en: 'Key Value Detail Panel' },
    description: {
      zh: '按分组切分的定义列表，复制成功反馈由单一定时器复位',
      en: 'A sectioned definition list whose copy confirmation resets from a single timer',
    },
    category: 'display',
    tags: ['detail', 'key-value', 'clipboard'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: KeyValuePanel,
  },
  {
    id: 'display2-responsive-card-fallback',
    name: { zh: '表格的卡片回落', en: 'Responsive Card Fallback For A Table' },
    description: {
      zh: '窄屏替换为卡片而非压缩列宽，字段顺序在两份标记中保持一致',
      en: 'Narrow widths swap in cards instead of squeezing columns, keeping field order across both markups',
    },
    category: 'display',
    tags: ['responsive', 'table', 'cards'],
    engines: ['css'],
    deps: ['lucide-react'],
    demo: ResponsiveCardFallback,
  },
  {
    id: 'display2-table-skeleton',
    name: { zh: '镜像表格的骨架屏', en: 'Skeleton That Mirrors A Table' },
    description: {
      zh: '骨架行列数与真实表格一致，加载完成后不产生任何布局位移',
      en: 'Placeholder rows and columns match the real table so completion causes no layout shift',
    },
    category: 'display',
    tags: ['skeleton', 'table', 'loading'],
    engines: ['css'],
    deps: [],
    demo: TableSkeletonMirror,
  },
  {
    id: 'display2-list-empty-error',
    name: { zh: '列表空态与错误态', en: 'Empty And Error States For A List' },
    description: {
      zh: '三种状态共享同一容器尺寸，重试用可清理的定时器回到数据态',
      en: 'All three states share one container size and retry returns to data through a cleanable timer',
    },
    category: 'display',
    tags: ['states', 'empty', 'feedback'],
    engines: ['radix', 'css'],
    deps: ['lucide-react'],
    demo: ListEmptyErrorStates,
  },
]

export default entries