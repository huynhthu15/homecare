import type { UseQueryResult } from '@tanstack/react-query'
import clsx from 'clsx'
import { CloudOff, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '@/lib/api'
import { Button } from './button'

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={clsx('animate-pulse rounded-card bg-line/70', className)} />
)

export function PageSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Đang tải…</span>
      <Skeleton className="h-28" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
    </div>
  )
}

interface EmptyProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyProps) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-control/60 px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon size={24} aria-hidden />
      </span>
      <p className="mt-3 font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-card border border-danger/40 bg-danger-soft px-6 py-10 text-center">
      <CloudOff size={28} className="text-danger" aria-hidden />
      <p className="mt-3 font-semibold">Chưa tải được dữ liệu</p>
      <p className="mt-1 text-sm">{errorMessage(error)}</p>
      <Button variant="secondary" className="mt-4" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  )
}

interface LoadedProps<T extends unknown[]> {
  queries: readonly [...{ [K in keyof T]: UseQueryResult<T[K]> }]
  skeleton?: ReactNode
  children: (...data: T) => ReactNode
}

/** Renders children once every query has data. Data already shown stays visible if a refresh fails. */
export function Loaded<T extends unknown[]>({ queries, skeleton = <PageSkeleton />, children }: LoadedProps<T>) {
  const list = queries as readonly UseQueryResult<unknown>[]
  const failed = list.filter((query) => query.isError && query.data === undefined)
  if (failed.length > 0) {
    return <ErrorState error={failed[0]?.error} onRetry={() => failed.forEach((query) => void query.refetch())} />
  }
  if (list.some((query) => query.data === undefined)) return skeleton
  return children(...(list.map((query) => query.data) as T))
}
