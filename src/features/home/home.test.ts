import { describe, expect, it } from 'vitest'
import type { Booking, Payment, Reminder } from '@/lib/types'
import { nextAction } from './next-action'
import { monthlySpending } from './spending'

const now = new Date('2026-12-22T03:00:00Z')
const booking = (extra: Partial<Booking>): Booking => ({
  id: 'BK', service: 'Vệ sinh', domain: '', time: '', status: 'Chờ xác nhận thanh toán', amount: 1, createdAt: '', ...extra,
})
const reminder: Reminder = { id: 'RM', deviceId: '', deviceName: 'Quạt', title: 'Lau quạt', type: '', domain: '', dueDate: '2026-12-20', status: 'pending' }

describe('home', () => {
  it('puts a visit in progress before payment, and payment before maintenance', () => {
    const unpaid = booking({ id: 'A' })
    expect(nextAction([unpaid, booking({ id: 'B', status: 'Đang di chuyển' })], [reminder], now).to).toBe('/bookings/B')
    expect(nextAction([unpaid], [reminder], now).to).toBe('/payments/A')
    expect(nextAction([{ ...unpaid, scheduledAt: '2026-12-22T08:30:00Z' }], [], now).detail).toBe('Lịch hẹn hôm nay, 15:30.')
    expect(nextAction([{ ...unpaid, scheduledAt: '2026-12-30T08:30:00Z' }], [], now).detail).toBe('Lịch hẹn T4, 30/12/2026, 15:30.')
    expect(nextAction([{ ...unpaid, scheduledAt: '2026-12-20T03:00:00Z' }], [], now).to).toBe('/book')
    expect(nextAction([], [reminder], now).to).toBe('/book?reminder=RM')
    expect(nextAction([], [{ ...reminder, dueDate: '2027-03-01' }], now).to).toBe('/book')
  })

  it('says whether the technician is on the way or already at work', () => {
    const visit = booking({ id: 'E', technician: 'Việt', status: 'Đang di chuyển', scheduledAt: '2026-12-22T08:30:00Z' })
    expect(nextAction([visit], [], now)).toMatchObject({ title: 'Việt đang trên đường tới', detail: 'Vệ sinh, hẹn hôm nay, 15:30.', step: 2, bookingId: 'E' })
    expect(nextAction([{ ...visit, status: 'Đang thực hiện' }], [], now)).toMatchObject({ title: 'Việt đang làm tại nhà bạn', step: 3 })
  })

  it('asks to replace a declined visit until it is booked again', () => {
    const declined = booking({ id: 'C', status: 'Từ chối', scheduledAt: '2026-12-25T03:00:00Z', createdAt: '2026-12-21' })
    expect(nextAction([declined], [reminder], now).to).toBe('/bookings/C')
    expect(nextAction([declined, booking({ id: 'D', status: 'Đã nhận', createdAt: '2026-12-22' })], [], now).to).not.toBe('/bookings/C')
    expect(nextAction([{ ...declined, scheduledAt: '2026-12-01T03:00:00Z' }], [], now).to).toBe('/book')
  })

  it('groups spending by Vietnamese month across a year boundary', () => {
    const payment = (createdAt: string, amount: number) => ({ createdAt, amount }) as Payment
    const months = monthlySpending(
      [payment('2026-11-30T18:00:00Z', 5), payment('2026-12-05T00:00:00Z', 7), payment('2025-12-05T00:00:00Z', 9)], 6, now,
    )
    expect(months.map((item) => item.label)).toEqual(['T7', 'T8', 'T9', 'T10', 'T11', 'T12'])
    expect(months.at(-1)?.total).toBe(12)
    const cash = { ...payment('2026-12-05T00:00:00Z', 7), status: 'Chờ thu tiền mặt' }
    expect(monthlySpending([cash, { ...cash, status: 'Đã hủy' }, { ...cash, status: 'Thành công' }], 1, now)[0]?.total).toBe(7)
    expect(monthlySpending([], 3, new Date('2027-01-15T00:00:00Z')).map((item) => item.key)).toEqual(['2026-11', '2026-12', '2027-01'])
  })
})
