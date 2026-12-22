import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { isFinished } from './booking-status'
import type {
  Alert, Booking, BookingOptions, Device, Gateway, NewBooking, Payment, PaymentMethod, Profile, Reminder,
  RepairOptions, Service, TechnicianOption, Tracking,
} from './types'
import { useSingleMutation } from './use-single-mutation'

const TRACKING_INTERVAL_MS = 10_000

const useGet = <T,>(path: string, staleTime?: number) =>
  useQuery({ queryKey: [path], queryFn: () => api<T>(path), staleTime })

const CATALOGUE = 10 * 60_000
const BOOKINGS_INTERVAL_MS = 30_000

/** Refreshed while open, so notifications show what the technician just did. */
export const useBookings = () =>
  useQuery({ queryKey: ['/bookings'], queryFn: () => api<Booking[]>('/bookings'), refetchInterval: BOOKINGS_INTERVAL_MS })

export const usePayments = () => useGet<Payment[]>('/payments')
export const useDevices = () => useGet<Device[]>('/devices')
export const useReminders = () => useGet<Reminder[]>('/reminders')
export const useProfile = () => useGet<Profile>('/profile')
export const usePaymentMethods = () => useGet<PaymentMethod[]>('/payment-methods')
export const useServices = () => useGet<Service[]>('/services', CATALOGUE)
export const useBookingOptions = () => useGet<BookingOptions>('/booking-options', CATALOGUE)
export const useRepairOptions = () => useGet<RepairOptions>('/repair-options', CATALOGUE)
export const useTechnicians = () => useGet<TechnicianOption[]>('/technicians', CATALOGUE)
export const useGateways = () => useGet<Gateway[]>('/payment-gateways', CATALOGUE)

export const useAlerts = () =>
  useQuery({
    queryKey: ['/dashboard'],
    queryFn: () => api<{ alerts: Alert[] }>('/dashboard'),
    select: (data) => data.alerts,
  })

export const useAvailability = (scheduledAt: string | null) =>
  useQuery({
    queryKey: ['/technician-availability', scheduledAt],
    queryFn: () =>
      api<{ bookedTechnicians: string[] }>(`/technician-availability?scheduledAt=${encodeURIComponent(scheduledAt!)}`),
    enabled: Boolean(scheduledAt),
    select: (data) => data.bookedTechnicians,
    staleTime: 0,
  })

export const useTracking = (id: string) =>
  useQuery({
    queryKey: ['/bookings', id, 'tracking'],
    queryFn: () => api<Tracking>(`/bookings/${encodeURIComponent(id)}/tracking`),
    refetchInterval: ({ state }) =>
      state.data && isFinished(state.data.booking.status) ? false : TRACKING_INTERVAL_MS,
  })

function useSend<TBody, TResult>(send: (body: TBody) => Promise<TResult>, affects: string[]) {
  const client = useQueryClient()
  return useSingleMutation({
    mutationFn: send,
    onSuccess: () => Promise.all(affects.map((key) => client.invalidateQueries({ queryKey: [key] }))),
  })
}

export const useCreateBooking = () =>
  useSend((body: NewBooking) => api<Booking>('/bookings', { method: 'POST', body }), [
    '/bookings', '/reminders', '/technician-availability',
  ])

export const useCreatePayment = () =>
  useSend((body: Record<string, unknown>) => api<Payment>('/payments', { method: 'POST', body }), [
    '/bookings', '/payments',
  ])

export const useSaveDevice = () =>
  useSend(
    ({ id, ...body }: Partial<Device>) =>
      api<Device>(id ? `/devices/${encodeURIComponent(id)}` : '/devices', { method: id ? 'PUT' : 'POST', body }),
    ['/devices'],
  )

export const useCreateReminder = () =>
  useSend((body: Partial<Reminder>) => api<Reminder>('/reminders', { method: 'POST', body }), ['/reminders'])

export const useCompleteReminder = () =>
  useSend(
    (id: string) => api<Reminder>(`/reminders/${encodeURIComponent(id)}`, { method: 'PUT', body: { status: 'done' } }),
    ['/reminders'],
  )

export const useSaveProfile = () =>
  useSend((body: Partial<Profile>) => api<Profile>('/profile', { method: 'PUT', body }), ['/profile'])

export const useSavePaymentMethod = () =>
  useSend(
    ({ id, ...body }: Partial<PaymentMethod> & { id: string }) =>
      api<PaymentMethod>(`/payment-methods/${encodeURIComponent(id)}`, { method: 'PUT', body }),
    ['/payment-methods'],
  )
