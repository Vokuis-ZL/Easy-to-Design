import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import * as SliderPrimitive from '@radix-ui/react-slider'
import * as SelectPrimitive from '@radix-ui/react-select'
import * as LabelPrimitive from '@radix-ui/react-label'
import { Check, ChevronDown, Minus } from 'lucide-react'
import { Switch } from './primitives'
import { cn } from '@/lib/utils'

export function Label({
  className,
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root>): React.ReactElement {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'text-[13px] leading-none font-medium text-fg select-none peer-disabled:opacity-60',
        className,
      )}
      {...props}
    />
  )
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, type = 'text', ...props }, ref) {
    return (
      <input
        ref={ref}
        type={type}
        data-slot="input"
        className={cn(
          'flex h-9 w-full min-w-0 rounded-md border border-line bg-surface px-3 py-1 text-sm text-fg shadow-xs transition-[border-color,box-shadow] outline-none placeholder:text-subtle',
          'hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/25 focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'aria-invalid:border-danger aria-invalid:ring-danger/25',
          className,
        )}
        {...props}
      />
    )
  },
)

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, rows = 4, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      data-slot="textarea"
      className={cn(
        'flex w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-fg shadow-xs transition-[border-color,box-shadow] outline-none placeholder:text-subtle',
        'hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/25 focus-visible:outline-none',
        'disabled:cursor-not-allowed disabled:opacity-50 resize-y',
        className,
      )}
      {...props}
    />
  )
})

export interface FieldControlProps {
  'aria-describedby': string | undefined
  'aria-invalid': true | undefined
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  className,
  children,
}: {
  label?: React.ReactNode
  hint?: React.ReactNode
  error?: React.ReactNode
  htmlFor?: string
  className?: string
  children: React.ReactNode | ((control: FieldControlProps) => React.ReactNode)
}): React.ReactElement {
  const messageId = React.useId()
  const hasError = Boolean(error)
  const hasHint = !hasError && Boolean(hint)
  const control: FieldControlProps = {
    'aria-describedby': hasError || hasHint ? messageId : undefined,
    'aria-invalid': hasError ? true : undefined,
  }
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? <Label htmlFor={htmlFor}>{label}</Label> : null}
      {typeof children === 'function' ? children(control) : children}
      {error ? (
        <p id={messageId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-xs text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function Checkbox({
  className,
  checked,
  indeterminate = false,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & { indeterminate?: boolean }): React.ReactElement {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer flex size-4 shrink-0 items-center justify-center rounded-xs border border-line-strong bg-surface shadow-xs transition-colors outline-none',
        'hover:border-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-fg',
        'data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-fg',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      checked={indeterminate ? 'indeterminate' : checked}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        {indeterminate ? <Minus className="size-3" aria-hidden /> : <Check className="size-3" aria-hidden />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>): React.ReactElement {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn('grid gap-2', className)}
      {...props}
    />
  )
}

export function RadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>): React.ReactElement {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-fg">
      <RadioGroupPrimitive.Item
        data-slot="radio-item"
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface shadow-xs transition-colors outline-none',
          'hover:border-primary data-[state=checked]:border-primary disabled:opacity-50',
          className,
        )}
        {...props}
      >
        <RadioGroupPrimitive.Indicator className="size-1.5 rounded-full bg-primary-fg" />
      </RadioGroupPrimitive.Item>
      <span>{children}</span>
    </label>
  )
}

