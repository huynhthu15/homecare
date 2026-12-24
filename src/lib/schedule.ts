// Appointments happen in Vietnam, so every day boundary uses UTC+7 whatever the device's time zone.
const VN_OFFSET_MS = 7 * 3_600_000
const DAY_MS = 86_400_000

export const isDateKey = (key: string) => /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(Date.parse(key))

/** Calendar day in Vietnam as YYYY-MM-DD. */
export const dateKey = (date: Date = new Date()) => new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10)

export const addDays = (key: string, days: number) =>
  new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)

export const toScheduledAt = (key: string, time: string) => new Date(`${key}T${time}:00+07:00`).toISOString()

export const isPastSlot = (key: string, time: string, now = new Date()) =>
  Date.parse(toScheduledAt(key, time)) <= now.getTime()

const QUARTER_MS = 15 * 60_000
const RUSH_FROM = '08:00'
const RUSH_UNTIL = '20:00'

/** Paid urgency means coming soon, so its slot is counted from now; undefined outside working hours. */
export function rushSlot(minutes: number, now = new Date()): { date: string; time: string } | undefined {
  const arrival = Math.ceil((now.getTime() + minutes * 60_000) / QUARTER_MS) * QUARTER_MS
  const local = new Date(arrival + VN_OFFSET_MS).toISOString()
  const slot = { date: local.slice(0, 10), time: local.slice(11, 16) }
  return slot.date === dateKey(now) && slot.time >= RUSH_FROM && slot.time <= RUSH_UNTIL ? slot : undefined
}

export const rushHours = `${RUSH_FROM} đến ${RUSH_UNTIL}`

export const formatDateKey = (key: string) => (isDateKey(key) ? key.split('-').reverse().join('/') : key)

export const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
export const weekday = (key: string) => weekdays[new Date(`${key}T00:00:00Z`).getUTCDay()] ?? ''

export function relativeDay(key: string, now = new Date()) {
  const diff = daysBetween(dateKey(now), key)
  if (diff === 0) return 'Hôm nay'
  if (diff === 1) return 'Ngày mai'
  if (diff === -1) return 'Hôm qua'
  return `${weekday(key)}, ${formatDateKey(key)}`
}

/** Shows the real appointment; records whose date is unknown keep their original text. */
export function formatAppointment(item: { scheduledAt?: string | null; time: string }, now = new Date()) {
  if (!item.scheduledAt) return item.time
  const date = new Date(item.scheduledAt)
  const clock = new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(11, 16)
  return `${relativeDay(dateKey(date), now)}, ${clock}`
}

export const scheduledDay = (item: { scheduledAt?: string | null }) => (item.scheduledAt ? dateKey(new Date(item.scheduledAt)) : undefined)

/** For use inside a sentence: "hôm nay", but still "T4". */
export const midSentence = (label: string) => label.replace(/^(Hôm|Ngày)/, (word) => word.toLowerCase())

export function describeDue(key: string, now = new Date()): { label: string; overdue: boolean; soon: boolean } {
  if (!isDateKey(key)) return { label: key || 'Chưa đặt hạn', overdue: false, soon: false }
  const diff = daysBetween(dateKey(now), key)
  if (diff < 0) return { label: `Quá hạn ${-diff} ngày`, overdue: true, soon: true }
  if (diff === 0) return { label: 'Hôm nay', overdue: false, soon: true }
  if (diff <= 7) return { label: `Còn ${diff} ngày`, overdue: false, soon: true }
  return { label: formatDateKey(key), overdue: false, soon: false }
}
