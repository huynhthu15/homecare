import clsx from 'clsx'
import { Bell, BellOff } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, iconButtonClass } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/states'
import { useNotifications } from './use-notifications'

const dots = { info: 'bg-primary', success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger', neutral: 'bg-muted' }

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
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    onClick={() => {
                      markRead([item.id])
                      setOpen(false)
                    }}
                    className="flex gap-3 px-4 py-3 transition-colors hover:bg-subtle"
                  >
                    <span className={clsx('mt-2 size-2 shrink-0 rounded-full', isRead(item.id) ? 'bg-transparent' : dots[item.tone])} />
                    <span className="min-w-0">
                      <span className={clsx('block text-sm', isRead(item.id) ? 'text-muted' : 'font-semibold')}>
                        {item.title}
                        {!isRead(item.id) && <span className="sr-only"> (chưa đọc)</span>}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted">{item.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {unread > 0 && (
              <div className="border-t border-line p-3">
                <Button variant="ghost" className="w-full" onClick={() => markRead(items.map((item) => item.id))}>
                  Đánh dấu tất cả đã đọc
                </Button>
              </div>
            )}
          </>
        )}
      </Dialog>
    </>
  )
}
