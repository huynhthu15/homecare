import { expect, it } from 'vitest'
import { monthWeeks, shiftMonth } from './calendar'
import { toCsv } from './csv'
import { monthlyTotals, settled, totalsBy } from './spending'

const now = new Date('2026-12-21T18:30:00Z')
const paid = (createdAt: string, amount: number, status = 'Thành công') => ({ createdAt, amount, status })

it('groups money by Vietnamese month across a year boundary', () => {
  const months = monthlyTotals([paid('2026-11-30T18:00:00Z', 5), paid('2026-12-05T00:00:00Z', 7), paid('2025-12-05T00:00:00Z', 9)], 6, now)
  expect(months.map((item) => item.label)).toEqual(['T7', 'T8', 'T9', 'T10', 'T11', 'T12'])
  expect(months.at(-1)?.value).toBe(12)
  expect(monthlyTotals([], 3, new Date('2027-01-15T00:00:00Z')).map((item) => item.key)).toEqual(['2026-11', '2026-12', '2027-01'])
})

it('counts only money that changed hands', () => {
  const list = ['Thành công', 'Chờ thu tiền mặt', 'Đã hủy', 'Đã hoàn tiền'].map((status) => paid('2026-12-05T00:00:00Z', 1, status))
  expect(settled(list)).toHaveLength(1)
  expect(totalsBy([{ k: 'a', amount: 1 }, { k: 'b', amount: 5 }, { k: 'a', amount: 2 }], (item) => item.k).map((item) => [item.label, item.value])).toEqual([['b', 5], ['a', 3]])
})

it('shows whole weeks from Monday', () => {
  const december = monthWeeks('2026-12')
  expect([december[0]![0], december.at(-1)!.at(-1), december.length]).toEqual(['2026-11-30', '2027-01-03', 5])
  expect(monthWeeks('2027-02').flat()).toHaveLength(28)
  expect([shiftMonth('2026-12', 1), shiftMonth('2027-01', -1)]).toEqual(['2027-01', '2026-12'])
})

it('writes cells spreadsheets cannot run', () => {
  expect(toCsv([['a,b', 'nói "xin chào"', '=1+1', -5]])).toBe('"a,b","nói ""xin chào""",\'=1+1,-5')
})
