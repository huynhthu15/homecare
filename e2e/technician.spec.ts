import { expect, test } from '@playwright/test'
import { api, createBooking, createCustomer, jobIdOf, newCustomerPage, payOnline, setOff, technicianPage } from './helpers'

test('a declined visit reaches the customer, who picks someone else without paying again', async ({ page, browser }) => {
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
  await expect(page.getByText(/không phải trả lại tiền/)).toBeVisible()
  await page.getByRole('link', { name: 'Chọn kỹ thuật viên khác' }).click()
  await expect(page.getByRole('radio', { name: /Phạm Quốc Việt.*Đã từ chối/ })).toBeDisabled()
  await page.getByRole('radio', { name: /Đặng Hoài Nam/ }).check()
  await page.getByRole('button', { name: 'Lưu lịch mới' }).click()
  await expect(page).toHaveURL(new RegExp(`/bookings/${booking.id}$`))
  await expect(page.getByText('Đặng Hoài Nam').first()).toBeVisible()
  await expect(page.getByText(/đã thanh toán/)).toBeVisible()
})

test('refusing location access is explained and leaves sharing off', async ({ browser }) => {
  const customer = await createCustomer()
  const booking = await createBooking(customer, 31, '08:00')
  await payOnline(customer, booking)
  const worker = await technicianPage(browser)
  await worker.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await worker.getByRole('button', { name: 'Nhận việc' }).click()
  await setOff(worker)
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
  await setOff(worker)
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
  const worker = await technicianPage(browser, {}, 'TEC-018')
  await worker.goto('/tech/jobs/HC-24081')
  await worker.getByRole('checkbox', { name: 'Dọn khu vực làm việc' }).check()
  await worker.reload()
  await expect(worker.getByRole('checkbox', { name: 'Dọn khu vực làm việc' })).toBeChecked()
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
  await worker.goto('/tech/jobs/HC-24083')
  await expect(worker.getByRole('link', { name: 'Gọi khách' })).toHaveAttribute('href', 'tel:0988661552')
  await expect(worker.getByRole('link', { name: 'Chỉ đường' })).toHaveAttribute('href', /google\.com\/maps.*Mai/)
  await worker.getByRole('link', { name: 'Hồ sơ' }).last().click()
  await expect(worker.getByText('An toàn điện dân dụng')).toBeVisible()
  await worker.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(worker).toHaveURL(/login/)
})

test('a hurried double tap moves a job one step, and the report survives leaving the page', async ({ browser }) => {
  const customer = await createCustomer()
  const booking = await createBooking(customer, 72, '08:00')
  await payOnline(customer, booking)
  const worker = await technicianPage(browser)
  await worker.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await worker.getByRole('button', { name: 'Nhận việc' }).dblclick()
  await expect(worker.getByRole('button', { name: 'Bắt đầu di chuyển' })).toBeVisible()
  await expect(worker.getByRole('dialog')).toHaveCount(0)
  await setOff(worker)
  await worker.getByRole('button', { name: 'Đã đến nơi, bắt đầu làm' }).click()

  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  await worker.locator('input[type=file]').first().setInputFiles({ name: 'truoc.png', mimeType: 'image/png', buffer: pixel })
  await expect(worker.getByText('Ảnh trước (chạm để đổi)')).toBeVisible()
  await worker.getByLabel('Ghi chú cho khách').fill('Lọc rất bẩn')
  await worker.getByRole('link', { name: 'Nhắn tin cho khách' }).click()
  await expect(worker.getByLabel('Nội dung tin nhắn')).toBeVisible()
  await worker.goBack()
  await expect(worker.getByText('Ảnh trước (chạm để đổi)')).toBeVisible()
  await expect(worker.getByLabel('Ghi chú cho khách')).toHaveValue('Lọc rất bẩn')
})
