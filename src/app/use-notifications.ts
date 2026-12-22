import { activeBookings, declinedBookings, needsPayment, statusInfo, type Tone } from '@/lib/booking-status'
import { useAlerts, useBookings, useReminders } from '@/lib/queries'
import { describeDue, formatAppointment } from '@/lib/schedule'
import { useNotificationPreferences, type NotificationTopic } from '@/lib/notification-preferences'
import { useSession } from '@/lib/session'
import { useStoredList } from '@/lib/stored-value'

export interface Notification {
  id: string
  topic: NotificationTopic
  title: string
  detail: string
  tone: Tone
  to: string
}

export function useNotifications() {
  const [readList, setReadList] = useStoredList(`homecare_read_${useSession()?.id ?? ''}`)
  const { isEnabled } = useNotificationPreferences()
  const allBookings = useBookings().data ?? []
  const bookings = activeBookings(allBookings)
  const reminders = useReminders().data ?? []
  const alerts = useAlerts().data ?? []

  const all: Notification[] = [
    ...declinedBookings(allBookings).map((item) => ({
      id: `booking-${item.id}-${item.status}`,
      topic: 'progress' as const,
      title: `${item.service}: cần đổi kỹ thuật viên`,
      detail: formatAppointment(item),
      tone: 'danger' as const,
      to: `/bookings/${encodeURIComponent(item.id)}`,
    })),
    ...bookings.filter(needsPayment).map((item) => ({
      id: `pay-${item.id}`,
      topic: 'payment' as const,
      title: `Thanh toán ${item.service}`,
      detail: formatAppointment(item),
      tone: 'warning' as const,
      to: `/payments/${encodeURIComponent(item.id)}`,
    })),
    // The status is part of the id, so each step of progress is a new, unread notification.
    ...bookings.filter((item) => !needsPayment(item)).map((item) => ({
      id: `booking-${item.id}-${item.status}`,
      topic: 'progress' as const,
      title: `${item.service}: ${statusInfo(item.status).label.toLowerCase()}`,
      detail: formatAppointment(item),
      tone: 'info' as const,
      to: `/bookings/${encodeURIComponent(item.id)}`,
    })),
    ...reminders.filter((item) => item.status === 'pending' && describeDue(item.dueDate).soon).map((item) => ({
      id: `reminder-${item.id}`,
      topic: 'maintenance' as const,
      title: item.title,
      detail: `${item.deviceName}, ${describeDue(item.dueDate).label.toLowerCase()}`,
      tone: 'warning' as const,
      to: `/devices?device=${encodeURIComponent(item.deviceId)}`,
    })),
    ...alerts.map((item) => ({
      id: item.id,
      topic: 'maintenance' as const,
      title: item.title,
      detail: item.desc,
      tone: 'danger' as const,
      to: '/devices',
    })),
  ]
  const items = all.filter((item) => isEnabled(item.topic))

  const isRead = (id: string) => readList.includes(id)
  const markRead = (ids: string[]) => {
    const current = new Set(all.map((item) => item.id))
    setReadList([...new Set([...readList, ...ids])].filter((id) => current.has(id)))
  }

  return { items, isRead, markRead, unread: items.filter((item) => !isRead(item.id)).length }
}
