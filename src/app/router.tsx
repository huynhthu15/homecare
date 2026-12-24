import type { ComponentType, ReactNode } from 'react'
import { createBrowserRouter, Outlet, type RouteObject } from 'react-router-dom'
import { PageSkeleton } from '@/components/ui/states'
import { AdminLayout } from './admin-layout'
import { NotFoundPage, RouteErrorPage } from './error-pages'
import { GuestOnly, OpenPages, RequireRole } from './guards'
import IndexPage from './index-page'
import { TechnicianLayout } from './technician-layout'

type Load = () => Promise<{ default: ComponentType }>

/** Each page is its own file, downloaded when it is first opened. */
const page = (path: string, load: Load): RouteObject => ({ path, lazy: async () => ({ Component: (await load()).default }) })

/** An error in one page keeps the navigation around it working. */
const area = (element: ReactNode, children: RouteObject[], path?: string): RouteObject => ({
  path, element, children: [{ errorElement: <RouteErrorPage />, children }],
})

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageSkeleton />,
    children: [
      area(<GuestOnly />, [
        page('/login', () => import('@/features/auth/login-page')),
        page('/register', () => import('@/features/auth/register-page')),
      ]),
      area(<OpenPages />, [
        { path: '/', element: <IndexPage /> },
        page('/services', () => import('@/features/public/services-page')),
        page('/services/:id', () => import('@/features/public/service-page')),
        page('/technicians', () => import('@/features/public/technicians-page')),
        page('/technicians/:id', () => import('@/features/public/technician-page')),
        page('/help', () => import('@/features/public/help-page')),
        // Inside the same layout, so moving between open and personal pages keeps the navigation in place.
        area(<RequireRole role="customer"><Outlet /></RequireRole>, [
          page('/book', () => import('@/features/booking-wizard/booking-wizard-page')),
          page('/bookings', () => import('@/features/bookings/bookings-page')),
          page('/bookings/:id', () => import('@/features/bookings/booking-detail-page')),
          page('/bookings/:id/move', () => import('@/features/bookings/move-booking-page')),
          page('/bookings/:id/warranty', () => import('@/features/bookings/warranty-page')),
          page('/calendar', () => import('@/features/bookings/calendar-page')),
          page('/messages', () => import('@/features/messages/messages-page')),
          page('/messages/:id', () => import('@/features/messages/thread-page')),
          page('/notifications', () => import('@/features/notifications/notifications-page')),
          page('/devices', () => import('@/features/devices/devices-page')),
          page('/maintenance', () => import('@/features/devices/maintenance-page')),
          page('/payments', () => import('@/features/payments/payments-page')),
          page('/payments/:bookingId', () => import('@/features/payments/checkout-page')),
          page('/spending', () => import('@/features/payments/spending-page')),
          page('/offers', () => import('@/features/payments/offers-page')),
          page('/profile', () => import('@/features/profile/profile-page')),
          page('/addresses', () => import('@/features/profile/addresses-page')),
          page('/menu', () => import('@/features/profile/menu-page')),
        ]),
      ]),
      area(<RequireRole role="technician"><TechnicianLayout /></RequireRole>, [
        { index: true, lazy: async () => ({ Component: (await import('@/features/technician/jobs-page')).default }) },
        page('jobs/:id', () => import('@/features/technician/job-page')),
        page('schedule', () => import('@/features/technician/schedule-page')),
        page('messages', () => import('@/features/messages/messages-page')),
        page('messages/:id', () => import('@/features/messages/thread-page')),
        page('income', () => import('@/features/technician/income-page')),
        page('profile', () => import('@/features/technician/technician-profile-page')),
      ], '/tech'),
      area(<RequireRole role="admin"><AdminLayout /></RequireRole>, [
        { index: true, lazy: async () => ({ Component: (await import('@/features/admin/overview-page')).default }) },
        page('bookings', () => import('@/features/admin/bookings-page')),
        page('bookings/:id', () => import('@/features/admin/booking-page')),
        page('technicians', () => import('@/features/admin/technicians-page')),
        page('customers', () => import('@/features/admin/customers-page')),
        page('services', () => import('@/features/admin/services-page')),
        page('vouchers', () => import('@/features/admin/vouchers-page')),
      ], '/admin'),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
