import clsx from 'clsx'
import { NavLink } from 'react-router-dom'
import { useUnreadMessages } from '@/lib/conversations'
import type { NavItem } from './navigation'

/** Section homes are only current on their own address, not on every page below them. */
const exact = ['/', '/tech', '/admin']

function Unread({ className }: { className: string }) {
  const count = useUnreadMessages()
  if (count === 0) return null
  return (
    <span className={clsx('flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-xs font-bold text-surface', className)}>
      {count > 9 ? '9+' : count}<span className="sr-only"> chưa đọc</span>
    </span>
  )
}

export const SidebarLink = ({ to, label, icon: Icon, unread }: NavItem) => (
  <NavLink
    to={to}
    end={exact.includes(to)}
    className={({ isActive }) =>
      clsx(
        'flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-semibold transition-colors',
        isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-subtle hover:text-ink',
      )
    }
  >
    <Icon size={20} aria-hidden />
    {label}
    {unread && <Unread className="ml-auto" />}
  </NavLink>
)

export const TabLink = ({ to, label, icon: Icon, unread }: NavItem) => (
  <NavLink
    to={to}
    end={exact.includes(to)}
    className={({ isActive }) =>
      clsx('relative flex flex-col items-center justify-center gap-1 text-center text-xs font-semibold', isActive ? 'text-primary' : 'text-muted')
    }
  >
    <Icon size={22} aria-hidden />
    {label}
    {unread && <Unread className="absolute left-1/2 top-1 ml-1" />}
  </NavLink>
)
