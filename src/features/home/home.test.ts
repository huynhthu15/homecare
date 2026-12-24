import { describe, expect, it } from 'vitest'
import type { Booking, Reminder } from '@/lib/types'
import { nextAction } from './next-action'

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

  it('asks to replace a declined visit until its day has passed', () => {
    const declined = booking({ id: 'C', status: 'Từ chối', scheduledAt: '2026-12-25T03:00:00Z', createdAt: '2026-12-21' })
    expect(nextAction([declined], [reminder], now).to).toBe('/bookings/C/move')
    expect(nextAction([{ ...declined, scheduledAt: '2026-12-01T03:00:00Z' }], [], now).to).toBe('/book')
  })

  it('asks for payment after a visit that was done first', () => {
    const done = booking({ id: 'F', status: 'Hoàn thành', scheduledAt: '2026-12-20T03:00:00Z' })
    expect(nextAction([done], [reminder], now).to).toBe('/payments/F')
    expect(nextAction([{ ...done, paymentId: 'T' }], [reminder], now).to).toBe('/book?reminder=RM')
  })

  it('leaves out a missing device name', () => {
    expect(nextAction([], [{ ...reminder, deviceName: '' }], now).detail).toBe('Quá hạn 2 ngày.')
  })
})
