import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { cardClass } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { useConversations } from '@/lib/conversations'
import { formatAppointment } from '@/lib/schedule'
import { useSession } from '@/lib/session'
import type { Conversation } from '@/lib/visit-types'
import { messageTime } from './message-time'

/** Shared by customers and technicians: each sees the people they have visits with. */
export default function MessagesPage() {
  const technician = useSession()?.role === 'technician'
  return (
    <>
      <PageHeader title="Tin nhắn" />
      <Loaded queries={[useConversations()]}>
        {(conversations) => conversations.length === 0
          ? <EmptyState icon={MessageCircle} title="Chưa có cuộc trò chuyện nào" description={technician ? 'Khách nhắn cho bạn sẽ hiện ở đây.' : 'Khi lịch hẹn có kỹ thuật viên, bạn nhắn tin với họ tại đây.'} />
          : (
            <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
              {conversations.map((item) => (
                <li key={item.bookingId}><ConversationRow item={item} to={`${technician ? '/tech' : ''}/messages/${encodeURIComponent(item.bookingId)}`} mine={technician ? 'technician' : 'customer'} /></li>
              ))}
            </ul>
          )}
      </Loaded>
    </>
  )
}

function ConversationRow({ item, to, mine }: { item: Conversation; to: string; mine: string }) {
  const preview = item.last ? `${item.last.from === mine ? 'Bạn: ' : ''}${item.last.text}` : 'Chưa có tin nhắn'
  return (
    <Link to={to} className="flex items-center gap-3 p-4 transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
      <Avatar name={item.with} className="size-12" />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-3">
          <span className="min-w-0 truncate font-semibold">{item.with}</span>
          {item.last && <span className="ml-auto shrink-0 text-xs text-muted">{messageTime(item.last.createdAt)}</span>}
        </span>
        <span className="block truncate text-sm text-muted">{item.service}, {formatAppointment(item)}</span>
        <span className={`mt-0.5 block truncate text-sm ${item.unread > 0 ? 'font-semibold' : 'text-muted'}`}>{preview}</span>
      </span>
      {item.unread > 0 && (
        <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-ink">
          {item.unread}<span className="sr-only"> tin chưa đọc</span>
        </span>
      )}
    </Link>
  )
}
