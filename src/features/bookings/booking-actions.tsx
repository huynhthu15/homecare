import { CalendarClock, CreditCard, RotateCcw, UserRoundPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { canChange, isMissed, isPaid, needsPayment, statusInfo } from '@/lib/booking-status'
import type { Booking } from '@/lib/types'
import { CancelDialog } from './cancel-dialog'

/** What the customer can do with a visit right now; the most useful action comes first and stands out. */
export function BookingActions({ booking }: { booking: Booking }) {
  const [cancelling, setCancelling] = useState(false)
  const id = encodeURIComponent(booking.id)
  const declined = booking.status === 'Từ chối'
  const missed = !declined && canChange(booking) && isMissed(booking)
  const { step } = statusInfo(booking.status)

  return (
    <div className="flex flex-wrap gap-2">
      {needsPayment(booking) && (
        <Link to={`/payments/${id}`} className={buttonClass('cta')}><CreditCard size={18} aria-hidden />Thanh toán</Link>
      )}
      {declined && <Link to={`/bookings/${id}/move`} className={buttonClass('cta')}><UserRoundPlus size={18} aria-hidden />Chọn kỹ thuật viên khác</Link>}
      {!declined && canChange(booking) && (
        <Link to={`/bookings/${id}/move`} className={buttonClass(missed ? 'cta' : 'secondary')}><CalendarClock size={18} aria-hidden />Đổi lịch</Link>
      )}
      {canChange(booking) && (
        <Button variant="danger" onClick={() => setCancelling(true)}>{isPaid(booking) && !booking.cashDue ? 'Hủy và hoàn tiền' : 'Hủy lịch'}</Button>
      )}
      {(step === 4 || booking.status === 'Đã hủy') && booking.serviceId && booking.source !== 'warranty' && (
        <Link to={`/book?service=${encodeURIComponent(booking.serviceId)}`} className={buttonClass('secondary')}><RotateCcw size={18} aria-hidden />Đặt lại dịch vụ này</Link>
      )}
      <CancelDialog booking={booking} open={cancelling} onOpenChange={setCancelling} />
    </div>
  )
}
