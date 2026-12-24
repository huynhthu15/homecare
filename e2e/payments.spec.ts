import { expect, test } from '@playwright/test'
import { api, createBooking, jobIdOf, newCustomerPage, payOnline, setOff, technicianPage } from './helpers'

const photo = {
  name: 'anh.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'),
}

test('cash is owed until the technician collects it at the end of the visit', async ({ page, browser }) => {
  const customer = await newCustomerPage(page)
  const booking = await createBooking(customer, 20, '08:00')
  await page.goto('/payments')
  await page.getByRole('link', { name: /Thanh toán Vệ sinh máy lạnh/ }).click()
  await page.getByRole('radio', { name: /Tiền mặt/ }).check()
  await page.getByRole('button', { name: 'Xác nhận trả tiền mặt' }).click()
  await expect(page).toHaveURL(new RegExp(booking.id))
  await expect(page.getByText('Trả tiền mặt cho kỹ thuật viên')).toBeVisible()
  await expect(page.getByText(/203\.000/)).toBeVisible()
  await expect(page.getByText('(đã thanh toán)')).toHaveCount(0)
  await page.goto('/payments')
  await expect(page.getByText('Chờ thu tiền mặt')).toBeVisible()

  const worker = await technicianPage(browser)
  await worker.goto(`/tech/jobs/${jobIdOf(booking)}`)
  await expect(worker.getByText(/Thu 203\.000.* tiền mặt của khách/)).toBeVisible()
  await worker.getByRole('button', { name: 'Nhận việc' }).click()
  await setOff(worker)
  await worker.getByRole('button', { name: 'Đã đến nơi, bắt đầu làm' }).click()
  await worker.locator('input[type=file]').nth(0).setInputFiles(photo)
  await worker.locator('input[type=file]').nth(1).setInputFiles(photo)
  await worker.getByRole('button', { name: 'Hoàn thành công việc' }).click()
  await expect(worker.getByText('Hoàn thành', { exact: true })).toBeVisible()
  await expect(worker.getByText(/tiền mặt của khách/)).toHaveCount(0)

  await page.reload()
  await expect(page.getByRole('button', { name: /Biên nhận/ })).toBeVisible()
  await expect(page.getByText('Chờ thu tiền mặt')).toHaveCount(0)
})

test('impatient double clicks pay once', async ({ page }) => {
  const customer = await newCustomerPage(page)
  const booking = await createBooking(customer, 21, '08:00')
  await page.goto(`/bookings/${booking.id}`)
  // The total depends on the fees added at checkout, so the button leading there promises no amount.
  await page.getByRole('main').getByRole('link', { name: 'Thanh toán', exact: true }).click()
  await page.getByRole('radio', { name: /MoMo/ }).check()
  await expect(page.getByText(/205\.500/).first()).toBeVisible()
  await page.getByRole('button', { name: /^Thanh toán/ }).dblclick()
  await expect(page).toHaveURL(new RegExp(`/bookings/${booking.id}`))
  expect(await api<unknown[]>('/payments', customer.token)).toHaveLength(1)

  await page.goto(`/payments/${booking.id}`)
  await expect(page.getByText('Lịch hẹn này không cần thanh toán')).toBeVisible()
  await page.goto('/payments/BK-KHONG-CO')
  await expect(page.getByText('Không tìm thấy lịch hẹn')).toBeVisible()
})

test('a receipt prints alone', async ({ page }) => {
  const customer = await newCustomerPage(page)
  await payOnline(customer, await createBooking(customer, 22, '08:00'))
  await page.addInitScript(() => {
    window.print = () => document.body.setAttribute('data-printed', 'yes')
  })
  await page.goto('/payments')
  await page.getByRole('button', { name: /Biên nhận/ }).click()
  await page.getByRole('button', { name: 'In hoặc lưu PDF' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('Biên nhận thanh toán')).toBeVisible()
  await expect(page.getByText('Vệ sinh máy lạnh').last()).toBeVisible()
  await expect(page.locator('#main')).toBeHidden()
  await expect(page.getByText('In hoặc lưu PDF')).toBeHidden()
})
