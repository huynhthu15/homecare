import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useSend } from '@/lib/queries'
import type { Booking, Payment, Service, TechnicianProfile, VisitSlot, Voucher } from '@/lib/types'
import type { Tracking } from '@/lib/visit-types'

export interface AdminBooking extends Booking {
  customer: string
  phone: string
  payment: { id: string; method: string; amount: number; status: string } | null
}

export interface AdminTechnician extends TechnicianProfile {
  openJobs: number
  todayJobs: number
}

export interface AdminCustomer {
  id: string
  name: string
  email: string
  phone: string
  address: string
  createdAt: string
  bookings: number
  finished: number
  spent: number
  lastBookingAt: string | null
}

export interface AdminVoucher extends Voucher {
  used: number
}

const REFRESH_MS = 20_000
const useAdmin = <T,>(path: string) =>
  useQuery({ queryKey: ['/admin', path], queryFn: () => api<T>(`/admin/${path}`), refetchInterval: REFRESH_MS })

export const useAdminBookings = () => useAdmin<AdminBooking[]>('bookings')
export const useAdminBooking = (id: string) => useAdmin<Tracking<AdminBooking>>(`bookings/${encodeURIComponent(id)}`)
export const useAdminPayments = () => useAdmin<Payment[]>('payments')
export const useAdminTechnicians = () => useAdmin<AdminTechnician[]>('technicians')
export const useAdminCustomers = () => useAdmin<AdminCustomer[]>('customers')
export const useAdminServices = () => useAdmin<Service[]>('services')
export const useAdminVouchers = () => useAdmin<AdminVoucher[]>('vouchers')

const at = (path: string, id: string) => `/admin/${path}/${encodeURIComponent(id)}`

export const useMoveAny = (id: string) =>
  useSend((body: VisitSlot) => api<AdminBooking>(`${at('bookings', id)}/schedule`, { method: 'PUT', body }), ['/admin', '/technician-availability'])
export const useCancelAny = (id: string) =>
  useSend((reason: string) => api<AdminBooking>(`${at('bookings', id)}/cancel`, { method: 'POST', body: { reason } }), ['/admin'])
export const useSetTechnicianActive = () =>
  useSend(({ id, active }: { id: string; active: boolean }) => api(at('technicians', id), { method: 'PUT', body: { active } }), ['/admin', '/technicians'])

export type ServiceInput = Partial<Pick<Service, 'id' | 'title' | 'description' | 'price' | 'active' | 'domain'>> & { minutes?: number }
export const useSaveService = () =>
  useSend(({ id, ...body }: ServiceInput) => api<Service>(id ? at('services', id) : '/admin/services', { method: id ? 'PUT' : 'POST', body }), ['/admin', '/services'])

export const useSaveVoucher = () =>
  useSend(({ isNew, ...voucher }: Partial<Voucher> & { code: string; isNew?: boolean }) =>
    api<AdminVoucher>(isNew ? '/admin/vouchers' : at('vouchers', voucher.code), { method: isNew ? 'POST' : 'PUT', body: voucher }), ['/admin', '/booking-options'])
