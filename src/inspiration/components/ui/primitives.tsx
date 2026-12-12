import * as React from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import * as ProgressPrimitive from '@radix-ui/react-progress'
import * as AvatarPrimitive from '@radix-ui/react-avatar'
import * as SeparatorPrimitive from '@radix-ui/react-separator'
import * as TogglePrimitive from '@radix-ui/react-toggle'
import * as SlotPrimitive from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium outline-none transition-[transform,background-color,color,border-color,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-fg shadow-xs hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/60',
        secondary:
          'bg-surface-2 text-fg border border-line hover:bg-elevated hover:border-line-strong',
        outline: 'border border-line bg-transparent text-fg hover:bg-surface-2 hover:border-line-strong',
        ghost: 'bg-transparent text-muted hover:bg-surface-2 hover:text-fg',
        soft: 'bg-primary-soft text-primary hover:bg-primary-soft/70',
        accent: 'bg-accent text-accent-fg shadow-xs hover:bg-accent/90',
        danger: 'bg-danger text-danger-fg shadow-xs hover:bg-danger/90',
        link: 'bg-transparent text-primary underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        xs: 'h-7 px-2.5 text-xs [&_svg]:size-3.5',
        sm: 'h-8 px-3 text-[13px] [&_svg]:size-4',
        md: 'h-9 px-4 text-sm [&_svg]:size-4',
        lg: 'h-11 px-6 text-base [&_svg]:size-5',
        icon: 'size-9 [&_svg]:size-4',
        'icon-sm': 'size-8 [&_svg]:size-4',
        'icon-lg': 'size-11 [&_svg]:size-5',
      },
      block: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', block: false },
  },
)

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  ButtonProps & { asChild?: false }
>(function Button(
  {
    className,
    variant,
    size,
    block,
    asChild = false,
    loading = false,
    children,
    disabled,
    type,
    ...props
  }: ButtonProps,
  ref,
) {
  const Comp = asChild ? SlotPrimitive.Slot : 'button'
  return (
    <Comp
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled ?? loading}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    >
      {loading ? <Loader2 className="animate-[atlas-spin_0.9s_linear_infinite]" aria-hidden /> : null}
      {children}
    </Comp>
  )
})

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-pill border font-medium whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'border-line bg-surface-2 text-muted',
        primary: 'border-transparent bg-primary-soft text-primary',
        accent: 'border-transparent bg-accent-soft text-accent',
        success: 'border-transparent bg-success/15 text-success',
        warning: 'border-transparent bg-warning/15 text-warning',
        danger: 'border-transparent bg-danger/15 text-danger',
        info: 'border-transparent bg-info/15 text-info',
        solid: 'border-transparent bg-primary text-primary-fg',
      },
      size: {
        sm: 'h-5 px-2 text-[11px]',
        md: 'h-6 px-2.5 text-xs',
        lg: 'h-7 px-3 text-[13px]',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'md' },
  },
)

interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, size, ...props }: BadgeProps): React.ReactElement {
  return <span data-slot="badge" className={cn(badgeVariants({ tone, size }), className)} {...props} />
}

export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>): React.ReactElement {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-line bg-surface-2 px-1.5 font-mono text-[11px] font-medium text-muted shadow-xs',
        className,
      )}
      {...props}
    />
  )
}

export function Spinner({
  className,
  label = 'loading',
  visibleLabel = false,
}: {
  className?: string
  label?: string
  visibleLabel?: boolean
}): React.ReactElement {
  return (
    <span
      role={visibleLabel ? undefined : 'status'}
      aria-label={visibleLabel ? undefined : label}
      aria-hidden={visibleLabel ? true : undefined}
      className={cn('inline-flex', className)}
    >
      <Loader2 className="size-4 animate-[atlas-spin_0.9s_linear_infinite] text-primary" aria-hidden />
    </span>
  )
}

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        'animate-[atlas-pulse_1.6s_ease-in-out_infinite] rounded-md bg-surface-2',
        className,
      )}
      {...props}
    />
  )
}

interface SeparatorProps extends React.ComponentProps<typeof SeparatorPrimitive.Root> {
  label?: string
}

export function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  label,
  ...props
}: SeparatorProps): React.ReactElement {
  if (label) {
    return (
      <div
        className={cn('flex items-center gap-3', className)}
        role="separator"
        aria-orientation={orientation}
        aria-label={label}
      >
        <span className="h-px flex-1 bg-line" aria-hidden />
        <span className="text-[11px] font-medium tracking-wide text-subtle uppercase" aria-hidden>
          {label}
        </span>
        <span className="h-px flex-1 bg-line" aria-hidden />
      </div>
    )
  }
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        'shrink-0 bg-line',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
      {...props}
    />
  )
}

