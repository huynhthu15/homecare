import { expect, test } from '@playwright/test'
import { customers, signIn, technician } from './helpers'

test('visitors return to the page they asked for after signing in', async ({ page }) => {
  await page.goto('/bookings?view=finished')
  await expect(page).toHaveURL(/login/)
  await page.getByLabel('Email hoặc mã kỹ thuật viên').fill(customers.linh)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('sai-mat-khau')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('alert')).toContainText('Email hoặc mật khẩu không đúng')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).toHaveURL(/bookings\?view=finished/)
})

test('signing out does not hand the last page to the next person', async ({ page }) => {
  await signIn(page, customers.khang)
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(page).toHaveURL(/login/)
  await page.getByLabel('Email hoặc mã kỹ thuật viên').fill(customers.linh)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('each role stays in its own area', async ({ page }) => {
  await signIn(page, technician)
  await expect(page).toHaveURL(/\/tech$/)
  await page.goto('/devices')
  await expect(page).toHaveURL(/\/tech$/)
})

test('quick search opens with the keyboard and ignores accents', async ({ page }) => {
  await signIn(page, customers.linh)
  await page.keyboard.press('Control+k')
  await page.keyboard.type('sua may giat')
  await expect(page.getByRole('option')).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/book\?service=repair-washer/)
  await expect(page.getByRole('heading', { name: 'Chi tiết' })).toBeVisible()

  await page.keyboard.press('Control+k')
  await page.keyboard.type('ve sinh bep')
  await page.keyboard.press('Enter')
  await expect(page).not.toHaveURL(/repair-washer/)
  await expect(page.getByLabel('Khu vực')).toHaveCount(0)
  await page.getByRole('button', { name: 'Làm lại' }).click()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
})

test('a reminder leads to a maintenance booking without paying first', async ({ page }) => {
  await signIn(page, customers.linh)
  await page.goto('/book?reminder=RM-LINH-001')
  await expect(page.getByText('Đặt lịch cho thiết bị Máy lạnh phòng ngủ')).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await page.getByRole('radio', { name: /Ngày mai/ }).check()
  await page.getByRole('radio', { name: '18:00' }).check()
  await page.getByRole('radio', { name: /Phạm Quốc Việt/ }).check()
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await page.getByRole('button', { name: 'Xác nhận đặt lịch' }).click()
  await expect(page).toHaveURL(/\/bookings\/BK-/)
  await expect(page.getByText('Chờ nhận việc')).toBeVisible()
})

test('devices, receipts and profile can be managed', async ({ page }) => {
  await signIn(page, customers.linh)
  await page.goto('/devices')
  await page.getByRole('button', { name: 'Thêm thiết bị' }).click()
  await page.getByLabel('Tên thiết bị').fill('Quạt trần')
  await page.getByLabel('Thương hiệu').fill('Panasonic')
  await page.getByLabel('Phòng', { exact: true }).fill('Phòng khách')
  await page.getByRole('button', { name: 'Lưu thiết bị' }).click()
  await page.getByRole('button', { name: 'Chi tiết Quạt trần' }).click()
  await page.getByRole('button', { name: 'Thêm nhắc việc' }).click()
  await page.getByRole('button', { name: 'Lưu nhắc việc' }).click()
  await expect(page.getByRole('dialog').getByText('Bảo trì định kỳ')).toBeVisible()

  await page.goto('/payments')
  await page.getByRole('button', { name: /Biên nhận Bảo trì tủ lạnh/ }).click()
  await expect(page.getByRole('dialog')).toContainText('TXN-24071')

  await page.goto('/profile')
  await page.getByLabel('Số điện thoại').fill('0911 222 333')
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(page.getByText('Đã lưu thông tin')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Số điện thoại')).toHaveValue('0911 222 333')
})
