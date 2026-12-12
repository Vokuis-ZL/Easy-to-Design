import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import * as HoverCardPrimitive from '@radix-ui/react-hover-card'
import * as ContextMenuPrimitive from '@radix-ui/react-context-menu'
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog'
import { Check, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const overlayClass =
  'fixed inset-0 z-50 bg-[var(--atlas-overlay)] backdrop-blur-[3px] data-[state=open]:animate-[atlas-overlay-in_0.22s_ease-out] data-[state=closed]:animate-[atlas-overlay-out_0.18s_ease-in]'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close
export const DialogTitle = DialogPrimitive.Title
export const DialogDescription = DialogPrimitive.Description

export function DialogContent({
  className,
  children,
  hideClose = false,
  closeLabel = 'close',
  size = 'md',
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  hideClose?: boolean
  closeLabel?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}): React.ReactElement {
  const widths = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-none',
  }
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClass} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-surface shadow-lg',
          'data-[state=open]:animate-[atlas-dialog-in_0.26s_cubic-bezier(0.16,1,0.3,1)]',
          widths[size],
          className,
        )}
        {...props}
      >
        {children}
        {hideClose ? null : (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="absolute top-4 right-4 rounded-sm p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" aria-hidden />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div className={cn('flex flex-col gap-1.5 p-6 pb-3', className)} {...props} />
}

export function DialogBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div className={cn('px-6 pb-2 text-sm text-muted', className)} {...props} />
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div
      className={cn('flex items-center justify-end gap-2 p-6 pt-4', className)}
      {...props}
    />
  )
}

export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close
export const SheetTitle = DialogPrimitive.Title

export function SheetContent({
  className,
  children,
  side = 'right',
  closeLabel = 'close',
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  side?: 'top' | 'right' | 'bottom' | 'left'
  closeLabel?: string
}): React.ReactElement {
  const sides = {
    top: 'inset-x-0 top-0 border-b data-[state=open]:animate-[atlas-sheet-top-in_0.3s_cubic-bezier(0.16,1,0.3,1)]',
    bottom:
      'inset-x-0 bottom-0 border-t data-[state=open]:animate-[atlas-sheet-bottom-in_0.3s_cubic-bezier(0.16,1,0.3,1)]',
    left: 'inset-y-0 left-0 w-[min(22rem,90vw)] border-r data-[state=open]:animate-[atlas-sheet-left-in_0.3s_cubic-bezier(0.16,1,0.3,1)]',
    right:
      'inset-y-0 right-0 w-[min(22rem,90vw)] border-l data-[state=open]:animate-[atlas-sheet-right-in_0.3s_cubic-bezier(0.16,1,0.3,1)]',
  }
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClass} />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          'fixed z-50 flex flex-col border-line bg-surface shadow-lg',
          sides[side],
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute top-4 right-4 rounded-sm p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <X className="size-4" aria-hidden />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div className={cn('flex flex-col gap-1 border-b border-line p-5', className)} {...props} />
}

export function SheetBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div className={cn('flex-1 overflow-y-auto p-5', className)} {...props} />
}

export function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div className={cn('border-t border-line p-5', className)} {...props} />
}

export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger

