import { declinedBookings, missedVisits, needsPayment, statusInfo, unpaidFinished, upcomingBookings, type Tone } from '@/lib/booking-status'
import { formatCurrency } from '@/lib/format'
import { useConversations } from '@/lib/conversations'
import { useNotificationPreferences, type NotificationTopic } from '@/lib/notification-preferences'
import { useAlerts, useBookings, useReminders } from '@/lib/queries'
import { describeDue, formatAppointment } from '@/lib/schedule'
import { useSession } from '@/lib/session'
import { useStoredList } from '@/lib/stored-value'
import type { Alert, Booking, Reminder } from '@/lib/types'
import type { Conversation } from '@/lib/visit-types'

export interface Notification {
  id: string
  topic: NotificationTopic
  title: string
  detail: string
  tone: Tone
  to: string
}

const RECENT_DAYS = 14
const bookingLink = (item: { id: string }) => `/bookings/${encodeURIComponent(item.id)}`

/** Built from what the app already knows, most urgent first. */
export function buildNotifications(all: Booking[], reminders: Reminder[], alerts: Alert[], conversations: Conversation[], now = new Date()): Notification[] {
  const upcoming = upcomingBookings(all, now)
  const reviewable = all.filter((item) =>
    item.completedAt && !item.reviewId && item.source !== 'warranty' && now.getTime() - Date.parse(item.completedAt) < RECENT_DAYS * 86_400_000)

  return [
    ...declinedBookings(all).map((item) => ({
      id: `booking-${item.id}-${item.status}-${item.scheduledAt}`, topic: 'progress' as const, tone: 'danger' as const,
      title: `${item.service}: cần đổi kỹ thuật viên`, detail: formatAppointment(item, now), to: bookingLink(item),
    })),
    ...all.filter((item) => item.cancelledBy === 'admin' && now.getTime() - Date.parse(item.cancelledAt ?? '') < RECENT_DAYS * 86_400_000).map((item) => ({
      id: `cancelled-${item.id}`, topic: 'progress' as const, tone: 'danger' as const, title: `${item.service}: HomeCare đã hủy lịch`,
      detail: item.refundedAmount ? `Đã hoàn ${formatCurrency(item.refundedAmount)}` : formatAppointment(item, now), to: bookingLink(item),
    })),
    ...missedVisits(all, now).map((item) => ({
      id: `missed-${item.id}-${item.scheduledAt}`, topic: 'progress' as const, tone: 'danger' as const,
      title: `${item.service}: đã qua ngày hẹn mà chưa làm`, detail: 'Chọn ngày khác hoặc hủy lịch', to: bookingLink(item),
    })),
    ...conversations.filter((item) => item.unread > 0 && item.last).map((item) => ({
      id: `message-${item.bookingId}-${item.last!.createdAt}`, topic: 'message' as const, tone: 'info' as const,
      title: `Tin nhắn từ ${item.with}`, detail: item.last!.text, to: `/messages/${encodeURIComponent(item.bookingId)}`,
    })),
    ...[...upcoming.filter((item) => needsPayment(item, now)), ...unpaidFinished(all)].map((item) => ({
      id: `pay-${item.id}`, topic: 'payment' as const, tone: 'warning' as const,
      title: `Thanh toán ${item.service}`, detail: formatAppointment(item, now), to: `/payments/${encodeURIComponent(item.id)}`,
    })),
    // Status and time are part of the id, so each step, also after a move, is a new, unread notification.
    ...upcoming.filter((item) => !needsPayment(item, now) || statusInfo(item.status).step > 0).map((item) => ({
      id: `booking-${item.id}-${item.status}-${item.scheduledAt}`, topic: 'progress' as const, tone: 'info' as const,
      title: `${item.service}: ${statusInfo(item.status).label.toLowerCase()}`, detail: formatAppointment(item, now), to: bookingLink(item),
    })),
    ...reviewable.map((item) => ({
      id: `review-${item.id}`, topic: 'review' as const, tone: 'success' as const,
      title: `Đánh giá lần ${item.service.toLowerCase()}`, detail: `${item.technician} làm ${formatAppointment(item, now).replace(/^(Hôm|Ngày)/, (word) => word.toLowerCase())}`, to: bookingLink(item),
    })),
    ...reminders.filter((item) => item.status === 'pending' && describeDue(item.dueDate, now).soon).map((item) => ({
      id: `reminder-${item.id}-${item.dueDate}`, topic: 'maintenance' as const, tone: 'warning' as const, title: item.title,
      detail: [item.deviceName, describeDue(item.dueDate, now).label.toLowerCase()].filter(Boolean).join(', '), to: `/book?reminder=${encodeURIComponent(item.id)}`,
    })),
    ...alerts.map((item) => ({
      id: item.id, topic: 'maintenance' as const, tone: 'danger' as const, title: item.title, detail: item.desc,
      to: item.deviceId ? `/devices?device=${encodeURIComponent(item.deviceId)}` : '/devices',
    })),
  ]
}

export function useNotifications() {
  const [readList, setReadList] = useStoredList(`homecare_read_${useSession()?.id ?? ''}`)
  const { isEnabled } = useNotificationPreferences()
  const queries = { bookings: useBookings(), reminders: useReminders(), alerts: useAlerts(), conversations: useConversations() }
  const loaded = Object.values(queries).every((item) => item.data)
  const all = buildNotifications(queries.bookings.data ?? [], queries.reminders.data ?? [], queries.alerts.data ?? [], queries.conversations.data ?? [])
  const items = all.filter((item) => isEnabled(item.topic))

  const isRead = (id: string) => readList.includes(id)
  const markRead = (ids: string[]) => {
    const current = new Set(all.map((item) => item.id))
    // Old entries are forgotten, but only once everything has loaded and is known to be gone.
    setReadList([...new Set([...readList, ...ids])].filter((id) => !loaded || current.has(id)))
  }

  return { queries: [queries.bookings, queries.reminders, queries.alerts, queries.conversations] as const, items, isRead, markRead, unread: items.filter((item) => !isRead(item.id)).length }
}
