import { expect, it } from 'vitest'
import type { Booking, Reminder } from '@/lib/types'
import type { Conversation } from '@/lib/visit-types'
import { areaOf } from './areas'
import { buildNotifications } from './use-notifications'

const now = new Date('2026-12-22T03:00:00Z')
const booking = (id: string, status: string, scheduledAt: string, extra: Partial<Booking> = {}): Booking => ({
  id, service: 'Vệ sinh', domain: 'Cleaning', time: '', status, scheduledAt, amount: 1, createdAt: '', technician: 'Việt', ...extra,
})

it('tells the customer what needs doing, most urgent first', () => {
  const bookings = [
    booking('A', 'Từ chối', '2026-12-24T03:00:00Z'), booking('B', 'Chờ xác nhận thanh toán', '2026-12-24T03:00:00Z'),
    booking('C', 'Đã nhận', '2026-12-25T03:00:00Z', { paymentId: 'T' }), booking('D', 'Hoàn thành', '2026-12-20T03:00:00Z', { completedAt: '2026-12-20T04:00:00Z' }),
    booking('E', 'Hoàn thành', '2026-11-01T03:00:00Z', { completedAt: '2026-11-01T04:00:00Z', paymentId: 'T' }),
    booking('F', 'Chờ xác nhận thanh toán', '2026-12-20T03:00:00Z'),
    booking('G', 'Đã nhận', '2026-12-20T03:00:00Z', { paymentId: 'T' }),
    booking('I', 'Đã hủy', '2026-12-26T03:00:00Z', { cancelledBy: 'admin', cancelledAt: '2026-12-22T02:00:00Z' }),
    booking('J', 'Đã hủy', '2026-12-26T03:00:00Z', { cancelledBy: 'customer', cancelledAt: '2026-12-22T02:00:00Z' }),
    booking('H', 'Đã nhận', '2026-12-26T03:00:00Z', { source: 'reminder' }),
  ]
  const reminder = { id: 'R', title: 'Lau', deviceName: '', dueDate: '2026-12-23', status: 'pending' } as Reminder
  const chat = { bookingId: 'C', with: 'Việt', unread: 1, last: { from: 'technician', text: 'Chào', createdAt: 't' } } as Conversation
  const list = buildNotifications(bookings, [reminder], [], [chat], now)
  expect(list.map((item) => item.to)).toEqual([
    '/bookings/A', '/bookings/I', '/bookings/G', '/messages/C', '/payments/B', '/payments/H', '/payments/D', '/bookings/C', '/bookings/H', '/bookings/D', '/book?reminder=R',
  ])
  expect(new Set(list.map((item) => item.id)).size).toBe(list.length)
})

it('tells public technician pages from the technician area', () => {
  expect(['/technicians', '/tech', '/tech/jobs/1', '/admin', '/bookings'].map(areaOf)).toEqual(['customer', 'technician', 'technician', 'admin', 'customer'])
})
