import { isFinished, isMissed, statusInfo } from '@/lib/booking-status'
import { dateKey, scheduledDay } from '@/lib/schedule'
import type { AdminBooking } from './admin-queries'

/** Whether a technician has been asked to come; unpaid bookings are still up to the customer. */
const asked = (booking: AdminBooking) => Boolean(booking.paymentId) || booking.amount === 0 || booking.source === 'reminder' || booking.source === 'warranty'

/** Visits that take place today; cancelled and declined ones do not. */
export const isToday = (booking: AdminBooking, now = new Date()) =>
  scheduledDay(booking) === dateKey(now) && !['Đã hủy', 'Từ chối'].includes(booking.status)

/** Sent to a technician who has not answered yet. */
export const isWaiting = (booking: AdminBooking, now = new Date()) =>
  asked(booking) && statusInfo(booking.status).step === 0 && !isMissed(booking, now)

/** Why the office should look at a booking, or undefined when it is on track. */
export function attention(booking: AdminBooking, now = new Date()): string | undefined {
  if (booking.status === 'Từ chối') return 'Kỹ thuật viên từ chối, cần người khác'
  if (isFinished(booking.status)) return undefined
  const day = scheduledDay(booking)
  if (statusInfo(booking.status).step >= 2 && day && day < dateKey(now)) return 'Quá ngày hẹn mà chưa có báo cáo, hãy gọi kỹ thuật viên'
  if (isMissed(booking, now)) return asked(booking) ? 'Đã qua ngày hẹn mà chưa làm' : 'Đã qua ngày hẹn, khách chưa thanh toán'
  if (asked(booking) && statusInfo(booking.status).step === 0 && scheduledDay(booking) === dateKey(now)) return 'Hẹn hôm nay mà chưa ai nhận'
  return undefined
}
