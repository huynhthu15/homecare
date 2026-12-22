import { expect, test } from '@playwright/test'
import { api, chooseSlot, dayFromNow, newCustomerPage, next, technicianName } from './helpers'

test('devices are added, filtered by room and edited', async ({ page }) => {
  const { token } = await newCustomerPage(page)
  await api('/devices', token, { name: 'Tivi Sony', room: 'Phòng khách', brand: 'Sony' })
  await page.goto('/devices')
  await page.getByRole('button', { name: 'Thêm thiết bị' }).click()
  await page.getByLabel('Tên thiết bị').fill('Máy giặt LG')
  await page.getByLabel('Loại').selectOption('Máy giặt')
  await page.getByLabel('Thương hiệu').fill('LG')
  await page.getByLabel('Phòng', { exact: true }).fill('Ban công')
  await page.getByRole('radio', { name: 'Cần bảo trì' }).check()
  await page.getByRole('button', { name: 'Lưu thiết bị' }).click()
  await expect(page.getByText('Đã lưu Máy giặt LG')).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Máy giặt LG', 'Tivi Sony'])

  await page.getByRole('radio', { name: 'Phòng khách' }).check()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Tivi Sony'])
  await page.getByRole('radio', { name: 'Tất cả' }).check()

  await page.getByRole('button', { name: 'Chi tiết Máy giặt LG' }).click()
  await page.getByRole('button', { name: 'Sửa' }).click()
  await page.getByRole('radio', { name: 'Hoạt động tốt' }).check()
  await page.getByRole('button', { name: 'Lưu thiết bị' }).click()
  await expect(page.getByRole('dialog').getByRole('img', { name: 'Sức khỏe 90%' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('reminders are completed or turned into a booking', async ({ page }) => {
  const { token } = await newCustomerPage(page)
  const device = await api<{ id: string }>('/devices', token, { name: 'Máy lạnh Daikin', room: 'Phòng ngủ', brand: 'Daikin' })
  for (const title of ['Lau dàn lạnh', 'Vệ sinh máy lạnh']) {
    await api('/reminders', token, { title, deviceId: device.id, dueDate: dayFromNow(3), domain: 'Cleaning' })
  }
  await page.goto('/')
  await page.getByRole('button', { name: /Thông báo, 2 chưa đọc/ }).click()
  await page.getByRole('dialog').getByRole('link', { name: /Vệ sinh máy lạnh/ }).click()
  await expect(page.getByText('Đặt lịch cho thiết bị Máy lạnh Daikin')).toBeVisible()
  await next(page)
  await chooseSlot(page, 40, '08:00')
  await page.getByRole('radio', { name: new RegExp(technicianName) }).check()
  await next(page)
  await page.getByRole('button', { name: 'Xác nhận đặt lịch' }).click()
  await expect(page).toHaveURL(/\/bookings\/BK-/)

  await page.goto(`/devices?device=${device.id}`)
  await expect(page.getByText('Đã đặt lịch', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Xem lịch hẹn' })).toBeVisible()
  await page.getByRole('listitem').filter({ hasText: 'Lau dàn lạnh' }).getByRole('button', { name: 'Đã làm xong' }).last().click()
  await expect(page.getByRole('dialog').getByText('Lau dàn lạnh')).toHaveCount(0)
})

test('the profile checks the phone number and shows what was saved', async ({ page }) => {
  await newCustomerPage(page, 'Phạm Văn Tên')
  await page.goto('/profile')
  const [name, phone, save] = [page.getByLabel('Họ và tên'), page.getByLabel('Số điện thoại'), page.getByRole('button', { name: 'Lưu thay đổi' })]
  await expect(save).toBeDisabled()
  await phone.fill('abc')
  await save.click()
  expect(await phone.evaluate((input: HTMLInputElement) => input.validity.patternMismatch)).toBe(true)
  await expect(page.getByText('Đã lưu thông tin')).toHaveCount(0)

  await phone.fill('0912 345 678')
  await name.fill('   ')
  await save.click()
  await expect(page.getByText('Đã lưu thông tin')).toBeVisible()
  await expect(name).toHaveValue('Phạm Văn Tên')
  await expect(save).toBeDisabled()
})

test('a full card number never leaves the page', async ({ page }) => {
  await newCustomerPage(page)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Sửa Thẻ Visa/Mastercard' }).click()
  await page.getByRole('dialog').getByLabel('Tài khoản').fill('4111 1111 1111 9876')
  const request = page.waitForRequest((item) => item.method() === 'PUT')
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  expect((await request).postData()).not.toContain('4111')
  await expect(page.getByText('Visa - **** 9876')).toBeVisible()
})

test('theme and notification choices stay on this device', async ({ page }) => {
  const { token } = await newCustomerPage(page)
  await api('/reminders', token, { title: 'Thay lõi lọc', dueDate: dayFromNow(1) })
  await page.goto('/profile')
  await expect(page.getByRole('button', { name: 'Thông báo, 1 chưa đọc' })).toBeVisible()
  await page.getByRole('checkbox', { name: /Bảo trì thiết bị/ }).uncheck()
  await expect(page.getByRole('button', { name: 'Thông báo', exact: true })).toBeVisible()
  await page.getByRole('radio', { name: 'Tối' }).check()
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.getByRole('checkbox', { name: /Bảo trì thiết bị/ })).not.toBeChecked()

  await page.getByRole('checkbox', { name: /Bảo trì thiết bị/ }).check()
  await page.getByRole('button', { name: 'Thông báo, 1 chưa đọc' }).click()
  await page.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Thông báo', exact: true })).toBeVisible()
})
