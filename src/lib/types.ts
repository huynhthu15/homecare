export type Domain = 'Cleaning' | 'Repair' | 'Appliance' | 'Booking'

export interface Service {
  id: string
  domain: Domain | 'Tracking'
  title: string
  description: string
  price: number
  duration: string
  rating: number
}

export interface Booking {
  id: string
  service: string
  domain: string
  time: string
  scheduledAt?: string | null
  status: string
  technician?: string
  amount: number
  address?: string
  note?: string
  createdAt: string
  paymentId?: string
  paidAt?: string
  /** Amount the customer still has to hand to the technician. */
  cashDue?: number
  serviceId?: string
  reminderId?: string
  deviceId?: string
  deviceName?: string
}

export interface NewBooking {
  service: string
  serviceId: string
  domain: string
  time: string
  scheduledAt: string
  technician: string
  amount: number
  address: string
  note: string
  voucher: string
  addOns: string[]
  source: 'booking' | 'reminder'
  priority?: string
  reminderId?: string
  deviceId?: string
  deviceName?: string
}

export interface Payment {
  id: string
  bookingId?: string
  service: string
  method: string
  gateway?: string
  gatewayRef?: string
  amount: number
  status: string
  createdAt: string
}

export interface Device {
  id: string
  name: string
  type?: string
  room: string
  brand?: string
  status: string
  health: number
  lastService?: string
  nextService?: string
  warranty?: string
}

export interface Reminder {
  id: string
  deviceId: string
  deviceName: string
  title: string
  type: string
  domain: string
  dueDate: string
  note?: string
  status: 'pending' | 'scheduled' | 'done'
  bookingId?: string
}

export interface Alert {
  id: string
  title: string
  desc: string
  level: string
}

export interface Profile {
  id: string
  name: string
  phone?: string
  email: string
  address?: string
}

export interface Priced {
  id: string
  label: string
  price: number
}

export interface TechnicianOption {
  id: string
  name: string
  specialty: string
  domains: string[]
  rating: number
  distance: string
  jobs: number
}

export interface BookingOptions {
  cleaningTimeSlots: string[]
  bookingTimeSlots: string[]
  cleaningPlatformFee: number
  bookingPlatformFee: number
  paymentProtectionRate: number
  addOns: Priced[]
  vouchers: { code: string; discount: number }[]
}

export interface Urgency {
  id: string
  label: string
  fee: number
  eta: string
}

export interface RepairOptions {
  urgencyLevels: Urgency[]
  timeSlots: string[]
  rooms: string[]
  diagnosticFee: number
  warrantyRate: number
  warrantyDurationDays: number
}

export interface Gateway {
  id: string
  name: string
  detail: string
  settlement: string
  fee: number
  referencePrefix: string
  authTitle: string
  authHint: string
  cash?: boolean
}

export interface PaymentMethod {
  id: string
  name: string
  detail: string
  provider: string
  accountLabel: string
  accountValue: string
}

export interface StatusEvent {
  status: string
  at: string
}

export interface Tracking {
  booking: Booking
  job: { id: string; status: string; history: StatusEvent[] } | null
  technician: { name: string; role: string; phone: string; rating: number } | null
  location: { lat: number; lng: number; accuracy: string; createdAt: string } | null
  report: { beforePhoto: string; afterPhoto: string; note: string } | null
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
  checklist: string[]
}

export interface TechnicianProfile {
  id: string
  code: string
  name: string
  role: string
  phone: string
  email: string
  area: string
  experience: string
  completedJobs: number
  certificates: string[]
  rating: number
  reviews: string[]
}
