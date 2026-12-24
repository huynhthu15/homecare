import type { Booking } from './types'

export interface StatusEvent {
  status: string
  at: string
}

export interface Review {
  id: string
  bookingId: string
  customerName: string
  technicianId: string
  technicianName: string
  serviceId?: string
  service: string
  rating: number
  comment: string
  tags: string[]
  createdAt: string
}

export interface Tracking<TBooking = Booking> {
  booking: TBooking
  job: { id: string; status: string; history: StatusEvent[] } | null
  technician: { id: string; name: string; role: string; phone: string; rating: number } | null
  location: { lat: number; lng: number; accuracy: string; createdAt: string } | null
  report: { beforePhoto: string; afterPhoto: string; note: string } | null
  review: Pick<Review, 'rating' | 'comment' | 'tags' | 'createdAt'> | null
}

export interface TechnicianJob {
  id: string
  bookingId?: string
  service: string
  customer: string
  phone: string
  address: string
  time: string
  scheduledAt?: string | null
  status: string
  fee: number
  cashDue?: number
  priority: string
  note?: string
  deviceName?: string
  /** A free return visit. */
  warranty?: boolean
  /** Paid extras the customer chose. */
  extras?: string[]
  checklist: string[]
  completedAt?: string
  review?: Pick<Review, 'rating' | 'comment'>
}

export interface Message {
  id: string
  from: 'customer' | 'technician'
  text: string
  createdAt: string
  readAt?: string
}

export interface Conversation {
  bookingId: string
  jobId: string
  service: string
  status: string
  scheduledAt?: string | null
  time: string
  with: string
  phone: string
  /** False once the visit was cancelled or declined. */
  open: boolean
  unread: number
  last: Pick<Message, 'from' | 'text' | 'createdAt'> | null
}
