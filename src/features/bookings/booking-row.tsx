import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { isFinished, isMissed, needsPayment } from '@/lib/booking-status'
import { formatCurrency } from '@/lib/format'
import { formatAppointment } from '@/lib/schedule'
import type { Booking } from '@/lib/types'

export function BookingRow({ booking }: { booking: Booking }) {
  const waitingForPayment = booking.status === 'Chờ xác nhận thanh toán'
  return (
    <Link
      to={`/bookings/${encodeURIComponent(booking.id)}`}
      className="flex items-center gap-3 rounded-control px-2 py-3 transition-colors hover:bg-subtle"
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{booking.service}</span>
          <StatusBadge status={booking.status} />
          {!isFinished(booking.status) && isMissed(booking) && <Badge tone="neutral">Đã qua giờ hẹn</Badge>}
          {needsPayment(booking) && !waitingForPayment && <Badge tone="warning">Chưa thanh toán</Badge>}
        </span>
        <span className="mt-1 block text-sm text-muted">
          {formatAppointment(booking)}
          {booking.technician && `, ${booking.technician}`}
        </span>
      </span>
      <span className="hidden text-sm font-semibold tabular-nums sm:block">{booking.amount === 0 ? 'Miễn phí' : formatCurrency(booking.amount)}</span>
      <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
    </Link>
  )
}
