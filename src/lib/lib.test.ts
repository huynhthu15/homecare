import { describe, expect, it } from 'vitest'
import { activeBookings, isPaid, upcomingBookings, needsPayment, statusInfo, stepTimes } from './booking-status'
import { initials, maskCard, matchesText } from './format'
import { paymentFeeNote, quoteBooking, quotePayment, startingPrice } from './pricing'
import { addDays, dateKey, describeDue, formatAppointment, isPastSlot, toScheduledAt } from './schedule'
import type { Booking, BookingOptions, RepairOptions, Service } from './types'

const now = new Date('2026-12-21T18:30:00Z') // 01:30 on 22 December in Vietnam

describe('schedule', () => {
  it('uses the Vietnamese calendar day just after midnight', () => {
    expect(dateKey(now)).toBe('2026-12-22')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('describes appointments relative to today, not to when they were booked', () => {
    const item = { scheduledAt: toScheduledAt('2026-12-22', '15:30'), time: 'cũ' }
    expect(formatAppointment(item, now)).toBe('Hôm nay, 15:30')
    expect(formatAppointment(item, new Date('2026-12-23T03:00:00Z'))).toBe('Hôm qua, 15:30')
    expect(formatAppointment({ scheduledAt: null, time: 'Thứ 6, 14:00' }, now)).toBe('Thứ 6, 14:00')
  })

  it('knows which slots have passed and what is due', () => {
    expect(isPastSlot('2026-12-22', '01:00', now)).toBe(true)
    expect(isPastSlot('2026-12-22', '08:00', now)).toBe(false)
    expect(describeDue('2026-12-20', now)).toEqual({ label: 'Quá hạn 2 ngày', overdue: true, soon: true })
    expect(describeDue('2026-12-25', now).label).toBe('Còn 3 ngày')
  })
})

const options: BookingOptions = {
  cleaningTimeSlots: [], bookingTimeSlots: [], cleaningPlatformFee: 12000, bookingPlatformFee: 15000,
  paymentProtectionRate: 0.015, addOns: [{ id: 'photo', label: 'Ảnh', price: 20000 }],
  vouchers: [{ code: 'HOMECARE10', discount: 30000 }],
}
const repair: RepairOptions = {
  urgencyLevels: [], timeSlots: [], rooms: [], diagnosticFee: 45000, warrantyRate: 0.08, warrantyDurationDays: 14,
}
const service = (domain: Service['domain'], price: number): Service => ({
  id: 's', domain, title: 'Dịch vụ', description: '', price, duration: '', rating: 5,
})
const quote = (domain: Service['domain'], price: number, extra = {}) =>
  quoteBooking({ service: service(domain, price), options, repair, addOnIds: [], voucher: '', ...extra }).total

describe('pricing', () => {
  it('applies each service type its own fees', () => {
    expect(quote('Cleaning', 180000)).toBe(192000)
    expect(quote('Appliance', 220000, { addOnIds: ['photo'] })).toBe(255000)
    const urgency = { id: 'p', label: 'Ưu tiên', fee: 65000, eta: '' }
    expect(quote('Repair', 220000, { urgency })).toBe(356400)
  })

  it('accepts vouchers in any case and never goes below zero', () => {
    expect(quote('Cleaning', 180000, { voucher: ' homecare10 ' })).toBe(162000)
    expect(quote('Cleaning', 0, { voucher: 'HOMECARE10' })).toBe(0)
    expect(quote('Cleaning', 180000, { voucher: 'SAI' })).toBe(192000)
  })

  it('quotes a starting price that includes the fees nobody can avoid', () => {
    expect(startingPrice(service('Cleaning', 180000), options, repair)).toBe(192000)
    expect(startingPrice(service('Appliance', 220000), options, repair)).toBe(235000)
    expect(startingPrice(service('Repair', 220000), options, repair)).toBe(286200)
    expect(paymentFeeNote(0.015)).toContain('1,5%')
  })

  it('adds gateway and protection fees at checkout', () => {
    expect(quotePayment(200000, 2500, 0.015).total).toBe(205500)
  })
})

const booking = (extra: Partial<Booking>): Booking => ({
  id: 'BK', service: '', domain: '', time: '', status: 'Đang thực hiện', amount: 1, createdAt: '2026-01-01', ...extra,
})

describe('booking status', () => {
  it('treats both spellings of finished as the same status', () => {
    expect(statusInfo('Hoàn tất')).toEqual(statusInfo('Hoàn thành'))
  })

  it('keeps payment separate from progress', () => {
    expect(isPaid(booking({ paymentId: 'TXN' }))).toBe(true)
    expect(needsPayment(booking({ status: 'Hoàn thành' }))).toBe(true)
    expect(needsPayment(booking({ status: 'Từ chối' }))).toBe(false)
  })

  it('orders active bookings by appointment and drops finished ones', () => {
    const list = [
      booking({ id: 'none' }), booking({ id: 'late', scheduledAt: '2026-02-02' }),
      booking({ id: 'early', scheduledAt: '2026-02-01' }), booking({ id: 'done', status: 'Hoàn thành' }),
    ]
    expect(activeBookings(list, new Date('2026-01-01')).map((item) => item.id)).toEqual(['early', 'late', 'none'])
  })

  it('puts missed appointments last and never calls them upcoming', () => {
    const list = [
      booking({ id: 'missed', status: 'Đã xác nhận', scheduledAt: '2026-12-21T08:00:00Z' }),
      booking({ id: 'running', scheduledAt: '2026-12-20T08:00:00Z' }),
      booking({ id: 'today', status: 'Đã xác nhận', scheduledAt: '2026-12-21T17:30:00Z' }),
      booking({ id: 'undated', status: 'Đã xác nhận' }),
    ]
    expect(activeBookings(list, now).map((item) => item.id)).toEqual(['running', 'today', 'undated', 'missed'])
    expect(upcomingBookings(list, now).map((item) => item.id)).toEqual(['running', 'today', 'undated'])
  })

  it('records when each step was reached', () => {
    expect(stepTimes('t0', [{ status: 'Chờ nhận', at: 't1' }, { status: 'Đã nhận', at: 't2' }])).toEqual([
      't0', 't2', undefined, undefined, undefined,
    ])
  })
})

describe('text', () => {
  it('matches Vietnamese without diacritics, in any word order', () => {
    expect(matchesText('Sửa chữa điện', 'dien sua')).toBe(true)
    expect(matchesText('Vệ sinh bếp', 'may lanh')).toBe(false)
    expect(initials('Nguyễn Minh Khang')).toBe('MK')
  })

  it('never keeps a full card number', () => {
    expect(maskCard('4111 1111 1111 2486')).toBe('**** 2486')
    expect(maskCard('**** 2486')).toBe('**** 2486')
  })
})
