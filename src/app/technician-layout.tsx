import { ClipboardList, LogOut, UserRound } from 'lucide-react'
import { Link, Outlet, ScrollRestoration } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { iconButtonClass } from '@/components/ui/button'
import { LocationSharingProvider } from '@/features/technician/location-sharing'
import { signOut } from '@/lib/session'
import { TabLink } from './customer-layout'
import { SkipLink } from './skip-link'
import { ThemeToggle } from './theme-toggle'

const nav = [
  { to: '/tech', label: 'Công việc', icon: ClipboardList },
  { to: '/tech/profile', label: 'Hồ sơ', icon: UserRound },
]

/** Location sharing sits here so it keeps running while the technician moves between pages. */
export function TechnicianLayout() {
  return (
    <LocationSharingProvider>
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-1 px-4">
          <Link to="/tech" className="mr-auto rounded-control"><Logo /></Link>
          <nav aria-label="Điều hướng chính" className="mr-2 hidden h-full gap-6 sm:flex">
            {nav.map((item) => <TabLink key={item.to} {...item} />)}
          </nav>
          <ThemeToggle />
          <button type="button" className={iconButtonClass} aria-label="Đăng xuất" title="Đăng xuất" onClick={() => signOut()}><LogOut size={20} /></button>
        </div>
      </header>
      {/* Only the skip link focuses this. unslop-anything-ignore focus-removed */}
      <main id="main" tabIndex={-1} className="mx-auto max-w-4xl px-4 pb-28 pt-6 outline-none sm:pb-12"><Outlet /></main>
      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden">
        <div className="grid h-16 grid-cols-2">{nav.map((item) => <TabLink key={item.to} {...item} />)}</div>
      </nav>
      <ScrollRestoration />
    </LocationSharingProvider>
  )
}
