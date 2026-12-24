import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Runs against the demo build, which has no server to talk to.

const enter = async (page: Page, role: string) => {
  await page.goto('/')
  await page.getByRole('region', { name: /Xem thử ngay/ }).getByRole('button', { name: new RegExp(role) }).click()
  await expect(page.getByRole('complementary', { name: 'Bản demo' })).toBeVisible()
}
const role = (page: Page, name: string) => page.getByRole('group', { name: 'Vai đang xem' }).getByRole('button', { name })

test('the demo opens on a visit in progress without calling any server', async ({ page }) => {
  const calls: string[] = []
  page.on('request', (request) => {
    if (['fetch', 'xhr'].includes(request.resourceType())) calls.push(request.url())
  })
  await enter(page, 'Khách hàng')
  await page.goto('/bookings/BK-24061')
  await expect(page.locator('[aria-current=step]')).toContainText('Đang di chuyển')
  await expect(page.getByRole('region', { name: 'Bản đồ vị trí kỹ thuật viên' })).toBeVisible()

  await page.goto('/bookings/BK-23106')
  await expect(page.getByRole('img', { name: 'Sau khi làm' })).toBeVisible()
  await page.goto('/payments')
  await expect(page.getByRole('button', { name: /^Biên nhận/ })).toHaveCount(8)
  expect(calls).toEqual([])
})

test('what one role does shows up for the other, until the data is reset', async ({ page }) => {
  await enter(page, 'Kỹ thuật viên')
  await page.getByRole('link', { name: 'Mở công việc' }).click()
  await page.getByRole('button', { name: /Đã đến nơi/ }).click()
  await expect(page.getByRole('button', { name: 'Hoàn thành công việc' })).toBeVisible()

  await role(page, 'Khách hàng').click()
  await expect(role(page, 'Khách hàng')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/3121\/$/)
  await page.goto('/bookings/BK-24061')
  await expect(page.locator('[aria-current=step]')).toContainText('Đang thực hiện')

  await page.getByRole('button', { name: 'Làm mới dữ liệu' }).click()
  await expect(page.locator('[aria-current=step]')).toContainText('Đang di chuyển')
})

test('two tabs share the same demo data', async ({ page, context }) => {
  await enter(page, 'Khách hàng')
  const other = await context.newPage()
  await other.goto('/profile')
  await other.getByLabel('Số điện thoại').fill('0909 777 888')
  await other.getByRole('button', { name: /^Lưu/ }).click()
  await expect(other.getByText(/Đã lưu/).first()).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByLabel('Số điện thoại')).toHaveValue('0909 777 888')
})

for (const theme of ['light', 'dark']) {
  test(`the demo entry and bar are accessible in ${theme} mode`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('homecare_theme', value), theme)
    const check = async () => {
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        expect(violations.map((item) => `${item.id}: ${item.nodes.map((node) => node.html).join(' | ')}`)).toEqual([])
        if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/demo-${new URL(page.url()).pathname.slice(1) || 'home'}-${theme}-${width}.png` })
      }
    }
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Xem thử ngay, không cần tài khoản' })).toBeVisible()
    await check()
    await enter(page, 'Khách hàng')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('.animate-pulse')).toHaveCount(0)
    await check()
  })
}

test('switching roles from an open page leads to that role', async ({ page }) => {
  await enter(page, 'Khách hàng')
  await page.goto('/services')
  await role(page, 'Quản trị').click()
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible()
  await role(page, 'Kỹ thuật viên').click()
  await expect(page.getByRole('heading', { name: 'Công việc', level: 1 })).toBeVisible()
})