export function PopoverContent({
  className,
  align = 'center',
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>): React.ReactElement {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        data-slot="popover-content"
        className={cn(
          'atlas-glass z-50 w-72 rounded-lg p-4 text-sm shadow-lg outline-none',
          'data-[state=open]:animate-[atlas-pop-in_0.2s_cubic-bezier(0.16,1,0.3,1)]',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

export const TooltipProvider = TooltipPrimitive.Provider
export const Tooltip = TooltipPrimitive.Root
export const TooltipTrigger = TooltipPrimitive.Trigger

export function TooltipContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>): React.ReactElement {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        data-slot="tooltip-content"
        className={cn(
          'z-50 rounded-sm border border-line bg-elevated px-2 py-1 text-xs text-fg shadow-md',
          'data-[state=delayed-open]:animate-[atlas-fade-up_0.16s_ease-out]',
          className,
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  )
}

export const DropdownMenu = DropdownMenuPrimitive.Root
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        sideOffset={sideOffset}
        data-slot="dropdown-content"
        className={cn(
          'atlas-glass z-50 min-w-[11rem] rounded-lg p-1.5 shadow-lg',
          'data-[state=open]:animate-[atlas-pop-in_0.18s_cubic-bezier(0.16,1,0.3,1)]',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

export function DropdownMenuItem({
  className,
  destructive = false,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & { destructive?: boolean }): React.ReactElement {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        'relative flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none select-none',
        'data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        destructive && 'text-danger data-[highlighted]:text-danger',
        className,
      )}
      {...props}
    />
  )
}

export function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      className={cn(
        'relative flex cursor-pointer items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm text-muted outline-none select-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg',
        className,
      )}
      {...props}
    >
      {children}
      <span className="absolute right-2 flex items-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="size-3.5 text-primary" aria-hidden />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
    </DropdownMenuPrimitive.CheckboxItem>
  )
}

export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Label>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.Label
      className={cn('px-2 py-1.5 text-[11px] font-medium tracking-wide text-subtle uppercase', className)}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-line', className)} {...props} />
  )
}

export function DropdownMenuSub({
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.Sub {...props}>
      {children}
    </DropdownMenuPrimitive.Sub>
  )
}

export function DropdownMenuSubTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.SubTrigger
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg',
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRight className="ml-auto size-3.5" aria-hidden />
    </DropdownMenuPrimitive.SubTrigger>
  )
}

export function DropdownMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>): React.ReactElement {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.SubContent
        className={cn(
          'atlas-glass z-50 min-w-[10rem] rounded-lg p-1.5 shadow-lg data-[state=open]:animate-[atlas-pop-in_0.18s_ease-out]',
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

export const HoverCard = HoverCardPrimitive.Root
export const HoverCardTrigger = HoverCardPrimitive.Trigger

export function HoverCardContent({
  className,
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.Content>): React.ReactElement {
  return (
    <HoverCardPrimitive.Portal>
      <HoverCardPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          'atlas-glass z-50 w-72 rounded-lg p-4 shadow-lg outline-none',
          'data-[state=open]:animate-[atlas-pop-in_0.2s_cubic-bezier(0.16,1,0.3,1)]',
          className,
        )}
        {...props}
      />
    </HoverCardPrimitive.Portal>
  )
}

export const ContextMenu = ContextMenuPrimitive.Root
export const ContextMenuTrigger = ContextMenuPrimitive.Trigger

export function ContextMenuContent({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Content>): React.ReactElement {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Content
        className={cn('atlas-glass z-50 min-w-[11rem] rounded-lg p-1.5 shadow-lg', className)}
        {...props}
      />
    </ContextMenuPrimitive.Portal>
  )
}

export function ContextMenuItem({
  className,
  destructive = false,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Item> & { destructive?: boolean }): React.ReactElement {
  return (
    <ContextMenuPrimitive.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted outline-none select-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-fg',
        destructive && 'text-danger',
        className,
      )}
      {...props}
    />
  )
}

export const AlertDialog = AlertDialogPrimitive.Root
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger

export function AlertDialogContent({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content>): React.ReactElement {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay className={overlayClass} />
      <AlertDialogPrimitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-surface p-6 shadow-lg',
          'data-[state=open]:animate-[atlas-dialog-in_0.26s_cubic-bezier(0.16,1,0.3,1)]',
          className,
        )}
        {...props}
      />
    </AlertDialogPrimitive.Portal>
  )
}

export function AlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action>): React.ReactElement {
  return (
    <AlertDialogPrimitive.Action
      className={cn(
        'inline-flex h-9 items-center justify-center rounded-md bg-danger px-4 text-sm font-medium text-danger-fg shadow-xs transition-colors hover:bg-danger/90',
        className,
      )}
      {...props}
    />
  )
}

export function AlertDialogCancel({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>): React.ReactElement {
  return (
    <AlertDialogPrimitive.Cancel
      className={cn(
        'inline-flex h-9 items-center justify-center rounded-md border border-line px-4 text-sm font-medium text-fg transition-colors hover:bg-surface-2',
        className,
      )}
      {...props}
    />
  )
}