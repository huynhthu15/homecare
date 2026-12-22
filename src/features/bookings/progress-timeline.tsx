import clsx from 'clsx'
import { Check } from 'lucide-react'
import { isPaid, progressSteps, statusInfo, stepTimes } from '@/lib/booking-status'
import { formatDateTime } from '@/lib/format'
import type { Tracking } from '@/lib/types'

export function ProgressTimeline({ booking, job }: Pick<Tracking, 'booking' | 'job'>) {
  const { step: current, label } = statusInfo(booking.status)
  const times = stepTimes(booking.createdAt, job?.history)

  if (current === -1) {
    return (
      <p className="rounded-control bg-danger-soft p-4 text-sm font-medium text-danger">
        {booking.status === 'Từ chối'
          ? 'Kỹ thuật viên không thể nhận lịch này. Bạn hãy đặt lại với kỹ thuật viên khác.'
          : `${label}.`}
        {isPaid(booking) && ' Bạn đã thanh toán lịch này. Hãy liên hệ bộ phận hỗ trợ để được hoàn tiền hoặc chuyển sang lịch mới, vì lịch đặt lại sẽ tính tiền riêng.'}
      </p>
    )
  }

  return (
    <ol>
      {progressSteps.map((item, index) => {
        const done = index < current || current === progressSteps.length - 1
        const active = index === current && !done
        const last = index === progressSteps.length - 1
        return (
          <li key={item.label} aria-current={active ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && (
              <span aria-hidden className={clsx('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5', index < current ? 'bg-primary' : 'bg-line')} />
            )}
            <span
              aria-hidden
              className={clsx(
                'flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold',
                done && 'border-primary bg-primary text-primary-ink',
                active && 'border-primary bg-primary-soft text-primary',
                !done && !active && 'border-line text-muted',
              )}
            >
              {done ? <Check size={16} /> : index + 1}
            </span>
            <div className="min-w-0 pt-1">
              <p className={clsx('font-semibold', !done && !active && 'text-muted')}>
                {item.label}
                {done && <span className="sr-only"> (xong)</span>}
              </p>
              {active && <p className="mt-0.5 text-sm text-muted">{item.hint}</p>}
              {times[index] && <p className="mt-0.5 text-sm text-muted">{formatDateTime(times[index])}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
