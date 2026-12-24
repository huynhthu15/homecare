import { useEffect, type ReactNode } from 'react'

interface Props {
  title: string
  description?: string
  action?: ReactNode
  /** For pages whose content opens with its own headline: the title is kept for screen readers and the tab. */
  hidden?: boolean
  /** Only the heading, for pages that arrange their own opening. */
  bare?: boolean
}

export function PageHeader({ title, description, action, hidden, bare }: Props) {
  useEffect(() => {
    document.title = `${title} | HomeCare`
  }, [title])

  if (hidden) return <h1 className="sr-only">{title}</h1>
  if (bare) return <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>

  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-muted">{description}</p>}
      </div>
      {action}
    </header>
  )
}
