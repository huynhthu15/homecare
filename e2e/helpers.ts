import { expect, type Browser, type Page } from '@playwright/test'

const API = 'http://127.0.0.1:4098'

export const customers = { khang: 'khang.nguyen@example.com', linh: 'linh.tran@example.com' }
export const technician = 'TECH-088'
export const admin = 'admin@homecare.test'
export const technicianName = 'Phạm Quốc Việt'

export async function signIn(page: Page, identifier: string) {
  await page.goto('/login')
  await page.getByLabel('Email hoặc mã kỹ thuật viên').fill(identifier)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/login/)
}

export async function api<T = Record<string, never>>(path: string, token?: string, body?: unknown, method = 'POST'): Promise<T> {
  const response = await fetch(API + path, {
    method: body === undefined ? 'GET' : method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`)
  return response.json() as Promise<T>
}

export interface Customer {
  token: string
  email: string
}

/** A brand-new customer per test keeps parallel tests out of each other's data. */
export async function createCustomer(name = 'Nguyễn Thử Nghiệm'): Promise<Customer> {
  const email = `${crypto.randomUUID()}@example.com`
  const { token } = await api<{ token: string }>('/auth/register', undefined, { name, email, password: '123456' })
  await api('/profile', token, { phone: '0909 000 111', address: '12 Nguyễn Văn Linh, Quận 7' }, 'PUT')
  return { token, email }
}

export async function newCustomerPage(page: Page, name?: string) {
  const customer = await createCustomer(name)
  await signIn(page, customer.email)
  return customer
}

export async function technicianPage(browser: Browser, options = {}, code = technician) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, ...options })).newPage()
  await signIn(page, code)
  return page
}

/**
 * Calendar day in Vietnam, counted from today. All tests share one technician, so each test
 * that books a visit uses its own day.
 */
export const dayFromNow = (days: number) => new Date(Date.now() + 7 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10)

export const createBooking = ({ token }: Customer, day: number, time: string, extra = {}) =>
  api<{ id: string; service: string }>('/bookings', token, {
    service: 'Vệ sinh máy lạnh',
    serviceId: 'cleaning-aircon',
    domain: 'Cleaning',
    time: `${dayFromNow(day)}, ${time}`,
    scheduledAt: new Date(`${dayFromNow(day)}T${time}:00+07:00`).toISOString(),
    technician: technicianName,
    amount: 200_000,
    address: '12 Nguyễn Văn Linh, Quận 7',
    ...extra,
  })

export const payOnline = ({ token }: Customer, booking: { id: string }) =>
  api('/payments', token, { bookingId: booking.id, gateway: 'VNPay', amount: 203_000 })

export const jobIdOf = (booking: { id: string }) => booking.id.replace(/^BK-/, 'HC-')

/** Setting off for a visit on a later day is confirmed first. */
export async function setOff(worker: Page) {
  await worker.getByRole('button', { name: 'Bắt đầu di chuyển' }).click()
  await worker.getByRole('button', { name: 'Đi ngay' }).click()
}

export async function chooseSlot(page: Page, day: number, time: string) {
  await page.getByLabel('Hoặc chọn ngày khác').fill(dayFromNow(day))
  await page.getByRole('radio', { name: time }).check()
}

export const next = (page: Page) => page.getByRole('button', { name: 'Tiếp tục' }).click()

/** Runs a paid visit through every step on the technician's side. */
export async function finishVisit(booking: { id: string }, code = technician) {
  const { token } = await api<{ token: string }>('/technician/login', undefined, { code, password: '123456' })
  const job = `/technician/jobs/${jobIdOf(booking)}`
  for (const status of ['Đã nhận', 'Đang di chuyển', 'Đang thực hiện']) await api(`${job}/status`, token, { status }, 'PUT')
  await api(`${job}/report`, token, { beforePhoto: PIXEL, afterPhoto: PIXEL, note: 'Đã xong' })
}

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
