import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { isFinished } from './booking-status'
import type {
  Address, Alert, Booking, BookingOptions, Device, Gateway, NewBooking, Payment, PaymentMethod, Profile, Reminder,
  RepairOptions, Service, TechnicianOption, VisitSlot,
} from './types'
import { useSingleMutation } from './use-single-mutation'
import type { Review, Tracking } from './visit-types'

const TRACKING_INTERVAL_MS = 10_000
const BOOKINGS_INTERVAL_MS = 30_000
const CATALOGUE = 10 * 60_000

const useGet = <T,>(path: string, staleTime?: number) =>
  useQuery({ queryKey: [path], queryFn: () => api<T>(path), staleTime })

/** Refreshed while open, so notifications show what the technician just did. */
export const useBookings = () =>
  useQuery({ queryKey: ['/bookings'], queryFn: () => api<Booking[]>('/bookings'), refetchInterval: BOOKINGS_INTERVAL_MS })

export const usePayments = () => useGet<Payment[]>('/payments')
export const useDevices = () => useGet<Device[]>('/devices')
export const useReminders = () => useGet<Reminder[]>('/reminders')
export const useAlerts = () => useGet<Alert[]>('/alerts')
export const useProfile = () => useGet<Profile>('/profile')
export const useAddresses = () => useGet<Address[]>('/addresses')
export const usePaymentMethods = () => useGet<PaymentMethod[]>('/payment-methods')
export const useServices = () => useGet<Service[]>('/services', CATALOGUE)
export const useBookingOptions = () => useGet<BookingOptions>('/booking-options', CATALOGUE)
export const useRepairOptions = () => useGet<RepairOptions>('/repair-options', CATALOGUE)
export const useTechnicians = () => useGet<TechnicianOption[]>('/technicians', CATALOGUE)
export const useGateways = () => useGet<Gateway[]>('/payment-gateways', CATALOGUE)

/** Newest first; every filter is optional. */
export function useReviews(filter: { technicianId?: string; serviceId?: string; limit?: number }) {
  const query = new URLSearchParams(Object.entries(filter).map(([key, value]) => [key, String(value)])).toString()
  return useQuery({ queryKey: ['/reviews', query], queryFn: () => api<Review[]>(`/reviews?${query}`) })
}

/** Names of technicians who cannot come at that time. `except` is the visit being moved. */
export const useAvailability = (scheduledAt: string | null, serviceId?: string, except?: string) =>
  useQuery({
    queryKey: ['/technician-availability', scheduledAt, serviceId, except],
    queryFn: () => {
      const query = new URLSearchParams({ scheduledAt: scheduledAt!, ...(serviceId && { serviceId }), ...(except && { except }) })
      return api<{ bookedTechnicians: string[] }>(`/technician-availability?${query}`)
    },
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

/**
 * Sends a change, then refreshes what it affects without waiting for it: the refreshed data may remove the
 * very screen that sent the change, and its own `onSuccess` has to run before that.
 */
export function useSend<TBody, TResult>(send: (body: TBody) => Promise<TResult>, affects: string[]) {
  const client = useQueryClient()
  return useSingleMutation({
    mutationFn: send,
    onSuccess: () => affects.forEach((key) => void client.invalidateQueries({ queryKey: [key] })),
  })
}

const VISIT = ['/bookings', '/payments', '/reminders', '/devices', '/conversations', '/technician-availability']
const bookingPath = (id: string) => `/bookings/${encodeURIComponent(id)}`

export const useCreateBooking = () =>
  useSend((body: NewBooking) => api<Booking>('/bookings', { method: 'POST', body }), VISIT)

export const useCreatePayment = () =>
  useSend((body: { bookingId: string; gateway: string; gatewayRef: string; amount: number }) =>
    api<Payment>('/payments', { method: 'POST', body }), VISIT)

export const useCancelBooking = (id: string) =>
  useSend((reason: string) => api<Booking>(`${bookingPath(id)}/cancel`, { method: 'POST', body: { reason } }), VISIT)

export const useMoveBooking = (id: string) =>
  useSend((body: VisitSlot) => api<Booking>(`${bookingPath(id)}/schedule`, { method: 'PUT', body }), VISIT)

export const useRequestWarranty = (id: string) =>
  useSend((body: VisitSlot & { note: string }) => api<Booking>(`${bookingPath(id)}/warranty`, { method: 'POST', body }), VISIT)

export const useSendReview = (id: string) =>
  useSend((body: { rating: number; comment: string; tags: string[] }) =>
    api<Review>(`${bookingPath(id)}/review`, { method: 'POST', body }), ['/bookings', '/reviews', '/technicians', '/services'])
