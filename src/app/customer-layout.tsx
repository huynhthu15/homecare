import clsx from 'clsx'
import { CalendarPlus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { Avatar } from '@/components/ui/avatar'
import { buttonClass, iconButtonClass } from '@/components/ui/button'
import { useSession } from '@/lib/session'
import { CommandMenu } from './command-menu'
import { bookingsItem, customerNav, devicesItem, homeItem, profileItem, type NavItem } from './navigation'
import { NotificationCenter } from './notification-center'
import { SkipLink } from './skip-link'
import { ThemeToggle } from './theme-toggle'

export function CustomerLayout() {
  const [searchOpen, setSearchOpen] = useState(false)
  const session = useSession()

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface p-4 lg:flex">
        <Link to="/" className="rounded-control p-2"><Logo /></Link>
        <Link to="/book" className={buttonClass('cta', 'mt-6')}>
          <CalendarPlus size={18} aria-hidden />
          Đặt lịch mới
        </Link>
        <nav aria-label="Điều hướng chính" className="mt-6 space-y-1">
          {customerNav.map((item) => <SidebarLink key={item.to} {...item} />)}
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:px-6">
            <Link to="/" className="mr-auto rounded-control lg:hidden"><Logo /></Link>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="mr-auto hidden h-11 w-80 items-center gap-2 rounded-control border border-control/60 bg-canvas px-3 text-sm text-muted transition-colors hover:border-primary lg:flex"
            >
              <Search size={18} aria-hidden />
              Tìm dịch vụ, lịch hẹn, thiết bị
              <kbd className="ml-auto rounded border border-line bg-surface px-1.5 py-0.5 text-xs">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setSearchOpen(true)} className={clsx(iconButtonClass, 'lg:hidden')} aria-label="Tìm kiếm">
              <Search size={20} />
            </button>
            <ThemeToggle />
            <NotificationCenter />
            <Link to="/profile" aria-label="Tài khoản" className="ml-1 hidden rounded-full sm:block">
              <Avatar name={session?.name ?? ''} />
            </Link>
          </div>
        </header>

        {/* Only the skip link focuses this. unslop-anything-ignore focus-removed */}
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-28 pt-6 outline-none sm:px-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
          <TabLink {...homeItem} />
          <TabLink {...bookingsItem} />
          <Link to="/book" className="flex flex-col items-center justify-center gap-0.5 text-xs font-semibold">
            <span className="flex h-8 w-12 items-center justify-center rounded-full bg-cta text-cta-ink"><CalendarPlus size={20} aria-hidden /></span>
            Đặt lịch
          </Link>
          <TabLink {...devicesItem} />
          <TabLink {...profileItem} />
        </div>
      </nav>

      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
      <ScrollRestoration />
    </div>
  )
}

const SidebarLink = ({ to, label, icon: Icon }: NavItem) => (
  <NavLink
    to={to}
    end={to === '/'}
    className={({ isActive }) =>
      clsx(
        'flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-semibold transition-colors',
        isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-subtle hover:text-ink',
      )
    }
  >
    <Icon size={20} aria-hidden />
    {label}
  </NavLink>
)

export const TabLink = ({ to, label, icon: Icon }: NavItem) => (
  <NavLink
    to={to}
    end={to === '/' || to === '/tech'}
    className={({ isActive }) =>
      clsx('flex flex-col items-center justify-center gap-1 text-xs font-semibold', isActive ? 'text-primary' : 'text-muted')
    }
  >
    <Icon size={22} aria-hidden />
    {label}
  </NavLink>
)
