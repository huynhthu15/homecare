import { addDays, weekday } from './schedule'

const pad = (value: number) => String(value).padStart(2, '0')

export const monthOf = (day: string) => day.slice(0, 7)

export function shiftMonth(month: string, by: number) {
  const [year = 0, index = 1] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, index - 1 + by, 1))
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`
}

export const monthName = (month: string) => `Tháng ${Number(month.slice(5))}/${month.slice(0, 4)}`

/** Whole weeks, Monday first, that cover the month. */
export function monthWeeks(month: string): string[][] {
  const first = `${month}-01`
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  const start = addDays(first, -offset)
  const weeks: string[][] = []
  for (let day = start; monthOf(day) <= month; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(day, index)))
  }
  return weeks
}

export const weekNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

/** "Thứ" names in full for screen readers. */
export const dayName = (day: string) =>
  ({ CN: 'Chủ nhật', T2: 'Thứ hai', T3: 'Thứ ba', T4: 'Thứ tư', T5: 'Thứ năm', T6: 'Thứ sáu', T7: 'Thứ bảy' })[weekday(day)] ?? ''
