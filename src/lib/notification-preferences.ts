import { useSession } from './session'
import { useStoredList } from './stored-value'

export const notificationTopics = [
  { id: 'progress', label: 'Tiến độ lịch hẹn', detail: 'Khi kỹ thuật viên nhận việc, di chuyển hoặc bắt đầu làm.' },
  { id: 'message', label: 'Tin nhắn', detail: 'Khi kỹ thuật viên nhắn cho bạn.' },
  { id: 'payment', label: 'Thanh toán', detail: 'Khi có lịch hẹn chưa thanh toán.' },
  { id: 'maintenance', label: 'Bảo trì thiết bị', detail: 'Khi thiết bị đến hạn hoặc có cảnh báo.' },
  { id: 'review', label: 'Đánh giá', detail: 'Khi một lần làm vừa xong và chờ bạn chấm sao.' },
] as const

export type NotificationTopic = (typeof notificationTopics)[number]['id']

export function useNotificationPreferences() {
  const [muted, setMuted] = useStoredList(`homecare_muted_${useSession()?.id ?? ''}`)
  return {
    isEnabled: (topic: NotificationTopic) => !muted.includes(topic),
    toggle: (topic: NotificationTopic) =>
      setMuted(muted.includes(topic) ? muted.filter((item) => item !== topic) : [...muted, topic]),
  }
}