export function Progress({
  value = 0,
  className,
  tone = 'primary',
  indeterminate = false,
  ...props
}: {
  value?: number
  className?: string
  tone?: 'primary' | 'accent' | 'success' | 'warning' | 'danger'
  indeterminate?: boolean
} & React.ComponentProps<typeof ProgressPrimitive.Root>): React.ReactElement {
  const toneClass = {
    primary: 'bg-primary',
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  }[tone]
  const safe = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={indeterminate ? undefined : safe}
      className={cn('relative h-2 w-full overflow-hidden rounded-pill bg-surface-2', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          'h-full w-full flex-1 rounded-pill transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
          toneClass,
          indeterminate && 'animate-[atlas-shimmer_1.4s_linear_infinite] w-1/3',
        )}
        style={indeterminate ? undefined : { transform: `translateX(-${100 - safe}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export function Avatar({
  src,
  fallback,
  size = 36,
  className,
  ring = false,
}: {
  src?: string
  fallback: string
  size?: number
  className?: string
  ring?: boolean
}): React.ReactElement {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2',
        ring && 'ring-2 ring-primary/50 ring-offset-2 ring-offset-[var(--atlas-bg)]',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? <AvatarPrimitive.Image src={src} alt={fallback} className="size-full object-cover" /> : null}
      <AvatarPrimitive.Fallback
        delayMs={src ? 400 : 0}
        className="flex size-full items-center justify-center font-medium text-muted"
        style={{ fontSize: size * 0.38 }}
      >
        {fallback}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}

interface ToggleProps extends React.ComponentProps<typeof TogglePrimitive.Root> {
  tone?: 'primary' | 'accent' | 'danger'
}

export function Toggle({ className, tone = 'primary', ...props }: ToggleProps): React.ReactElement {
  const toneClass = {
    primary: 'data-[state=on]:bg-primary data-[state=on]:text-primary-fg',
    accent: 'data-[state=on]:bg-accent data-[state=on]:text-accent-fg',
    danger: 'data-[state=on]:bg-danger data-[state=on]:text-danger-fg',
  }[tone]
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-sm border border-line bg-surface-2 text-transparent transition-colors hover:border-line-strong data-[state=on]:border-transparent',
        toneClass,
        className,
      )}
      {...props}
    >
      <Check className="size-3.5" aria-hidden />
    </TogglePrimitive.Root>
  )
}

export function Switch({
  className,
  tone = 'primary',
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  tone?: 'primary' | 'accent' | 'success' | 'danger'
}): React.ReactElement {
  const toneClass = {
    primary: 'data-[state=checked]:bg-primary',
    accent: 'data-[state=checked]:bg-accent',
    success: 'data-[state=checked]:bg-success',
    danger: 'data-[state=checked]:bg-danger',
  }[tone]
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-pill border border-transparent bg-surface-2 transition-colors outline-none disabled:cursor-not-allowed disabled:opacity-50',
        toneClass,
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-4 rounded-full bg-fg shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-[state=checked]:translate-x-4',
        )}
      />
    </SwitchPrimitive.Root>
  )
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean
}

export function Card({
  className,
  interactive = false,
  ...props
}: CardProps): React.ReactElement {
  return (
    <div
      data-slot="card"
      className={cn(
        'atlas-panel relative overflow-hidden',
        interactive && 'transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md',
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div data-slot="card-header" className={cn('flex flex-col gap-1.5 p-5', className)} {...props} />
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>): React.ReactElement {
  return (
    <h3
      data-slot="card-title"
      className={cn('font-display text-base leading-tight font-semibold text-fg', className)}
      {...props}
    />
  )
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>): React.ReactElement {
  return <p data-slot="card-desc" className={cn('text-sm text-muted', className)} {...props} />
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div data-slot="card-content" className={cn('p-5 pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center gap-2 border-t border-line p-5 pt-4', className)}
      {...props}
    />
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = 'md',
  label,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: React.ReactNode; id?: string }[]
  className?: string
  size?: 'sm' | 'md'
  label?: string
}): React.ReactElement {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-pill border border-line bg-surface-2 p-0.5',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            data-active={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative rounded-pill font-medium transition-colors duration-200 outline-none',
              size === 'sm' ? 'h-6 px-2.5 text-xs' : 'h-7 px-3 text-[13px]',
              active ? 'bg-primary text-primary-fg shadow-xs' : 'text-muted hover:text-fg',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function Alert({
  tone = 'info',
  title,
  children,
  className,
  icon,
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger'
  title?: React.ReactNode
  children?: React.ReactNode
  className?: string
  icon?: React.ReactNode
}): React.ReactElement {
  const tones = {
    info: 'border-info/30 bg-info/10 text-fg',
    success: 'border-success/30 bg-success/10 text-fg',
    warning: 'border-warning/30 bg-warning/10 text-fg',
    danger: 'border-danger/30 bg-danger/10 text-fg',
  }[tone]
  const dotTone = { info: 'bg-info', success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger' }[tone]
  const liveRole = tone === 'warning' || tone === 'danger' ? 'alert' : 'status'
  return (
    <div
      role={liveRole}
      className={cn('flex items-start gap-3 rounded-md border p-3.5 text-sm', tones, className)}
    >
      {icon ?? <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', dotTone)} aria-hidden />}
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className="text-muted">{children}</div> : null}
      </div>
    </div>
  )
}