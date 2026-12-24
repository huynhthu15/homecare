import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSession, wasLeftBySigningOut, type Session } from '@/lib/session'
import { areaOf, homeOf } from './areas'
import { CustomerLayout } from './customer-layout'
import { PublicLayout } from './public-layout'

export function RequireRole({ role, children }: { role: Session['role']; children: ReactNode }) {
  const session = useSession()
  const location = useLocation()

  if (!session) {
    const path = location.pathname + location.search
    return <Navigate to="/login" replace state={{ from: wasLeftBySigningOut(path) ? undefined : path }} />
  }
  if (session.role !== role) return <Navigate to={homeOf(session.role)} replace />
  return children
}

/** Pages open to everyone; customers keep their own navigation around them. */
export function OpenPages() {
  const Layout = useSession()?.role === 'customer' ? CustomerLayout : PublicLayout
  return <Layout><Outlet /></Layout>
}

/** Also performs the redirect after signing in, back to the page the visitor first asked for. */
export function GuestOnly() {
  const session = useSession()
  const from = (useLocation().state as { from?: string } | null)?.from

  if (!session) return <Outlet />
  const allowed = from && areaOf(from) === session.role
  return <Navigate to={allowed ? from : homeOf(session.role)} replace />
}
