import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import * as AccordionPrimitive from '@radix-ui/react-accordion'
import * as CollapsiblePrimitive from '@radix-ui/react-collapsible'
import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area'
import { ChevronDown } from 'lucide-react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const Tabs = TabsPrimitive.Root

export function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>): React.ReactElement {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'inline-flex items-center gap-1 rounded-pill border border-line bg-surface-2 p-1',
        className,
      )}
      {...props}
    />
  )
}

export function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>): React.ReactElement {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-pill px-3.5 py-1.5 text-[13px] font-medium text-muted transition-colors outline-none',
        'hover:text-fg data-[state=active]:bg-primary data-[state=active]:text-primary-fg',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>): React.ReactElement {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        'mt-4 outline-none data-[state=active]:animate-[atlas-fade-up_0.24s_cubic-bezier(0.16,1,0.3,1)]',
        className,
      )}
      {...props}
    />
  )
}

export const Accordion = AccordionPrimitive.Root

export function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>): React.ReactElement {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn('border-b border-line last:border-b-0', className)}
      {...props}
    />
  )
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>): React.ReactElement {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group flex flex-1 items-center justify-between gap-4 py-4 text-left text-sm font-medium text-fg outline-none transition-colors hover:text-primary',
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDown
          className="size-4 shrink-0 text-subtle transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

export function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>): React.ReactElement {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="overflow-hidden text-sm text-muted data-[state=closed]:animate-[atlas-acc-up_0.24s_cubic-bezier(0.16,1,0.3,1)] data-[state=open]:animate-[atlas-acc-down_0.28s_cubic-bezier(0.16,1,0.3,1)]"
      {...props}
    >
      <div className={cn('pb-4 leading-relaxed', className)}>{children}</div>
    </AccordionPrimitive.Content>
  )
}

export const Collapsible = CollapsiblePrimitive.Root
export const CollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger
export const CollapsibleContent = CollapsiblePrimitive.CollapsibleContent

