import type { ReactNode } from 'react'
import { Link, NavLink, ScrollRestoration } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { buttonClass } from '@/components/ui/button'
import { useSession } from '@/lib/session'
import { homeOf } from './areas'
import { publicNav } from './navigation'
import { RouteFeedback } from './route-feedback'
import { SkipLink } from './skip-link'
import { ThemeToggle } from './theme-toggle'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center rounded-control px-3 text-sm font-semibold transition-colors ${isActive ? 'text-primary' : 'text-muted hover:text-ink'}`

/** The site as seen without a customer account. */
export function PublicLayout({ children }: { children: ReactNode }) {
  const session = useSession()
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:px-6">
          <Link to="/" className="mr-auto rounded-control sm:mr-6"><Logo /></Link>
          <nav aria-label="Điều hướng chính" className="mr-auto hidden md:flex">
            {publicNav.map(({ to, label }) => <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>)}
          </nav>
          <ThemeToggle />
          {session
            ? <Link to={homeOf(session.role)} className={buttonClass('primary')}>Về trang làm việc</Link>
            : <Link to="/login" className={buttonClass('primary')}>Đăng nhập</Link>}
        </div>
        <nav aria-label="Điều hướng nhanh" className="flex justify-center border-t border-line md:hidden">
          {publicNav.map(({ to, label }) => <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>)}
        </nav>
      </header>
      {/* Focused by the skip link and after a page change. unslop-anything-ignore focus-removed */}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 outline-none sm:px-6">{children}</main>
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>HomeCare, dịch vụ chăm sóc nhà cửa tại TP.HCM. Dữ liệu trên trang là dữ liệu mẫu.</p>
          <nav aria-label="Cuối trang" className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
            <Link to="/help" className="hover:text-ink">Trợ giúp</Link>
            <Link to="/help?topic=policy" className="hover:text-ink">Chính sách hủy và hoàn tiền</Link>
          </nav>
        </div>
      </footer>
      <ScrollRestoration />
      <RouteFeedback />
    </div>
  )
}
