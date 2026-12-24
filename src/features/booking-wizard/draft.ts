import { healthTone } from '@/components/ui/health-ring'
import type { Quote } from '@/lib/pricing'
import { dateKey, formatDateKey, isDateKey, isPastSlot, addDays, rushSlot, toScheduledAt } from '@/lib/schedule'
import type { BookingOptions, Device, NewBooking, Reminder, RepairOptions, Service, TechnicianOption } from '@/lib/types'
import { suggestService } from './suggest-service'

export interface Draft {
  /** The link this draft was started from, so reloading that link keeps the customer's input. */
  origin: string
  serviceId: string
  address: string
  /** Set once the customer chose the address, so a later change of the default does not replace it. */
  ownAddress?: boolean
  note: string
  room: string
  urgencyId: string
  addOnIds: string[]
  date: string
  time: string
  technicianId: string
  voucher: string
  reminderId?: string
  deviceId?: string
  deviceName?: string
}

export const draftKey = (userId = '') => `homecare_draft_${userId}`
/** Remembers the visit a draft became, for a customer who goes back to the form. */
export const bookedKey = (key: string) => `${key}_booked`

export const stepLabels = ['Dịch vụ', 'Chi tiết', 'Thời gian', 'Xác nhận'] as const
const MAX_DAYS_AHEAD = 365

export interface Catalogue {
  services: Service[]
  options: BookingOptions
  repair: RepairOptions
  technicians: TechnicianOption[]
}

interface StartInput {
  params: URLSearchParams
  catalogue: Catalogue
  address: string
  devices: Device[]
  reminders: Reminder[]
}

export const originOf = (params: URLSearchParams) =>
  ['service', 'device', 'reminder', 'technician', 'voucher'].map((key) => params.get(key) ?? '').join('|')
export const NO_ORIGIN = originOf(new URLSearchParams())

export function startDraft({ params, catalogue, address, devices, reminders }: StartInput): Draft {
  const reminder = reminders.find((item) => item.id === params.get('reminder') && item.status === 'pending')
  const device = devices.find((item) => item.id === (reminder?.deviceId || params.get('device')))
  const faulty = !reminder && device && healthTone(device.health) === 'danger'
  const about = [reminder?.title, device?.type, device?.name ?? reminder?.deviceName].filter(Boolean).join(' ')
  const suggested = about ? suggestService(catalogue.services, reminder?.domain ?? (faulty ? 'Repair' : 'Appliance'), about) : undefined

  return {
    origin: originOf(params),
    serviceId: catalogue.services.find((item) => item.id === params.get('service'))?.id ?? suggested?.id ?? '',
    address,
    note: reminder ? [reminder.title, reminder.note].filter(Boolean).join('. ') : faulty ? device.status : '',
    room: device?.room && catalogue.repair.rooms.includes(device.room) ? device.room : '',
    urgencyId: catalogue.repair.urgencyLevels[0]?.id ?? '',
    addOnIds: [],
    date: reminder && isDateKey(reminder.dueDate) && reminder.dueDate > dateKey() ? reminder.dueDate : dateKey(),
    time: '',
    technicianId: catalogue.technicians.find((item) => item.id === params.get('technician'))?.id ?? '',
    voucher: params.get('voucher') ?? '',
    reminderId: reminder?.id,
    deviceId: device?.id ?? (reminder?.deviceId || undefined),
    deviceName: device?.name ?? (reminder?.deviceName || undefined),
  }
}

/** A link opened anew must show what it names, even if the draft it once started went elsewhere. */
function stillFits(draft: Draft, params: URLSearchParams) {
  if (params.has('step')) return true
  const current: Record<string, string | undefined> = {
    service: draft.serviceId, technician: draft.technicianId, voucher: draft.voucher, reminder: draft.reminderId, device: draft.deviceId,
  }
  return Object.entries(current).every(([key, value]) => !params.get(key) || params.get(key) === value)
}

export function readDraft(key: string, params: URLSearchParams, now: { address: string; reminders: Reminder[] }): Draft | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Draft | null
    const origin = originOf(params)
    if (!draft || (origin !== NO_ORIGIN && (origin !== draft.origin || !stillFits(draft, params)))) return null
    // The address book and the reminder may have changed since.
    const open = now.reminders.some((item) => item.id === draft.reminderId && item.status === 'pending')
    return { ...draft, address: draft.ownAddress ? draft.address : now.address, reminderId: open ? draft.reminderId : undefined }
  } catch {
    return null
  }
}