export function Slider({
  className,
  'aria-label': ariaLabel,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>): React.ReactElement {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn('relative flex w-full touch-none items-center select-none', className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-pill bg-surface-2">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={ariaLabel}
        className="block size-4 rounded-full border-2 border-primary bg-bg shadow-sm transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  )
}

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export function Select({
  options,
  value,
  onValueChange,
  placeholder = 'Select…',
  className,
  size = 'md',
  disabled,
}: {
  options: SelectOption[]
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  className?: string
  size?: 'sm' | 'md'
  disabled?: boolean
}): React.ReactElement {
  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      data-slot="select"
    >
      <SelectPrimitive.Trigger
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 text-sm text-fg shadow-xs transition-colors outline-none hover:border-line-strong focus:border-primary focus:ring-2 focus:ring-primary/25 data-[placeholder]:text-subtle disabled:cursor-not-allowed disabled:opacity-50',
          size === 'sm' ? 'h-8 text-[13px]' : 'h-9',
          className,
        )}
      >
        <span className="truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-subtle" aria-hidden />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="atlas-glass z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md shadow-lg"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="relative flex cursor-pointer items-center rounded-sm py-1.5 pr-8 pl-2.5 text-sm text-muted outline-none select-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-2 flex items-center">
                  <Check className="size-3.5 text-primary" aria-hidden />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export function OtpInput({
  length = 6,
  value,
  onChange,
  className,
  labelPrefix = 'digit',
}: {
  length?: number
  value: string
  onChange: (value: string) => void
  className?: string
  labelPrefix?: string
}): React.ReactElement {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {Array.from({ length }).map((_, index) => (
        <Input
          key={index}
          aria-label={`${labelPrefix} ${index + 1}`}
          inputMode="numeric"
          maxLength={1}
          value={value[index] ?? ''}
          onChange={(event) => {
            const next = value.split('')
            next[index] = event.target.value.slice(-1)
            onChange(next.join('').slice(0, length))
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !value[index]) {
              const next = value.split('')
              next[index - 1] = ''
              onChange(next.join(''))
            }
          }}
          className="h-11 w-11 text-center font-mono text-lg"
        />
      ))}
    </div>
  )
}

export function Rating({
  value,
  onChange,
  count = 5,
  className,
  label = 'rating',
}: {
  value: number
  onChange: (value: number) => void
  count?: number
  className?: string
  label?: string
}): React.ReactElement {
  const thumbs = React.useRef<(HTMLButtonElement | null)[]>([])
  const inRange = Number.isFinite(value) && value >= 1 && value <= count
  const focused = inRange ? value : Math.min(count, 1)

  const focusItem = (next: number) => {
    if (count < 1) {
      return
    }
    const clamped = ((next - 1 + count) % count) + 1
    onChange(clamped)
    thumbs.current[clamped - 1]?.focus()
  }

  return (
    <div className={cn('flex items-center gap-0.5', className)} role="radiogroup" aria-label={label}>
      {Array.from({ length: count }).map((_, index) => {
        const item = index + 1
        const active = index < value
        const checked = item === value
        return (
          <button
            key={index}
            ref={(node) => {
              thumbs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={item === focused ? 0 : -1}
            aria-label={`${item}`}
            onClick={() => onChange(item)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                event.preventDefault()
                focusItem(item + 1)
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                event.preventDefault()
                focusItem(item - 1)
              } else if (event.key === 'Home') {
                event.preventDefault()
                focusItem(1)
              } else if (event.key === 'End') {
                event.preventDefault()
                focusItem(count)
              } else if (event.key === ' ' || event.key === 'Enter') {
                event.preventDefault()
                onChange(item)
              }
            }}
            className="p-0.5 transition-transform hover:scale-115"
          >
            <svg
              viewBox="0 0 20 20"
              aria-hidden
              focusable="false"
              className={cn(
                'size-5 transition-colors',
                active ? 'fill-warning text-warning' : 'fill-transparent text-line-strong',
              )}
            >
              <path d="M10 1.6l2.47 5.34 5.83.72-4.26 4.02 1.09 5.76L10 14.78l-5.13 2.66 1.09-5.76L1.7 7.66l5.83-.72z" />
            </svg>
          </button>
        )
      })}
    </div>
  )
}

export function SwitchField({
  label,
  description,
  checked,
  onCheckedChange,
  className,
}: {
  label: React.ReactNode
  description?: React.ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
}): React.ReactElement {
  return (
    <label className={cn('flex cursor-pointer items-center justify-between gap-4 py-2', className)}>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-fg">{label}</span>
        {description ? <span className="block text-xs text-subtle">{description}</span> : null}
      </span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  )
}