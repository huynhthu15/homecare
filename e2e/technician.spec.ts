import { expect, test } from '@playwright/test'
import { api, createBooking, createCustomer, jobIdOf, newCustomerPage, payOnline, technicianPage } from './helpers'

test('a declined visit reaches the customer, who books it again', async ({ page, browser }) => {
  const customer = await newCustomerPage(page)
  const booking = await createBooking(customer, 30, '08:00')
  await payOnline(customer, booking)

  const worker = await technicianPage(browser)
  await worker.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await worker.getByRole('button', { name: 'Từ chối' }).click()
  await worker.getByRole('button', { name: 'Giữ lại' }).click()
  await expect(worker.getByRole('dialog')).toHaveCount(0)
  await worker.getByRole('button', { name: 'Từ chối' }).click()
  await worker.getByRole('dialog').getByRole('button', { name: 'Từ chối' }).click()
  await expect(worker).toHaveURL(/\/tech$/)

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Vệ sinh máy lạnh cần đổi kỹ thuật viên' })).toBeVisible()
  await page.getByRole('button', { name: /Thông báo, 1 chưa đọc/ }).click()
  await page.getByRole('link', { name: /cần đổi kỹ thuật viên/ }).click()
  await expect(page.getByText(/Bạn đã thanh toán lịch này/)).toBeVisible()
  await page.getByRole('link', { name: 'Đặt lại' }).click()
  await expect(page).toHaveURL(/service=cleaning-aircon/)
  await expect(page.getByRole('heading', { name: 'Chi tiết' })).toBeVisible()
})

test('refusing location access is explained and leaves sharing off', async ({ browser }) => {
  const customer = await createCustomer()
  const booking = await createBooking(customer, 31, '08:00')
  await payOnline(customer, booking)
  const worker = await technicianPage(browser)
  await worker.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await worker.getByRole('button', { name: 'Nhận việc' }).click()
  await worker.getByRole('button', { name: 'Bắt đầu di chuyển' }).click()
  await worker.getByRole('button', { name: 'Bật chia sẻ vị trí' }).click()
  await expect(worker.getByText(/chưa cho phép truy cập vị trí/)).toBeVisible()
  await expect(worker.getByRole('button', { name: 'Bật chia sẻ vị trí' })).toBeVisible()
})

test('sharing survives a lost signal and keeps the customer up to date', async ({ browser }) => {
  const customer = await createCustomer()
  const booking = await createBooking(customer, 47, '08:00')
  await payOnline(customer, booking)
  const worker = await technicianPage(browser, { permissions: ['geolocation'], geolocation: { latitude: 10.77, longitude: 106.69 } })
  await worker.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await worker.getByRole('button', { name: 'Nhận việc' }).click()
  await worker.getByRole('button', { name: 'Bắt đầu di chuyển' }).click()
  await worker.getByRole('button', { name: 'Bật chia sẻ vị trí' }).click()
  await expect(worker.getByText(/Đã gửi lúc/)).toBeVisible()

  // Chromium reports "position unavailable" each time the emulated position changes.
  const latitude = async () => (await api<{ location: { lat: number } }>(`/bookings/${booking.id}/tracking`, customer.token)).location.lat
  let step = 0
  await expect.poll(async () => {
    await worker.context().setGeolocation({ latitude: 10.78 + step++ / 10_000, longitude: 106.7 })
    return latitude()
  }, { timeout: 20_000, intervals: [1000] }).toBeGreaterThanOrEqual(10.78)
  await expect(worker.getByRole('button', { name: 'Dừng chia sẻ' })).toBeVisible()
})

test('the checklist is remembered and the report needs two readable photos', async ({ browser }) => {
  const worker = await technicianPage(browser)
  await worker.goto('/tech/jobs/HC-2415')
  await worker.getByRole('checkbox', { name: 'Hút bụi sâu' }).check()
  await worker.reload()
  await expect(worker.getByRole('checkbox', { name: 'Hút bụi sâu' })).toBeChecked()
  await expect(worker.getByText('Checklist (1/4)')).toBeVisible()

  await expect(worker.getByRole('button', { name: 'Hoàn thành công việc' })).toBeDisabled()
  await worker.locator('input[type=file]').first().setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('không phải ảnh') })
  await expect(worker.getByText(/Không đọc được ảnh này/)).toBeVisible()
  await expect(worker.getByRole('button', { name: 'Hoàn thành công việc' })).toBeDisabled()
})

test('a screen left open on another device catches up instead of undoing work', async ({ browser }) => {
  const customer = await createCustomer()
  const booking = await createBooking(customer, 32, '08:00')
  await payOnline(customer, booking)
  const [phone, tablet] = [await technicianPage(browser), await technicianPage(browser)]
  await phone.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await tablet.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await phone.getByRole('button', { name: 'Nhận việc' }).click()
  await expect(phone.getByRole('button', { name: 'Bắt đầu di chuyển' })).toBeVisible()

  await tablet.getByRole('button', { name: 'Nhận việc' }).click()
  await expect(tablet.getByText(/Công việc đã đổi trạng thái/)).toBeVisible()
  await expect(tablet.getByRole('button', { name: 'Bắt đầu di chuyển' })).toBeVisible()
})

test('a job offers directions and a call, and the profile shows credentials', async ({ browser }) => {
  const worker = await technicianPage(browser)
  await worker.goto('/tech/jobs/HC-2408')
  await expect(worker.getByRole('link', { name: 'Gọi khách' })).toHaveAttribute('href', 'tel:0912456789')
  await expect(worker.getByRole('link', { name: 'Chỉ đường' })).toHaveAttribute('href', /google\.com\/maps.*Nguy/)
  await worker.getByRole('link', { name: 'Hồ sơ' }).last().click()
  await expect(worker.getByText('An toàn điện dân dụng')).toBeVisible()
  await worker.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(worker).toHaveURL(/login/)
})
