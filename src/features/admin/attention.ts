import { isFinished, isMissed, statusInfo } from '@/lib/booking-status'
import { dateKey, scheduledDay } from '@/lib/schedule'
import type { AdminBooking } from './admin-queries'

/** Why the office should look at a booking, or undefined when it is on track. */
export function attention(booking: AdminBooking, now = new Date()): string | undefined {
  if (booking.status === 'Từ chối') return 'Kỹ thuật viên từ chối, cần người khác'
  if (isFinished(booking.status)) return undefined
  if (isMissed(booking, now)) return booking.paymentId ? 'Đã qua ngày hẹn mà chưa làm' : 'Đã qua ngày hẹn, khách chưa thanh toán'
  if (booking.paymentId && statusInfo(booking.status).step === 0 && scheduledDay(booking) === dateKey(now)) return 'Hẹn hôm nay mà chưa ai nhận'
  return undefined
}
