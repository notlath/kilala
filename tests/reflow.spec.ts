import { expect, test } from '@playwright/test'
import { onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production, viewport: { width: 320, height: 800 } })

test('navigation and subject controls fit a 320px screen with double text size', async ({ page }) => {
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByRole('radio', { name: 'My Partner' })).toBeVisible()
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  const controls = page.getByRole('tab').or(page.getByRole('radio'))
  await expect(controls).toHaveCount(6)
  for (const control of await controls.all()) await expect(control).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
