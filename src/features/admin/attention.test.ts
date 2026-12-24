import { expect, it } from 'vitest'
import { isOver } from '@/lib/booking-status'
import type { AdminBooking } from './admin-queries'
import { attention, isToday, isWaiting } from './attention'

const now = new Date('2026-12-22T03:00:00Z')
const booking = (status: string, scheduledAt: string, extra: Partial<AdminBooking> = {}) => ({ status, scheduledAt, amount: 1, ...extra }) as AdminBooking

it('points the office at visits nobody will go to', () => {
  const [today, yesterday] = ['2026-12-22T08:00:00Z', '2026-12-21T08:00:00Z']
  const waiting = 'Chờ kỹ thuật viên tiếp nhận'
  expect(attention(booking(waiting, today, { source: 'warranty', amount: 0 }), now)).toContain('chưa ai nhận')
  expect(attention(booking(waiting, today, { source: 'reminder' }), now)).toContain('chưa ai nhận')
  expect(attention(booking(waiting, yesterday, { source: 'warranty', amount: 0 }), now)).toBe('Đã qua ngày hẹn mà chưa làm')
  expect(attention(booking('Chờ xác nhận thanh toán', yesterday), now)).toContain('chưa thanh toán')
  expect(attention(booking('Chờ xác nhận thanh toán', today), now)).toBeUndefined()
  expect(attention(booking('Đã nhận', today, { paymentId: 'T' }), now)).toBeUndefined()
  expect(attention(booking('Đang thực hiện', yesterday, { paymentId: 'T' }), now)).toContain('gọi kỹ thuật viên')
  expect([isWaiting(booking('Đã thanh toán', today, { paymentId: 'T' }), now), isWaiting(booking('Chờ xác nhận thanh toán', today), now)]).toEqual([true, false])
  expect(isOver('Từ chối')).toBe(false)
  expect([isToday(booking('Đã nhận', today), now), isToday(booking('Từ chối', today), now)]).toEqual([true, false])
})
