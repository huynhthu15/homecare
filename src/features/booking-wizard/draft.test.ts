import { describe, expect, it } from 'vitest'
import { addDays, dateKey } from '@/lib/schedule'
import type { Device, Reminder, Service } from '@/lib/types'
import { firstInvalidStep, readDraft, slotOf, startDraft, toBooking, validateStep, type Catalogue } from './draft'
import { suggestService, suitsDevice } from './suggest-service'

const service = (id: string, domain: Service['domain'], title: string): Service => ({
  id, domain, title, description: '', price: 100000, duration: '', rating: 5,
})
const catalogue: Catalogue = {
  services: [
    service('clean', 'Cleaning', 'Vệ sinh máy lạnh'),
    service('electric', 'Repair', 'Sửa chữa điện'),
    service('washer', 'Repair', 'Sửa máy giặt'),
    service('fridge', 'Appliance', 'Bảo trì tủ lạnh'),
    service('repair-fridge', 'Repair', 'Sửa tủ lạnh'),
    service('appliance-maintenance', 'Appliance', 'Bảo trì thiết bị'),
  ],
  options: {
    cleaningTimeSlots: ['08:00'], bookingTimeSlots: ['09:30'], cleaningPlatformFee: 0, bookingPlatformFee: 0,
    paymentProtectionRate: 0, addOns: [], vouchers: [],
  },
  repair: {
    urgencyLevels: [{ id: 'normal', label: 'Tiêu chuẩn', fee: 0, eta: '' }, { id: 'rush', label: 'Khẩn cấp', fee: 9, eta: '60 phút', minutes: 60 }], timeSlots: ['08:30'], rooms: ['Bếp'],
    diagnosticFee: 0, warrantyRate: 0, warrantyDurationDays: 0,
  },
  technicians: [{ id: 'T1', name: 'Việt', specialty: '', domains: ['Repair', 'Cleaning'], rating: 5, distance: '', jobs: 1, role: '', area: '', experience: '', certificates: [], ratingCount: 1 }],
}
const soon = addDays(dateKey(), 40)
const reminder: Reminder = {
  id: 'R1', deviceId: 'D1', deviceName: 'Máy giặt LG', title: 'Kiểm tra ống xả máy giặt', type: '', domain: 'Repair',
  dueDate: '2099-01-02', note: 'Thoát nước chậm', status: 'pending',
}
const device = (name: string, health = 90): Device => ({ id: 'D1', name, room: 'Bếp', status: 'Lỗi cảm biến', health })
const start = (query = '', devices: Device[] = []) =>
  startDraft({ params: new URLSearchParams(query), catalogue, address: '12 Lê Lợi', devices, reminders: [reminder] })
const quote = { lines: [], total: 5 }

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

  it('suggests a service for the device itself, not for a word it shares', () => {
    const suggested = (name: string, health?: number) => start('device=D1', [device(name, health)]).serviceId
    expect(suggested('Tủ lạnh Samsung')).toBe('fridge')
    expect(suggested('Máy giặt LG')).toBe('appliance-maintenance')
    expect(suggested('Quạt trần')).toBe('appliance-maintenance')
    expect(suggested('Tủ lạnh Samsung', 40)).toBe('repair-fridge')
    expect(start('device=D1', [device('Tủ lạnh', 40)]).note).toBe('Lỗi cảm biến')
    expect(suggestService(catalogue.services, 'Cleaning', 'Vệ sinh máy lạnh')?.id).toBe('clean')
    expect(suggestService(catalogue.services, 'Cleaning', 'Vệ sinh quạt trần')?.id).toBe('appliance-maintenance')
    expect(suitsDevice(catalogue.services[2]!, 'Máy giặt LG')).toBe(true)
    expect(suitsDevice(catalogue.services[0]!, 'Máy giặt LG')).toBe(false)
  })

  it('sends urgent visits today and refuses them outside working hours', () => {
    const rush = { ...start('service=electric'), urgencyId: 'rush', date: '2099-01-02', time: '08:30' }
    const at = (iso: string) => slotOf(rush, catalogue.services[1], catalogue, new Date(iso))
    expect(at('2026-12-22T03:00:00Z')).toEqual({ date: '2026-12-22', time: '11:00' })
    expect(at('2026-12-22T03:05:00Z')).toEqual({ date: '2026-12-22', time: '11:15' })
    expect(at('2026-12-22T12:30:00Z')).toBeUndefined()
    expect(at('2026-12-21T17:30:00Z')).toBeUndefined()
    expect(slotOf({ ...rush, serviceId: 'clean' }, catalogue.services[0], catalogue)).toEqual({ date: '2099-01-02', time: '08:30' })
  })

  it('refuses days more than a year ahead', () => {
    const draft = { ...start('service=clean'), date: '2099-12-31', time: '08:00', technicianId: 'T1' }
    expect(validateStep(2, draft, catalogue).time).toContain('một năm')
  })

  it('rejects past slots, slots of another service and busy technicians', () => {
    const draft = { ...start('service=clean'), date: soon, time: '08:00', technicianId: 'T1' }
    expect(validateStep(2, draft, catalogue)).toEqual({})
    expect(firstInvalidStep(draft, catalogue)).toBe(3)
    expect(validateStep(2, { ...draft, date: '2020-01-02' }, catalogue).time).toBeDefined()
    expect(validateStep(2, { ...draft, time: '08:30' }, catalogue).time).toBeDefined()
    expect(validateStep(2, draft, catalogue, ['Việt']).technician).toContain('không nhận được lịch')
  })

  it('sends an absolute time and marks maintenance visits', () => {
    const draft = { ...start('reminder=R1'), room: 'Bếp', time: '08:30', technicianId: 'T1' }
    expect(toBooking(draft, catalogue, quote)).toMatchObject({
      time: '02/01/2099, 08:30', scheduledAt: '2099-01-02T01:30:00.000Z', source: 'reminder', priority: 'Tiêu chuẩn', reminderId: 'R1',
    })
  })

  it('asks for payment when a device booking has no reminder', () => {
    const draft = { ...start('service=clean'), deviceId: 'D1', time: '08:00', technicianId: 'T1' }
    expect(toBooking(draft, catalogue, quote).source).toBe('booking')
  })

  it('resumes a draft unless the link asks for something else', () => {
    const now = { address: 'Địa chỉ mới', reminders: [reminder] }
    const read = (query = '') => readDraft('k', new URLSearchParams(query), now)
    const save = (draft: object) => sessionStorage.setItem('k', JSON.stringify(draft))
    save(start('service=clean'))
    expect(read()).toMatchObject({ serviceId: 'clean', address: 'Địa chỉ mới' })
    expect(read('service=clean&step=2')?.serviceId).toBe('clean')
    expect(read('service=fridge')).toBeNull()

    // Changed to another service: the same link opened anew means the first one again.
    save({ ...start('service=clean'), serviceId: 'electric', address: 'Nhà ba mẹ', ownAddress: true })
    expect(read('service=clean&step=2')).toMatchObject({ serviceId: 'electric', address: 'Nhà ba mẹ' })
    expect(read('service=clean')).toBeNull()

    save(start('reminder=R1'))
    expect(read()?.reminderId).toBe('R1')
    now.reminders = [{ ...reminder, status: 'done' }]
    expect(read()?.reminderId).toBeUndefined()
  })
})
