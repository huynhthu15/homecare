import { expect, test } from '@playwright/test'
import { customers, newCustomerPage, signIn, technician } from './helpers'

test('a new customer registers and finds a helpful empty app', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Đăng ký' }).click()
  await page.getByLabel('Họ và tên').fill('Lê Thị Mới')
  await page.getByLabel('Email').fill(`${crypto.randomUUID()}@example.com`)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(page.getByRole('alert')).toContainText('ít nhất 6 ký tự')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()

  await expect(page.getByRole('heading', { name: 'Chào Mới' })).toBeVisible()
  await expect(page.getByText('Mọi thứ đều ổn')).toBeVisible()
  await expect(page.getByText('Chưa có lịch hẹn')).toBeVisible()
  await page.goto('/bookings')
  await expect(page.getByText('Không có lịch hẹn đang xử lý')).toBeVisible()
  await page.goto('/devices')
  await expect(page.getByText('Chưa có thiết bị nào')).toBeVisible()
  await page.goto('/payments')
  await expect(page.getByText('Bạn đã thanh toán hết')).toBeVisible()
  await expect(page.getByText('Chưa có giao dịch')).toBeVisible()
  await page.getByRole('button', { name: 'Thông báo' }).click()
  await expect(page.getByText('Chưa có thông báo')).toBeVisible()
})

test('an email can only be registered once', async ({ page }) => {
  await page.goto('/register')
  await page.getByLabel('Họ và tên').fill('Trùng')
  await page.getByLabel('Email').fill(customers.linh)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(page.getByRole('alert')).toContainText('Email đã được đăng ký')
})

test('the login page shows the password on request and explains how to recover it', async ({ page }) => {
  await page.goto('/login')
  const password = page.getByLabel('Mật khẩu', { exact: true })
  await password.fill('bi-mat')
  await page.getByRole('button', { name: 'Hiện mật khẩu' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Ẩn mật khẩu' }).click()
  await expect(password).toHaveAttribute('type', 'password')

  await page.getByRole('button', { name: 'Quên mật khẩu?' }).click()
  await expect(page.getByRole('dialog')).toContainText('liên hệ bộ phận hỗ trợ')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a session the server no longer knows ends at the login page', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(() => {
    const token = btoa(JSON.stringify({ userId: 'USR-GONE', email: 'gone@example.com' }))
    localStorage.setItem('homecare_session', JSON.stringify({ role: 'customer', token, id: 'USR-GONE', name: 'Cũ' }))
  })
  await page.goto('/bookings')
  await expect(page).toHaveURL(/login/)
  await signIn(page, customers.linh)
})

test('signing out in one tab signs out the others', async ({ page, context }) => {
  await newCustomerPage(page)
  const other = await context.newPage()
  await other.goto('/devices')
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(other).toHaveURL(/login/)
})

test('unknown addresses lead back to the right home page', async ({ page }) => {
  await signIn(page, technician)
  await page.goto('/khong-co')
  await expect(page.getByText('Không tìm thấy trang này')).toBeVisible()
  await page.getByRole('link', { name: 'Về trang chủ' }).click()
  await expect(page).toHaveURL(/\/tech$/)
  await page.goto('/tech/jobs/HC-KHONG-CO')
  await expect(page.getByText('Không tìm thấy công việc')).toBeVisible()
})
