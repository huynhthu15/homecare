import { dateKey } from './schedule'
import type { Booking } from './types'
import type { StatusEvent } from './visit-types'

export type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral'

interface StatusInfo {
  label: string
  tone: Tone
  /** Furthest step reached in `progressSteps`; -1 when the booking has stopped. */
  step: number
}

export const progressSteps = [
  { label: 'Đã đặt lịch', hint: 'HomeCare đã ghi nhận yêu cầu của bạn.' },
  { label: 'Kỹ thuật viên nhận việc', hint: 'Kỹ thuật viên xác nhận sẽ đến đúng hẹn.' },
  { label: 'Đang di chuyển', hint: 'Kỹ thuật viên đang trên đường tới nhà bạn.' },
  { label: 'Đang thực hiện', hint: 'Công việc đang được xử lý tại nhà.' },
  { label: 'Hoàn thành', hint: 'Đã nghiệm thu và gửi báo cáo.' },
] as const

const statuses: Record<string, StatusInfo> = {
  'Chờ xác nhận thanh toán': { label: 'Chờ thanh toán', tone: 'warning', step: 0 },
  'Chờ kỹ thuật viên tiếp nhận': { label: 'Chờ nhận việc', tone: 'warning', step: 0 },
  'Chờ xác nhận': { label: 'Chờ xác nhận', tone: 'warning', step: 0 },
  'Chờ nhận': { label: 'Chờ nhận việc', tone: 'warning', step: 0 },
  'Đã thanh toán': { label: 'Đã thanh toán', tone: 'info', step: 0 },
  'Đã xác nhận': { label: 'Đã xác nhận', tone: 'info', step: 0 },
  'Đã nhận': { label: 'Đã nhận việc', tone: 'info', step: 1 },
  'Đang di chuyển': { label: 'Đang di chuyển', tone: 'info', step: 2 },
  'Đang thực hiện': { label: 'Đang thực hiện', tone: 'info', step: 3 },
  'Hoàn thành': { label: 'Hoàn thành', tone: 'success', step: 4 },
  'Hoàn tất': { label: 'Hoàn thành', tone: 'success', step: 4 },
  'Từ chối': { label: 'Cần đổi kỹ thuật viên', tone: 'danger', step: -1 },
  'Đã hủy': { label: 'Đã hủy', tone: 'danger', step: -1 },
}

export const statusInfo = (status: string): StatusInfo => statuses[status] ?? { label: status, tone: 'neutral', step: 0 }

export const isFinished = (status: string) => {
  const { step } = statusInfo(status)
  return step === 4 || step === -1
}

/** Payment is separate from progress: a finished job may be unpaid, and a paid one still in progress. */
export const isPaid = (booking: Booking) => Boolean(booking.paymentId) || booking.status === 'Đã thanh toán'

const time = (booking: Booking) => Date.parse(booking.scheduledAt ?? '') || Number.POSITIVE_INFINITY

const WAITING_PAYMENT = 'Chờ xác nhận thanh toán'

/** Its day went by without anyone starting the work; one nobody paid for lapses at its hour, since no technician was sent. */
export const isMissed = (booking: Booking, now = new Date()) => {
  if (!booking.scheduledAt || statusInfo(booking.status).step >= 2) return false
  if (booking.status === WAITING_PAYMENT && Date.parse(booking.scheduledAt) <= now.getTime()) return true
  return dateKey(new Date(booking.scheduledAt)) < dateKey(now)
}

/** Paid for or promised to the customer, yet nobody came. */
export const missedVisits = (bookings: Booking[], now = new Date()) =>
  bookings.filter((item) => canChange(item) && item.status !== WAITING_PAYMENT && item.status !== 'Từ chối' && isMissed(item, now))

/** Payment is what still keeps a technician from being sent. */
export const awaitsPayment = (booking: Booking, now = new Date()) => booking.status === WAITING_PAYMENT && needsPayment(booking, now)

/** A declined visit is not over: the customer still picks someone else or cancels. */
export const isOver = (status: string) => isFinished(status) && status !== 'Từ chối'

/** A visit that never happened is moved to another day first; one that is finished can still be paid. */
export const needsPayment = (booking: Booking, now = new Date()) =>
  booking.amount > 0 && !isPaid(booking) && statusInfo(booking.status).step !== -1 && !isMissed(booking, now)

/** Moving and cancelling are possible until the technician sets off. */
export const canChange = (booking: Booking) => {
  const { step } = statusInfo(booking.status)
  return booking.status === 'Từ chối' || (step >= 0 && step < 2)
}

/** Soonest first, with missed appointments after everything still to come. */
export const activeBookings = <T extends Booking>(bookings: T[], now = new Date()) =>
  bookings
    .filter((item) => !isFinished(item.status))
    .sort((a, b) => Number(isMissed(a, now)) - Number(isMissed(b, now)) || time(a) - time(b))

export const upcomingBookings = <T extends Booking>(bookings: T[], now = new Date()) =>
  activeBookings(bookings, now).filter((item) => !isMissed(item, now))

/** Visits that need another technician, or cancelling to get the money back. */
export const declinedBookings = (bookings: Booking[]) =>
  bookings.filter((item) => item.status === 'Từ chối')

/** Finished maintenance that was booked without paying first. */
export const unpaidFinished = (bookings: Booking[]) =>
  bookings.filter((item) => statusInfo(item.status).step === 4 && item.amount > 0 && !isPaid(item))

/** When each step was reached, for steps whose time was recorded. */
export function stepTimes(createdAt: string, history: StatusEvent[] = []): (string | undefined)[] {
  const times: (string | undefined)[] = [createdAt, undefined, undefined, undefined, undefined]
  for (const event of history) {
    const { step } = statusInfo(event.status)
    if (step > 0) times[step] = event.at
    // Moving a visit sends it back to waiting, so later steps have not happened yet.
    if (step >= 0) times.fill(undefined, step + 1)
  }
  return times
}
