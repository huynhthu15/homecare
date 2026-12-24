import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { admin, customers, signIn, technician } from './helpers'

const areas = [
  { name: 'guest', user: null, paths: ['/', '/services', '/services/repair-fridge', '/technicians', '/technicians/TECH-088', '/help', '/login', '/register'] },
  {
    name: 'customer',
    user: customers.khang,
    paths: ['/', '/book', '/book?service=repair-electric', '/bookings', '/bookings/BK-24061', '/bookings/BK-23107', '/bookings/BK-23107/warranty', '/bookings/BK-24062/move', '/calendar', '/messages', '/messages/BK-24061'],
  },
  {
    name: 'customer account',
    user: customers.khang,
    paths: ['/devices', '/devices?device=DV-003', '/maintenance', '/payments', '/payments/BK-24062', '/spending', '/offers', '/notifications', '/profile', '/addresses', '/menu'],
  },
  { name: 'technician', user: technician, paths: ['/tech', '/tech/jobs/HC-24061', '/tech/jobs/HC-24083', '/tech/schedule', '/tech/messages', '/tech/messages/BK-24082', '/tech/income', '/tech/profile'] },
  { name: 'admin', user: admin, paths: ['/admin', '/admin/bookings', '/admin/bookings/BK-24072', '/admin/technicians', '/admin/customers', '/admin/services', '/admin/vouchers'] },
]
const widths = [375, 768, 1440]

async function check(page: Page, path: string, theme: string) {
  await page.goto(path)
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('.animate-pulse')).toHaveCount(0, { timeout: 15_000 })

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `${path} scrolls sideways at ${width}px`).toBeLessThanOrEqual(0)
    if (width !== 768) {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(violations.map((item) => `${item.id}: ${item.nodes.map((node) => node.html).join(' | ')}`), `${path} ${theme} ${width}px`).toEqual([])
    }
    if (process.env.SHOTS) {
      const file = path.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home'
      await page.screenshot({ path: `${process.env.SHOTS}/${file}-${theme}-${width}.png`, fullPage: true })
    }
  }
}

for (const { name, user, paths } of areas) {
  for (const theme of ['light', 'dark']) {
    test(`${name} pages are accessible and fit every width in ${theme} mode`, async ({ page }) => {
      test.setTimeout(120_000)
      await page.addInitScript((value) => localStorage.setItem('homecare_theme', value), theme)
      if (user) await signIn(page, user)
      for (const path of paths) await test.step(path, () => check(page, path, theme))
    })
  }
}
