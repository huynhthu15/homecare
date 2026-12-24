import { BellOff } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { NotificationRow } from '@/app/notification-row'
import { useNotifications } from '@/app/use-notifications'
import { Button, buttonClass } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { notificationTopics } from '@/lib/notification-preferences'
import type { Alert, Booking, Reminder } from '@/lib/types'
import type { Conversation } from '@/lib/visit-types'

export default function NotificationsPage() {
  const { queries, items, isRead, markRead, unread } = useNotifications()
  const [topic, setTopic] = useState('')
  const topics = notificationTopics.filter((item) => items.some((other) => other.topic === item.id))
  const visible = items.filter((item) => !topic || item.topic === topic || !topics.some((other) => other.id === topic))

  return (
    <>
      <PageHeader
        title="Thông báo"
        description={unread > 0 ? `${unread} thông báo chưa đọc.` : undefined}
        action={
          <div className="flex flex-wrap gap-2">
            {unread > 0 && <Button variant="secondary" onClick={() => markRead(items.map((item) => item.id))}>Đánh dấu tất cả đã đọc</Button>}
            <Link to="/profile" className={buttonClass('ghost')}>Chọn loại thông báo</Link>
          </div>
        }
      />
      {topics.length > 1 && (
        <ChoiceGroup legend="Hiển thị" className="mb-4 flex flex-wrap gap-2">
          {[{ id: '', label: 'Tất cả' }, ...topics].map((item) => (
            <Choice key={item.id} name="notification-topic" checked={topic === item.id} onChange={() => setTopic(item.id)} className="items-center !px-4 !py-2 font-semibold">{item.label}</Choice>
          ))}
        </ChoiceGroup>
      )}
      <Loaded<[Booking[], Reminder[], Alert[], Conversation[]]> queries={queries}>
        {() => visible.length === 0
        ? <EmptyState icon={BellOff} title="Chưa có thông báo" description="Tiến độ lịch hẹn, tin nhắn và việc bảo trì đến hạn sẽ hiện ở đây." />
        : (
          <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
            {visible.map((item) => <li key={item.id}><NotificationRow item={item} read={isRead(item.id)} onOpen={() => markRead([item.id])} /></li>)}
          </ul>
        )}
      </Loaded>
    </>
  )
}
