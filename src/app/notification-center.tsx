import { Bell, BellOff } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonClass, iconButtonClass } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/states'
import { NotificationRow } from './notification-row'
import { useNotifications } from './use-notifications'

const SHOWN = 6

export function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const { items, isRead, markRead, unread } = useNotifications()

  return (
    <>
      <button
        type="button"
        className={iconButtonClass}
        onClick={() => setOpen(true)}
        aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-xs font-bold text-surface">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen} title="Thông báo">
        {items.length === 0 ? (
          <div className="p-4"><EmptyState icon={BellOff} title="Chưa có thông báo" /></div>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {items.slice(0, SHOWN).map((item) => (
                <li key={item.id}>
                  <NotificationRow item={item} read={isRead(item.id)} onOpen={() => {
                    markRead([item.id])
                    setOpen(false)
                  }} />
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-center gap-2 border-t border-line p-3">
              <Link to="/notifications" onClick={() => setOpen(false)} className={buttonClass('secondary')}>Xem tất cả</Link>
              {unread > 0 && <Button variant="ghost" onClick={() => markRead(items.map((item) => item.id))}>Đánh dấu tất cả đã đọc</Button>}
            </div>
          </>
        )}
      </Dialog>
    </>
  )
}
