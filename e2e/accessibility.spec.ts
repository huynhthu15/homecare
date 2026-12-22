import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { customers, signIn, technician } from './helpers'

const areas = [
  { name: 'guest', user: null, paths: ['/login', '/register'] },
  {
    name: 'customer',
    user: customers.khang,
    paths: ['/', '/book', '/book?service=repair-electric', '/bookings', '/bookings/BK-24061', '/devices', '/devices?device=DV-002', '/payments', '/profile'],
  },
  { name: 'technician', user: technician, paths: ['/tech', '/tech/jobs/HC-2408', '/tech/jobs/HC-2415', '/tech/profile'] },
]
const widths = [375, 768, 1440]

async function check(page: Page, path: string, theme: string) {
  await page.goto(path)
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('.animate-pulse')).toHaveCount(0)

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
      await page.addInitScript((value) => localStorage.setItem('homecare_theme', value), theme)
      if (user) await signIn(page, user)
      for (const path of paths) await test.step(path, () => check(page, path, theme))
    })
  }
}