/** Repairs may be urgent for a fee; the paid levels come today and choose their own time. */
export const urgencyOf = (draft: Draft, service: Service | undefined, { repair }: Catalogue) =>
  service?.domain === 'Repair' ? repair.urgencyLevels.find((item) => item.id === draft.urgencyId) : undefined

export function slotOf(draft: Draft, service: Service | undefined, catalogue: Catalogue, now = new Date()): { date: string; time: string } | undefined {
  const minutes = urgencyOf(draft, service, catalogue)?.minutes
  if (minutes) return rushSlot(minutes, now)
  return draft.date && draft.time ? { date: draft.date, time: draft.time } : undefined
}

export type DraftErrors = Partial<Record<'service' | 'address' | 'note' | 'room' | 'time' | 'technician', string>>

export const slotsFor = (domain: string | undefined, { options, repair }: Pick<Catalogue, 'options' | 'repair'>) => {
  if (domain === 'Repair') return repair.timeSlots
  return domain === 'Cleaning' ? options.cleaningTimeSlots : options.bookingTimeSlots
}

export function timeError(date: string, time: string, slots: string[]) {
  if (!time || !slots.includes(time) || isPastSlot(date, time)) return 'Hãy chọn một khung giờ còn trống.'
  return date > addDays(dateKey(), MAX_DAYS_AHEAD) ? 'Chỉ đặt được lịch trong vòng một năm tới.' : undefined
}

/** Problems in one step; the wizard only moves on when there are none. */
export function validateStep(step: number, draft: Draft, catalogue: Catalogue, busy: string[] = []): DraftErrors {
  const service = catalogue.services.find((item) => item.id === draft.serviceId)
  const errors: DraftErrors = {}

  if (step === 0 && !service) errors.service = 'Hãy chọn một dịch vụ để tiếp tục.'
  if (step === 1) {
    if (!draft.address.trim()) errors.address = 'Hãy nhập địa chỉ để kỹ thuật viên đến đúng nơi.'
    if (service?.domain === 'Repair') {
      if (!draft.note.trim()) errors.note = 'Hãy mô tả sự cố để kỹ thuật viên chuẩn bị dụng cụ.'
      if (!draft.room) errors.room = 'Hãy chọn khu vực cần sửa.'
    }
  }
  if (step === 2) {
    const technician = catalogue.technicians.find((item) => item.id === draft.technicianId)
    if (urgencyOf(draft, service, catalogue)?.minutes) {
      if (!slotOf(draft, service, catalogue)) errors.time = 'Lúc này không kịp đến trong giờ làm việc. Hãy chọn ngày giờ khác.'
    } else {
      const problem = timeError(draft.date, draft.time, slotsFor(service?.domain, catalogue))
      if (problem) errors.time = problem
    }
    if (!technician || !service || !technician.domains.includes(service.domain)) {
      errors.technician = 'Hãy chọn kỹ thuật viên.'
    } else if (busy.includes(technician.name)) {
      errors.technician = `${technician.name} không nhận được lịch lúc này. Hãy chọn người khác hoặc đổi giờ.`
    }
  }
  return errors
}

export function firstInvalidStep(draft: Draft, catalogue: Catalogue) {
  const index = [0, 1, 2].findIndex((step) => Object.keys(validateStep(step, draft, catalogue)).length > 0)
  return index === -1 ? 3 : index
}

export const slotText = (date: string, time: string) => `${formatDateKey(date)}, ${time}`

export function toBooking(draft: Draft, catalogue: Catalogue, quote: Quote): NewBooking {
  const service = catalogue.services.find((item) => item.id === draft.serviceId)!
  const technician = catalogue.technicians.find((item) => item.id === draft.technicianId)!
  const repair = service.domain === 'Repair'
  const { date, time } = slotOf(draft, service, catalogue) ?? draft

  return {
    service: service.title,
    serviceId: service.id,
    domain: service.domain,
    time: slotText(date, time),
    scheduledAt: toScheduledAt(date, time),
    technician: technician.name,
    amount: quote.total,
    address: draft.address.trim(),
    note: [repair && draft.room, draft.note.trim()].filter(Boolean).join(' - '),
    voucher: quote.voucherError ? '' : draft.voucher.trim().toUpperCase(),
    addOns: repair ? [] : draft.addOnIds,
    priority: urgencyOf(draft, service, catalogue)?.label,
    source: draft.reminderId ? 'reminder' : 'booking',
    reminderId: draft.reminderId,
    deviceId: draft.deviceId,
    deviceName: draft.deviceName,
  }
}
