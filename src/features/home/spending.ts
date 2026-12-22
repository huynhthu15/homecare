import { dateKey } from '@/lib/schedule'
import type { Payment } from '@/lib/types'

export interface MonthTotal {
  key: string
  label: string
  total: number
}

const notSpent = ['Chờ thu tiền mặt', 'Đã hủy']

/** Totals for the last `count` calendar months, including months with no payments. */
export function monthlySpending(payments: Payment[], count = 6, now = new Date()): MonthTotal[] {
  const [year = 0, month = 0] = dateKey(now).split('-').map(Number)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - count + index, 1))
    const key = date.toISOString().slice(0, 7)
    return {
      key,
      label: `T${date.getUTCMonth() + 1}`,
      total: payments
        .filter((item) => !notSpent.includes(item.status) && dateKey(new Date(item.createdAt)).startsWith(key))
        .reduce((sum, item) => sum + item.amount, 0),
    }
  })
}
