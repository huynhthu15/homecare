import { ChevronRight, LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import { customerPages } from '@/app/navigation'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { useUnreadMessages } from '@/lib/conversations'
import { signOut, useSession } from '@/lib/session'

/** Everything that does not fit into the bottom bar of a phone. */
export default function MenuPage() {
  const session = useSession()
  const unread = useUnreadMessages()
  return (
    <>
      <PageHeader title="Tất cả mục" />
      <Link to="/profile" className={`${cardClass} mb-4 flex items-center gap-3 p-4 transition-colors hover:bg-subtle`}>
        <Avatar name={session?.name ?? ''} className="size-12" />
        <span className="min-w-0"><span className="block truncate font-semibold">{session?.name}</span><span className="block truncate text-sm text-muted">{session?.email}</span></span>
      </Link>
      <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
        {customerPages.map(({ to, label, icon: Icon, unread: counted }) => (
          <li key={to}>
            <Link to={to} className="flex min-h-14 items-center gap-3 px-4 font-semibold transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
              <Icon size={20} className="text-muted" aria-hidden />
              {label}
              {counted && unread > 0 && <span className="text-sm font-medium text-danger">{unread} chưa đọc</span>}
              <ChevronRight size={18} className="ml-auto text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Button variant="danger" className="mt-4 w-full" onClick={() => signOut()}><LogOut size={18} aria-hidden />Đăng xuất</Button>
    </>
  )
}
