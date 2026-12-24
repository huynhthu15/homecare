import clsx from 'clsx'
import { Link } from 'react-router-dom'
import type { Notification } from './use-notifications'

const dots = { info: 'bg-primary', success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger', neutral: 'bg-muted' }

export const NotificationRow = ({ item, read, onOpen }: { item: Notification; read: boolean; onOpen: () => void }) => (
  <Link to={item.to} onClick={onOpen} className="flex gap-3 px-4 py-3 transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
    <span className={clsx('mt-2 size-2 shrink-0 rounded-full', read ? 'bg-transparent' : dots[item.tone])} />
    <span className="min-w-0">
      <span className={clsx('block text-sm', read ? 'text-muted' : 'font-semibold')}>
        {item.title}
        {!read && <span className="sr-only"> (chưa đọc)</span>}
      </span>
      <span className="mt-0.5 block text-sm text-muted">{item.detail}</span>
    </span>
  </Link>
)
