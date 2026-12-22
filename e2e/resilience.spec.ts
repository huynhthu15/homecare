import { expect, test } from '@playwright/test'
import { createBooking, newCustomerPage } from './helpers'

test('fast typing in the booking search keeps every letter', async ({ page }) => {
  const customer = await newCustomerPage(page)
  await createBooking(customer, 50, '08:00')
  await createBooking(customer, 50, '10:00', { service: 'Vệ sinh bếp' })
  await page.goto('/bookings')
  const search = page.getByRole('searchbox')
  await search.pressSequentially('ve sinh may lanh')
  await expect(search).toHaveValue('ve sinh may lanh')
  await expect(page.locator('main li')).toHaveCount(1)
  await search.press('Home')
  await search.pressSequentially('xyz ')
  await expect(search).toHaveValue('xyz ve sinh may lanh')
  await expect(page.getByText('Không tìm thấy lịch hẹn phù hợp')).toBeVisible()

  await search.fill('bep')
  await page.getByRole('link', { name: /Vệ sinh bếp/ }).click()
  await expect(page).toHaveURL(/\/bookings\/BK-/)
  await page.goBack()
  await expect(search).toHaveValue('bep')
})

test('losing the server shows what happened and recovers on retry', async ({ page }) => {
  await newCustomerPage(page)
  await page.route('**/bookings', (route) => (route.request().resourceType() === 'fetch' ? route.abort() : route.continue()))
  await page.goto('/bookings')
  await expect(page.getByText('Không kết nối được máy chủ')).toBeVisible({ timeout: 15_000 })
  await page.unroute('**/bookings')
  await page.getByRole('button', { name: 'Thử lại' }).click()
  await expect(page.getByText('Không có lịch hẹn đang xử lý')).toBeVisible()
})

test('a payment that fails to send can be tried again', async ({ page }) => {
  const customer = await newCustomerPage(page)
  const booking = await createBooking(customer, 51, '08:00')
  await page.goto(`/payments/${booking.id}`)
  await page.route('**/payments', (route) => route.abort())
  const pay = page.getByRole('button', { name: /^Thanh toán/ })
  await pay.click()
  await expect(page.getByText('Không kết nối được máy chủ')).toBeVisible()
  await expect(pay).toBeEnabled()
  await page.unroute('**/payments')
  await pay.click()
  await expect(page).toHaveURL(new RegExp(`/bookings/${booking.id}`))
})

test('a booking of someone else looks like one that does not exist', async ({ page }) => {
  await newCustomerPage(page)
  await page.goto('/bookings/BK-24061')
  await expect(page.getByRole('alert')).toContainText('Không tìm thấy lịch hẹn')
})

test('the keyboard is enough to reach the content, search and move through a booking', async ({ page }) => {
  await newCustomerPage(page)
  await page.goto('/bookings')
  await expect(page.getByRole('heading', { name: 'Lịch hẹn', level: 1 })).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()

  await page.goto('/book')
  await page.getByRole('radio', { name: /Vệ sinh máy lạnh/ }).focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: /Vệ sinh bếp/ })).toBeChecked()
  await page.getByRole('button', { name: 'Tiếp tục' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Chi tiết' })).toBeFocused()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Dịch vụ', exact: true })).toBeFocused()
})
