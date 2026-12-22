import { describe, expect, it } from 'vitest'
import type { Reminder, Service } from '@/lib/types'
import { firstInvalidStep, readDraft, startDraft, toBooking, validateStep, type Catalogue } from './draft'

const service = (id: string, domain: Service['domain'], title: string): Service => ({
  id, domain, title, description: '', price: 100000, duration: '', rating: 5,
})
const catalogue: Catalogue = {
  services: [
    service('clean', 'Cleaning', 'Vệ sinh máy lạnh'),
    service('electric', 'Repair', 'Sửa chữa điện'),
    service('washer', 'Repair', 'Sửa máy giặt'),
    service('fridge', 'Appliance', 'Bảo trì tủ lạnh'),
  ],
  options: {
    cleaningTimeSlots: ['08:00'], bookingTimeSlots: ['09:30'], cleaningPlatformFee: 0, bookingPlatformFee: 0,
    paymentProtectionRate: 0, addOns: [], vouchers: [],
  },
  repair: {
    urgencyLevels: [{ id: 'normal', label: 'Tiêu chuẩn', fee: 0, eta: '' }], timeSlots: ['08:30'], rooms: ['Bếp'],
    diagnosticFee: 0, warrantyRate: 0, warrantyDurationDays: 0,
  },
  technicians: [{ id: 'T1', name: 'Việt', specialty: '', domains: ['Repair', 'Cleaning'], rating: 5, distance: '', jobs: 1 }],
}
const reminder: Reminder = {
  id: 'R1', deviceId: 'D1', deviceName: 'Máy giặt LG', title: 'Kiểm tra ống xả máy giặt', type: '', domain: 'Repair',
  dueDate: '2099-01-02', note: 'Thoát nước chậm', status: 'pending',
}
const start = (query = '') =>
  startDraft({ params: new URLSearchParams(query), catalogue, address: '12 Lê Lợi', devices: [], reminders: [reminder] })

describe('booking draft', () => {
  it('prefills the matching service, date and note from a reminder', () => {
    const draft = start('reminder=R1')
    expect(draft).toMatchObject({ serviceId: 'washer', date: '2099-01-02', deviceName: 'Máy giặt LG' })
    expect(draft.note).toContain('Thoát nước chậm')
  })

  it('asks for a room and description only for repairs', () => {
    const cleaning = { ...start('service=clean') }
    expect(validateStep(1, cleaning, catalogue)).toEqual({})
    expect(Object.keys(validateStep(1, { ...cleaning, serviceId: 'electric' }, catalogue))).toEqual(['note', 'room'])
  })

  it('rejects past slots, slots of another service and busy technicians', () => {
    const draft = { ...start('service=clean'), date: '2099-01-02', time: '08:00', technicianId: 'T1' }
    expect(validateStep(2, draft, catalogue)).toEqual({})
    expect(firstInvalidStep(draft, catalogue)).toBe(3)
    expect(validateStep(2, { ...draft, date: '2020-01-02' }, catalogue).time).toBeDefined()
    expect(validateStep(2, { ...draft, time: '08:30' }, catalogue).time).toBeDefined()
    expect(validateStep(2, draft, catalogue, ['Việt']).technician).toContain('đã có lịch')
  })

  it('sends an absolute time and marks maintenance visits', () => {
    const draft = { ...start('reminder=R1'), room: 'Bếp', time: '08:30', technicianId: 'T1' }
    expect(toBooking(draft, catalogue, 5)).toMatchObject({
      time: '02/01/2099, 08:30', scheduledAt: '2099-01-02T01:30:00.000Z', source: 'reminder', priority: 'Tiêu chuẩn', reminderId: 'R1',
    })
  })

  it('asks for payment when a device booking has no reminder', () => {
    const draft = { ...start('service=clean'), deviceId: 'D1', time: '08:00', technicianId: 'T1' }
    expect(toBooking(draft, catalogue, 5).source).toBe('booking')
  })

  it('resumes a draft unless the link asks for something else', () => {
    sessionStorage.setItem('k', JSON.stringify(start('service=clean')))
    expect(readDraft('k', new URLSearchParams())?.serviceId).toBe('clean')
    expect(readDraft('k', new URLSearchParams('service=clean&step=2'))?.serviceId).toBe('clean')
    expect(readDraft('k', new URLSearchParams('service=fridge'))).toBeNull()
  })
})