export function ScrollArea({
  className,
  children,
  viewportClassName,
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.Root> & { viewportClassName?: string }): React.ReactElement {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        className={cn('size-full rounded-[inherit] [&>div]:!block', viewportClassName)}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar
        orientation="vertical"
        className="flex w-2 touch-none select-none p-0.5 transition-colors"
      >
        <ScrollAreaPrimitive.Thumb className="relative flex-1 rounded-full bg-line-strong" />
      </ScrollAreaPrimitive.Scrollbar>
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

const tablePartVariants = cva('', {
  variants: {
    part: {
      base: 'w-full border-collapse text-sm',
      cell: 'border-b border-line px-4 py-3 text-left align-middle',
      head: 'px-4 py-3 text-left text-[11px] font-medium tracking-wide text-subtle uppercase whitespace-nowrap',
      row: 'transition-colors hover:bg-surface-2/60 data-[state=selected]:bg-primary-soft/60',
    },
  },
})

export const tableVariants = {
  base: tablePartVariants({ part: 'base' }),
  cell: tablePartVariants({ part: 'cell' }),
  head: tablePartVariants({ part: 'head' }),
  row: tablePartVariants({ part: 'row' }),
}

export interface Column<T> {
  key: string
  header: React.ReactNode
  render: (row: T, index: number) => React.ReactNode
  className?: string
  align?: 'left' | 'right' | 'center'
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  className,
  empty = 'No data',
  emptyLabel = 'No data',
  onRowClick,
  getRowLabel,
}: {
  columns: Column<T>[]
  rows: T[]
  className?: string
  empty?: React.ReactNode
  emptyLabel?: string
  onRowClick?: (row: T) => void
  getRowLabel?: (row: T, index: number) => string
}): React.ReactElement {
  return (
    <div
      aria-live="polite"
      className={cn('w-full overflow-x-auto rounded-md border border-line', className)}
    >
      <table className={tableVariants.base}>
        <thead className="bg-surface-2/60">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  tableVariants.head,
                  column.align === 'right' && 'text-right',
                  column.align === 'center' && 'text-center',
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-subtle">
                {typeof empty === 'string' ? (
                  empty
                ) : (
                  <>
                    <span className="sr-only">{emptyLabel}</span>
                    <span aria-hidden>{empty}</span>
                  </>
                )}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(tableVariants.row, onRowClick && 'cursor-pointer')}
              >
                {columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={cn(
                      tableVariants.cell,
                      column.align === 'right' && 'text-right',
                      column.align === 'center' && 'text-center',
                      column.className,
                    )}
                  >
                    {onRowClick && columnIndex === 0 ? (
                      <button
                        type="button"
                        aria-label={getRowLabel ? getRowLabel(row, index) : undefined}
                        onClick={(event) => {
                          event.stopPropagation()
                          onRowClick(row)
                        }}
                        className="block w-full cursor-pointer text-left"
                      >
                        {column.render(row, index)}
                      </button>
                    ) : (
                      column.render(row, index)
                    )}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({
  page,
  pageCount,
  onChange,
  className,
  label = 'pagination',
  prevLabel = 'Prev',
  nextLabel = 'Next',
  getPageLabel,
}: {
  page: number
  pageCount: number
  onChange: (page: number) => void
  className?: string
  label?: string
  prevLabel?: string
  nextLabel?: string
  getPageLabel?: (page: number) => string
}): React.ReactElement {
  return (
    <nav aria-label={label} className={cn('flex items-center justify-between gap-4 text-sm', className)}>
      <button
        type="button"
        onClick={() => onChange(Math.max(0, page - 1))}
        disabled={page === 0}
        className="rounded-md border border-line px-3 py-1.5 text-muted transition-colors hover:border-line-strong hover:text-fg disabled:opacity-40"
      >
        {prevLabel}
      </button>
      <div className="flex items-center gap-1">
        {Array.from({ length: pageCount }).map((_, index) => (
          <button
            key={index}
            type="button"
            aria-current={index === page ? 'page' : undefined}
            aria-label={getPageLabel ? getPageLabel(index) : undefined}
            onClick={() => onChange(index)}
            className={cn(
              'size-8 rounded-md text-[13px] transition-colors',
              index === page ? 'bg-primary text-primary-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
            )}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.min(pageCount - 1, page + 1))}
        disabled={page >= pageCount - 1}
        className="rounded-md border border-line px-3 py-1.5 text-muted transition-colors hover:border-line-strong hover:text-fg disabled:opacity-40"
      >
        {nextLabel}
      </button>
    </nav>
  )
}

export function Timeline({
  items,
  className,
}: {
  items: { time: string; title: string; description?: string }[]
  className?: string
}): React.ReactElement {
  return (
    <ol className={cn('relative space-y-5 border-l border-line pl-6', className)}>
      {items.map((item) => (
        <li key={`${item.time}-${item.title}`} className="relative">
          <span
            className="absolute top-1.5 -left-[1.9rem] size-2.5 rounded-full border-2 border-primary bg-bg"
            aria-hidden
          />
          <time className="font-mono text-[11px] text-subtle">{item.time}</time>
          <p className="text-sm font-medium text-fg">{item.title}</p>
          {item.description ? (
            <p className="text-[13px] text-muted">{item.description}</p>
          ) : null}
        </li>
      ))}
    </ol>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  icon?: React.ReactNode
  className?: string
}): React.ReactElement {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-14 text-center', className)}>
      {icon ? (
        <div className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-subtle">
          {icon}
        </div>
      ) : null}
      <div>
        <p className="text-sm font-medium text-fg">{title}</p>
        {description ? <p className="mt-1 text-[13px] text-subtle">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function Steps({
  steps,
  current,
  className,
}: {
  steps: string[]
  current: number
  className?: string
}): React.ReactElement {
  return (
    <ol className={cn('flex items-center gap-2', className)}>
      {steps.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={step} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors',
                done && 'bg-primary text-primary-fg',
                active && 'bg-primary-soft text-primary ring-2 ring-primary/40',
                !done && !active && 'bg-surface-2 text-subtle',
              )}
            >
              {index + 1}
            </span>
            <span
              className={cn(
                'hidden truncate text-[13px] sm:inline',
                active || done ? 'text-fg' : 'text-subtle',
              )}
            >
              {step}
            </span>
            {index < steps.length - 1 ? (
              <span className="h-px flex-1 bg-line" aria-hidden />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}