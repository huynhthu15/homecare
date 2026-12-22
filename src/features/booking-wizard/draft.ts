import { matchesText } from '@/lib/format'
import { dateKey, formatDateKey, isDateKey, isPastSlot, toScheduledAt } from '@/lib/schedule'
import type { BookingOptions, Device, NewBooking, Reminder, RepairOptions, Service, TechnicianOption } from '@/lib/types'

export interface Draft {
  /** The link this draft was started from, so reloading that link keeps the customer's input. */
  origin: string
  serviceId: string
  address: string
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

export const stepLabels = ['Dịch vụ', 'Chi tiết', 'Thời gian', 'Xác nhận'] as const

export interface Catalogue {
  services: Service[]
  options: BookingOptions
  repair: RepairOptions
  technicians: TechnicianOption[]
}

/** Picks the service sharing the most words with the reminder or device it is for. */
export function suggestService(services: Service[], domain: string, text: string) {
  const score = (service: Service) =>
    service.title.split(/\s+/).filter((word) => matchesText(text, word)).length + (service.domain === domain ? 1.5 : 0)
  return [...services].sort((a, b) => score(b) - score(a))[0]
}

interface StartInput {
  params: URLSearchParams
  catalogue: Catalogue
  address: string
  devices: Device[]
  reminders: Reminder[]
}

export const originOf = (params: URLSearchParams) =>
  ['service', 'device', 'reminder'].map((key) => params.get(key) ?? '').join('|')

const NO_ORIGIN = '||'

export function startDraft({ params, catalogue, address, devices, reminders }: StartInput): Draft {
  const reminder = reminders.find((item) => item.id === params.get('reminder'))
  const device = devices.find((item) => item.id === (reminder?.deviceId || params.get('device')))
  const deviceName = device?.name ?? reminder?.deviceName
  const suggested = deviceName
    ? suggestService(catalogue.services, reminder?.domain ?? 'Appliance', `${reminder?.title ?? 'Bảo trì'} ${deviceName}`)
    : undefined

  return {
    origin: originOf(params),
    serviceId: catalogue.services.find((item) => item.id === params.get('service'))?.id ?? suggested?.id ?? '',
    address,
    note: reminder ? [reminder.title, reminder.note].filter(Boolean).join('. ') : '',
    room: device?.room && catalogue.repair.rooms.includes(device.room) ? device.room : '',
    urgencyId: catalogue.repair.urgencyLevels[0]?.id ?? '',
    addOnIds: [],
    date: reminder && isDateKey(reminder.dueDate) && reminder.dueDate > dateKey() ? reminder.dueDate : dateKey(),
    time: '',
    technicianId: '',
    voucher: '',
    reminderId: reminder?.id,
    deviceId: device?.id ?? reminder?.deviceId,
    deviceName,
  }
}

export function readDraft(key: string, params: URLSearchParams): Draft | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Draft | null
    const origin = originOf(params)
    return draft && (origin === NO_ORIGIN || origin === draft.origin) ? draft : null
  } catch {
    return null
  }
}

export const slotsFor = (service: Service | undefined, { options, repair }: Catalogue) => {
  if (service?.domain === 'Repair') return repair.timeSlots
  return service?.domain === 'Cleaning' ? options.cleaningTimeSlots : options.bookingTimeSlots
}

export const slotOf = (draft: Draft) => (draft.date && draft.time ? toScheduledAt(draft.date, draft.time) : null)

export type DraftErrors = Partial<Record<'service' | 'address' | 'note' | 'room' | 'time' | 'technician', string>>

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
    if (!draft.time || !slotsFor(service, catalogue).includes(draft.time) || isPastSlot(draft.date, draft.time)) {
      errors.time = 'Hãy chọn một khung giờ còn trống.'
    }
    if (!technician || !service || !technician.domains.includes(service.domain)) {
      errors.technician = 'Hãy chọn kỹ thuật viên.'
    } else if (busy.includes(technician.name)) {
      errors.technician = `${technician.name} đã có lịch lúc này. Hãy chọn người khác hoặc đổi giờ.`
    }
  }
  return errors
}

export function firstInvalidStep(draft: Draft, catalogue: Catalogue) {
  const index = [0, 1, 2].findIndex((step) => Object.keys(validateStep(step, draft, catalogue)).length > 0)
  return index === -1 ? 3 : index
}

export function toBooking(draft: Draft, catalogue: Catalogue, total: number): NewBooking {
  const service = catalogue.services.find((item) => item.id === draft.serviceId)!
  const technician = catalogue.technicians.find((item) => item.id === draft.technicianId)!
  const repair = service.domain === 'Repair'
  const urgency = catalogue.repair.urgencyLevels.find((item) => item.id === draft.urgencyId)

  return {
    service: service.title,
    serviceId: service.id,
    domain: service.domain,
    time: `${formatDateKey(draft.date)}, ${draft.time}`,
    scheduledAt: toScheduledAt(draft.date, draft.time),
    technician: technician.name,
    amount: total,
    address: draft.address.trim(),
    note: [draft.deviceName, repair && draft.room, draft.note.trim()].filter(Boolean).join(' - '),
    voucher: draft.voucher.trim().toUpperCase(),
    addOns: repair ? [] : draft.addOnIds,
    priority: repair ? urgency?.label : undefined,
    source: draft.reminderId ? 'reminder' : 'booking',
    reminderId: draft.reminderId,
    deviceId: draft.deviceId,
    deviceName: draft.deviceName,
  }
}
