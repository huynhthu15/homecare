import clsx from 'clsx'
import { CircleAlert, CircleCheck, CircleDot, Clock3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { statusInfo, type Tone } from '@/lib/booking-status'

const tones: Record<Tone, string> = {
  info: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-subtle text-muted',
}

const icons = { info: CircleDot, success: CircleCheck, warning: Clock3, danger: CircleAlert, neutral: CircleDot }

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const Icon = icons[tone]
  return (
    <span
      className={clsx(
        'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        tones[tone],
      )}
    >
      <Icon size={13} aria-hidden />
      {children}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const { label, tone } = statusInfo(status)
  return <Badge tone={tone}>{label}</Badge>
}
