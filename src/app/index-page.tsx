import { lazy, Suspense } from 'react'
import { Navigate } from 'react-router-dom'
import { PageSkeleton } from '@/components/ui/states'
import { useSession } from '@/lib/session'
import { homeOf } from './areas'

const HomePage = lazy(() => import('@/features/home/home-page'))
const LandingPage = lazy(() => import('@/features/public/landing-page'))

/** "/" is the customer's home, the front page for visitors and a way back for staff. */
export default function IndexPage() {
  const role = useSession()?.role
  if (role && role !== 'customer') return <Navigate to={homeOf(role)} replace />
  return <Suspense fallback={<PageSkeleton />}>{role ? <HomePage /> : <LandingPage />}</Suspense>
}
