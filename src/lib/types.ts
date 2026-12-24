export type Domain = 'Cleaning' | 'Repair' | 'Appliance'

export interface Service {
  id: string
  domain: Domain
  title: string
  description: string
  price: number
  duration: string
  rating: number
  ratingCount?: number
  includes?: string[]
  active?: boolean
}

export interface Booking {
  id: string
  service: string
  serviceId?: string
  domain: string
  time: string
  scheduledAt?: string | null
  status: string
  technician?: string
  technicianId?: string
  amount: number
  address?: string
  note?: string
  priority?: string
  addOns?: string[]
  voucher?: string
  source?: 'booking' | 'reminder' | 'warranty'
  /** The visit a warranty visit belongs to. */
  parentId?: string
  createdAt: string
  paymentId?: string
  paidAt?: string
  /** Amount the customer still has to hand to the technician. */
  cashDue?: number
  completedAt?: string
  warrantyUntil?: string
  reviewId?: string
  cancelReason?: string
  cancelledBy?: 'customer' | 'admin'
  cancelledAt?: string
  refundedAmount?: number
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

/** A time and a technician, as sent when a visit is moved. */
export interface VisitSlot {
  scheduledAt: string
  time: string
  technician: string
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
  /** When promised cash was handed over. */
  collectedAt?: string
  refundedAt?: string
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
  /** Months until the work is due again; 0 or missing for one-off work. */
  repeatMonths?: number
  note?: string
  status: 'pending' | 'scheduled' | 'done'
  completedAt?: string
  bookingId?: string
}

export interface Alert {
  id: string
  title: string
  desc: string
  level: string
  deviceId?: string
}

export interface Profile {
  id: string
  name: string
  phone?: string
  email: string
  address?: string
}

export interface Address {
  id: string
  label: string
  address: string
  isDefault: boolean
}

/** What anyone may see of a technician. */
export interface TechnicianOption {
  id: string
  name: string
  role: string
  specialty: string
  domains: string[]
  area: string
  experience: string
  certificates: string[]
  rating: number
  ratingCount: number
  distance: string
  jobs: number
}

export interface TechnicianProfile extends TechnicianOption {
  code: string
  phone: string
  email: string
  daysOff: string[]
  active: boolean
}

export interface Voucher {
  code: string
  title: string
  description: string
  discount: number
  minAmount: number
  domain: Domain | ''
  expiresAt: string
  active?: boolean
}

export interface BookingOptions {
  cleaningTimeSlots: string[]
  bookingTimeSlots: string[]
  cleaningPlatformFee: number
  bookingPlatformFee: number
  paymentProtectionRate: number
  addOns: { id: string; label: string; price: number }[]
  vouchers: Voucher[]
}

export interface Urgency {
  id: string
  label: string
  fee: number
  eta: string
  /** Set for paid levels: the technician comes this many minutes from now. */
  minutes?: number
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
  fee: number
  referencePrefix: string
  cash?: boolean
}

/** The account a customer keeps for one payment gateway; both share the gateway's id. */
export interface PaymentMethod {
  id: string
  accountValue: string
  updatedAt: string
}
