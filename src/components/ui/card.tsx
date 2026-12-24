import clsx from 'clsx'
import type { ReactNode } from 'react'

export const cardClass = 'rounded-card border border-line bg-surface shadow-card'

interface Props {
  title?: string
  description?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}

export function Card({ title, description, action, className, children }: Props) {
  return (
    <section className={clsx(cardClass, 'min-w-0 p-4 sm:p-5', className)}>
      {title && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
