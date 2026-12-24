import { awaitsPayment, declinedBookings, missedVisits, statusInfo, unpaidFinished, upcomingBookings } from '@/lib/booking-status'
import { daysBetween, dateKey, describeDue, formatAppointment, midSentence } from '@/lib/schedule'
import type { Booking, Reminder } from '@/lib/types'

export interface NextAction {
  title: string
  detail: string
  cta: string
  to: string
  /** Set while a visit is under way. */
  step?: number
  bookingId?: string
}

/** The single most useful thing to do now: follow a visit in progress, replace a declined one, pay, then catch up on maintenance. */
export function nextAction(bookings: Booking[], reminders: Reminder[], now = new Date()): NextAction {
  const active = upcomingBookings(bookings, now)
  const moving = active.find((item) => statusInfo(item.status).step >= 2)
  if (moving) {
    const { step } = statusInfo(moving.status)
    return {
      title: `${moving.technician || 'Kỹ thuật viên'} ${step === 2 ? 'đang trên đường tới' : 'đang làm tại nhà bạn'}`,
      detail: `${moving.service}, hẹn ${midSentence(formatAppointment(moving, now))}.`,
      step,
      bookingId: moving.id,
      cta: 'Theo dõi',
      to: `/bookings/${encodeURIComponent(moving.id)}`,
    }
  }

  const declined = declinedBookings(bookings)[0]
  if (declined) {
    return {
      title: `${declined.service} cần đổi kỹ thuật viên`,
      detail: `Kỹ thuật viên không nhận lịch ${midSentence(formatAppointment(declined, now))}.`,
      cta: 'Chọn người khác',
      to: `/bookings/${encodeURIComponent(declined.id)}/move`,
    }
  }

  const missed = missedVisits(bookings, now)[0]
  if (missed) {
    return {
      title: `${missed.service} đã qua ngày hẹn`,
      detail: `Lịch ${midSentence(formatAppointment(missed, now))} chưa được làm. Hãy chọn ngày khác hoặc hủy lịch.`,
      cta: 'Chọn ngày khác',
      to: `/bookings/${encodeURIComponent(missed.id)}/move`,
    }
  }

  const unpaid = active.find((item) => awaitsPayment(item, now))
  if (unpaid) {
    return {
      bookingId: unpaid.id,
      title: `Thanh toán để giữ lịch ${unpaid.service.toLowerCase()}`,
      detail: `Lịch hẹn ${midSentence(formatAppointment(unpaid, now))}.`,
      cta: 'Thanh toán',
      to: `/payments/${encodeURIComponent(unpaid.id)}`,
    }
  }

  const owed = unpaidFinished(bookings)[0]
  if (owed) {
    return {
      title: `Thanh toán lần ${owed.service.toLowerCase()}`,
      detail: `Kỹ thuật viên đã làm xong ${midSentence(formatAppointment(owed, now))}.`,
      cta: 'Thanh toán',
      to: `/payments/${encodeURIComponent(owed.id)}`,
    }
  }

  const due = reminders
    .filter((item) => item.status === 'pending' && daysBetween(dateKey(now), item.dueDate) <= 7)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  if (due) {
    return {
      title: due.title,
      detail: due.deviceName ? `${due.deviceName}: ${describeDue(due.dueDate, now).label.toLowerCase()}.` : `${describeDue(due.dueDate, now).label}.`,
      cta: 'Đặt lịch bảo trì',
      to: `/book?reminder=${encodeURIComponent(due.id)}`,
    }
  }

  const upcoming = active[0]
  if (upcoming) {
    return {
      bookingId: upcoming.id,
      title: `Sắp tới: ${upcoming.service}`,
      detail: `${formatAppointment(upcoming, now)}.`,
      cta: 'Xem lịch hẹn',
      to: `/bookings/${encodeURIComponent(upcoming.id)}`,
    }
  }

  return { title: 'Chưa có việc nào đến hạn', detail: 'Cần vệ sinh hay sửa chữa thì đặt lịch, chọn được giờ và người làm.', cta: 'Đặt lịch', to: '/book' }
}
