import { expect, test } from '@playwright/test'
import { onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production, viewport: { width: 320, height: 800 } })

for (const language of ['English', 'Taglish']) {
  test(`navigation and subject controls fit 320px with double text size in ${language}`, async ({ page }) => {
    await onboard(page)
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('tab', { name: 'Discover' }).click()
    await expect(page.getByRole('radio', { name: 'My Partner' })).toBeVisible()
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('radio', { name: language }).click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('radio', { name: language === 'English' ? 'My Partner' : 'Partner ko' })).toBeVisible()
    for (const tab of await page.getByRole('tab').all()) {
      const size = await tab.boundingBox()
      expect.soft(size?.width).toBeGreaterThanOrEqual(44)
      expect.soft(size?.height).toBeGreaterThanOrEqual(44)
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const controls = page.getByRole('tab').or(page.getByRole('radio'))
    await expect(controls).toHaveCount(6)
    for (const control of await controls.all()) await expect(control).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
}
