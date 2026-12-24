import { LogOut } from 'lucide-react'
import { Link, Outlet, ScrollRestoration } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { iconButtonClass } from '@/components/ui/button'
import { signOut } from '@/lib/session'
import { SidebarLink } from './nav-links'
import { adminNav } from './navigation'
import { RouteFeedback } from './route-feedback'
import { SkipLink } from './skip-link'
import { ThemeToggle } from './theme-toggle'

/** Made for a desk; on narrow screens the sections move into a row that scrolls sideways. */
export function AdminLayout() {
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-surface p-4 lg:flex">
        <Link to="/admin" className="rounded-control p-2"><Logo /></Link>
        <p className="mt-1 px-2 text-sm text-muted">Quản trị</p>
        <nav aria-label="Điều hướng chính" className="mt-5 space-y-1">
          {adminNav.map((item) => <SidebarLink key={item.to} {...item} />)}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-surface">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:px-6">
            <Link to="/admin" className="mr-auto rounded-control lg:invisible"><Logo /></Link>
            <ThemeToggle />
            <button type="button" className={iconButtonClass} aria-label="Đăng xuất" title="Đăng xuất" onClick={() => signOut()}><LogOut size={20} /></button>
          </div>
          <nav aria-label="Các mục quản trị" className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden [&>a]:shrink-0">
            {adminNav.map((item) => <SidebarLink key={item.to} {...item} />)}
          </nav>
        </header>
        {/* Focused by the skip link and after a page change. unslop-anything-ignore focus-removed */}
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-12 pt-6 outline-none sm:px-6"><Outlet /></main>
      </div>
      <ScrollRestoration />
      <RouteFeedback />
    </div>
  )
}
