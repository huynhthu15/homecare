import * as Radix from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { iconButtonClass } from './button'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  hideHeader?: boolean
  /** For forms: a tap beside the dialog must not throw away what was typed. */
  keepOpen?: boolean
  children: ReactNode
}

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Dialog({ open, onOpenChange, title, description, hideHeader = false, keepOpen = false, children }: Props) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 bg-slate-950/60" />
        <Radix.Content
          {...(!description && { 'aria-describedby': undefined })}
          onInteractOutside={keepOpen ? (event) => event.preventDefault() : undefined}
          className={clsx(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-card border border-line bg-surface shadow-2xl',
            'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-[10dvh] sm:max-h-[80dvh] sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:rounded-card',
          )}
        >
          <div className={hideHeader ? 'sr-only' : 'no-print flex items-start justify-between gap-3 border-b border-line p-4'}>
            <div>
              <Radix.Title className="text-lg font-semibold">{title}</Radix.Title>
              {description && <Radix.Description className="mt-1 text-sm text-muted">{description}</Radix.Description>}
            </div>
            {!hideHeader && (
              <Radix.Close className={iconButtonClass} aria-label="Đóng">
                <X size={20} />
              </Radix.Close>
            )}
          </div>
          <div className="min-h-0 overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  )
}
