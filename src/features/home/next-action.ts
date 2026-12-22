import { declinedBookings, needsPayment, statusInfo, upcomingBookings } from '@/lib/booking-status'
import { daysBetween, dateKey, describeDue, formatAppointment, midSentence } from '@/lib/schedule'
import type { Booking, Reminder } from '@/lib/types'

export interface NextAction {
  title: string
  detail: string
  cta: string
  to: string
}

/** The single most useful thing to do now: follow a visit in progress, replace a declined one, pay, then catch up on maintenance. */
export function nextAction(bookings: Booking[], reminders: Reminder[], now = new Date()): NextAction {
  const active = upcomingBookings(bookings, now)
  const moving = active.find((item) => statusInfo(item.status).step >= 2)
  if (moving) {
    return {
      title: `${moving.service} đang được xử lý`,
      detail: `${moving.technician}: ${statusInfo(moving.status).label.toLowerCase()}.`,
      cta: 'Theo dõi',
      to: `/bookings/${encodeURIComponent(moving.id)}`,
    }
  }

  const declined = declinedBookings(bookings, now)[0]
  if (declined) {
    return {
      title: `${declined.service} cần đổi kỹ thuật viên`,
      detail: `Kỹ thuật viên không nhận lịch ${midSentence(formatAppointment(declined, now))}.`,
      cta: 'Xem lịch hẹn',
      to: `/bookings/${encodeURIComponent(declined.id)}`,
    }
  }

  const unpaid = active.find(needsPayment)
  if (unpaid) {
    return {
      title: `Thanh toán để giữ lịch ${unpaid.service.toLowerCase()}`,
      detail: `Lịch hẹn ${midSentence(formatAppointment(unpaid, now))}.`,
      cta: 'Thanh toán',
      to: `/payments/${encodeURIComponent(unpaid.id)}`,
    }
  }

  const due = reminders
    .filter((item) => item.status === 'pending' && daysBetween(dateKey(now), item.dueDate) <= 7)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  if (due) {
    return {
      title: due.title,
      detail: `${due.deviceName}: ${describeDue(due.dueDate, now).label.toLowerCase()}.`,
      cta: 'Đặt lịch bảo trì',
      to: `/book?reminder=${encodeURIComponent(due.id)}`,
    }
  }

  const upcoming = active[0]
  if (upcoming) {
    return {
      title: `Sắp tới: ${upcoming.service}`,
      detail: `${formatAppointment(upcoming, now)}.`,
      cta: 'Xem lịch hẹn',
      to: `/bookings/${encodeURIComponent(upcoming.id)}`,
    }
  }

  return { title: 'Mọi thứ đều ổn', detail: 'Không có việc nào cần bạn xử lý lúc này.', cta: 'Đặt dịch vụ', to: '/book' }
}
