import type { Column } from '@/components/ui/column-chart'
import type { Bar } from '@/components/ui/bar-list'
import { monthName, monthOf, shiftMonth } from './calendar'
import { domainLabel } from './format'
import { dateKey } from './schedule'

interface Dated {
  createdAt: string
  amount: number
}

const DONE = 'Thành công'

/** Money that has really changed hands, dated when it did: not cash still owed, cancelled or refunded. */
export const settled = <T extends { status: string; createdAt: string; collectedAt?: string }>(payments: T[]) =>
  payments.filter((item) => item.status === DONE || item.status === 'Đã ghi nhận').map((item) => ({ ...item, createdAt: item.collectedAt ?? item.createdAt }))

/** Totals for the last `count` calendar months in Vietnam, including empty ones. */
export function monthlyTotals(items: Dated[], count = 6, now = new Date()): Column[] {
  const month = monthOf(dateKey(now))
  return Array.from({ length: count }, (_, index) => {
    const key = shiftMonth(month, index - count + 1)
    return {
      key,
      label: `T${Number(key.slice(5))}`,
      name: monthName(key),
      value: items.filter((item) => monthOf(dateKey(new Date(item.createdAt))) === key).reduce((sum, item) => sum + item.amount, 0),
    }
  })
}

/** Totals per group, largest first. */
export function totalsBy<T extends { amount: number }>(items: T[], group: (item: T) => string): Bar[] {
  const totals = new Map<string, number>()
  for (const item of items) totals.set(group(item), (totals.get(group(item)) ?? 0) + item.amount)
  return [...totals].map(([label, value]) => ({ key: label, label, value })).sort((a, b) => b.value - a.value)
}

export const groupName = (domain?: string) => (domain ? domainLabel(domain) : 'Khác')
