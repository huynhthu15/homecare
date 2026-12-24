import { expect, test } from '@playwright/test'
import { customers, signIn, technician } from './helpers'

const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64',
)

test('a booking goes from request to completed visit', async ({ browser }) => {
  const customer = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  const worker = await (await browser.newContext({
    viewport: { width: 390, height: 844 }, permissions: ['geolocation'], geolocation: { latitude: 10.7295, longitude: 106.7218 },
  })).newPage()

  await signIn(customer, customers.khang)
  await customer.getByRole('link', { name: 'Đặt lịch', exact: true }).click()

  await customer.getByRole('button', { name: 'Tiếp tục' }).click()
  await expect(customer.getByRole('alert')).toContainText('Hãy chọn một dịch vụ')
  await customer.getByRole('radio', { name: /Vệ sinh bếp/ }).check()
  await customer.getByRole('button', { name: 'Tiếp tục' }).click()

  await expect(customer.getByRole('radio', { name: /^Nhà 12 Nguyễn Văn Linh/ })).toBeChecked()
  await customer.getByLabel(/Ghi chú/).fill('Gọi trước 10 phút')
  await customer.reload()
  await expect(customer.getByLabel(/Ghi chú/)).toHaveValue('Gọi trước 10 phút')
  await customer.getByRole('button', { name: 'Tiếp tục' }).click()

  await customer.getByRole('radio', { name: /Ngày mai/ }).check()
  await customer.getByRole('radio', { name: '13:30' }).check()
  await customer.getByRole('radio', { name: /Phạm Quốc Việt/ }).check()
  await customer.getByRole('button', { name: 'Tiếp tục' }).click()

  // Back returns to the previous step rather than leaving the wizard.
  await customer.goBack()
  await expect(customer.getByRole('radio', { name: '13:30' })).toBeChecked()
  await customer.getByRole('button', { name: 'Tiếp tục' }).click()
  await customer.getByLabel(/Mã ưu đãi/).fill('homecare10')
  await expect(customer.getByText('Đã áp dụng ưu đãi.')).toBeVisible()
  await customer.getByRole('button', { name: 'Xác nhận đặt lịch' }).click()

  await expect(customer).toHaveURL(/\/payments\/BK-/)
  await customer.getByRole('button', { name: /^Thanh toán/ }).click()
  await expect(customer).toHaveURL(/\/bookings\/BK-/)
  await expect(customer.getByText('Đã thanh toán', { exact: true })).toBeVisible()

  await signIn(worker, technician)
  await worker.getByRole('link', { name: /Vệ sinh bếp.*Ngày mai, 13:30/ }).click()
  await worker.getByRole('button', { name: 'Nhận việc' }).click()
  await worker.getByRole('button', { name: 'Bắt đầu di chuyển' }).click()
  await worker.getByRole('button', { name: 'Bật chia sẻ vị trí' }).click()
  await expect(worker.getByText(/Đã gửi lúc/)).toBeVisible()

  await customer.reload()
  await expect(customer.locator('[aria-current=step]').filter({ hasText: 'Đang di chuyển' })).toBeVisible()
  await expect(customer.getByRole('region', { name: 'Bản đồ vị trí kỹ thuật viên' })).toBeVisible()

  await worker.getByRole('button', { name: 'Đã đến nơi, bắt đầu làm' }).click()
  const files = worker.locator('input[type=file]')
  await files.nth(0).setInputFiles({ name: 'truoc.png', mimeType: 'image/png', buffer: pixel })
  await files.nth(1).setInputFiles({ name: 'sau.png', mimeType: 'image/png', buffer: pixel })
  await worker.getByLabel('Ghi chú cho khách').fill('Đã xong, bếp sạch')
  await worker.getByRole('button', { name: 'Hoàn thành công việc' }).click()
  await expect(worker.getByText('Hoàn thành', { exact: true })).toBeVisible()

  // No reload here: the open page has to notice the change by itself.
  await expect(customer.getByText('Đã xong, bếp sạch')).toBeVisible({ timeout: 15_000 })
  await expect(customer.getByRole('img', { name: 'Sau khi làm' })).toBeVisible()
})
