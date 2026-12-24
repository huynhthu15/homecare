import clsx from 'clsx'
import { Check } from 'lucide-react'
import { awaitsPayment, canChange, isMissed, isPaid, progressSteps, statusInfo, stepTimes } from '@/lib/booking-status'
import { formatCurrency, formatDateTime } from '@/lib/format'
import type { Booking } from '@/lib/types'
import type { Tracking } from '@/lib/visit-types'

function stoppedText(booking: Booking) {
  if (booking.status === 'Từ chối') {
    return isPaid(booking) && !booking.cashDue
      ? 'Kỹ thuật viên không nhận được lịch này. Chọn người khác thì bạn không phải trả lại tiền, hủy thì được hoàn toàn bộ.'
      : 'Kỹ thuật viên không nhận được lịch này. Hãy chọn người khác hoặc hủy lịch.'
  }
  const who = booking.cancelledBy === 'admin' ? 'HomeCare đã hủy lịch hẹn này.' : 'Bạn đã hủy lịch hẹn này.'
  return booking.refundedAmount ? `${who} Đã hoàn ${formatCurrency(booking.refundedAmount)}.` : who
}

/** What has to happen before the visit moves on. */
function waitingText(booking: Booking) {
  if (awaitsPayment(booking)) return 'Thanh toán xong, yêu cầu mới được gửi tới kỹ thuật viên.'
  const refund = isPaid(booking) && !booking.cashDue ? ' hoặc hủy và được hoàn tiền' : ''
  return `Đang chờ ${booking.technician || 'kỹ thuật viên'} nhận việc. Nếu họ không nhận, bạn có thể chọn người khác${refund}.`
}

export function ProgressTimeline({ booking, job }: Pick<Tracking, 'booking' | 'job'>) {
  const { step: current } = statusInfo(booking.status)
  const times = stepTimes(booking.createdAt, job?.history)

  if (current === -1) {
    return <p className="rounded-control bg-danger-soft p-4 text-sm font-medium text-danger">{stoppedText(booking)}</p>
  }

  return (
    <>
    {canChange(booking) && isMissed(booking) && <p className="mb-5 rounded-control bg-danger-soft p-4 text-sm font-medium text-danger">Đã qua giờ hẹn mà chưa làm. Hãy đổi sang ngày khác hoặc hủy lịch.</p>}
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
              {active && <p className="mt-0.5 text-sm text-muted">{index === 0 && !isMissed(booking) ? waitingText(booking) : item.hint}</p>}
              {times[index] && <p className="mt-0.5 text-sm text-muted">{formatDateTime(times[index])}</p>}
            </div>
          </li>
        )
      })}
    </ol>
    </>
  )
}
