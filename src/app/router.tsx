import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { PageSkeleton } from '@/components/ui/states'
import { CustomerLayout } from './customer-layout'
import { NotFoundPage, RouteErrorPage } from './error-pages'
import { GuestOnly, RequireRole } from './guards'
import { TechnicianLayout } from './technician-layout'

const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageSkeleton />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', lazy: page(() => import('@/features/auth/login-page')) },
          { path: '/register', lazy: page(() => import('@/features/auth/register-page')) },
        ],
      },
      {
        element: <RequireRole role="customer"><CustomerLayout /></RequireRole>,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              { path: '/', lazy: page(() => import('@/features/home/home-page')) },
              { path: '/book', lazy: page(() => import('@/features/booking-wizard/booking-wizard-page')) },
              { path: '/bookings', lazy: page(() => import('@/features/bookings/bookings-page')) },
              { path: '/bookings/:id', lazy: page(() => import('@/features/bookings/booking-detail-page')) },
              { path: '/devices', lazy: page(() => import('@/features/devices/devices-page')) },
              { path: '/payments', lazy: page(() => import('@/features/payments/payments-page')) },
              { path: '/payments/:bookingId', lazy: page(() => import('@/features/payments/checkout-page')) },
              { path: '/profile', lazy: page(() => import('@/features/profile/profile-page')) },
            ],
          },
        ],
      },
      {
        path: '/tech',
        element: <RequireRole role="technician"><TechnicianLayout /></RequireRole>,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              { index: true, lazy: page(() => import('@/features/technician/jobs-page')) },
              { path: 'jobs/:id', lazy: page(() => import('@/features/technician/job-page')) },
              { path: 'profile', lazy: page(() => import('@/features/technician/technician-profile-page')) },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
