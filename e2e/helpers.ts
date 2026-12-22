import { expect, type Page } from '@playwright/test'

export async function signIn(page: Page, identifier: string) {
  await page.goto('/login')
  await page.getByLabel('Email hoặc mã kỹ thuật viên').fill(identifier)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('123456')
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).not.toHaveURL(/login/)
}

export const customers = { khang: 'khang.nguyen@example.com', linh: 'linh.tran@example.com' }
export const technician = 'TECH-088'
