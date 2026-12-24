import { expect, test } from '@playwright/test'
import { onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production, viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' })

for (const editor of ['dialog', 'section']) {
  test(`the focused note stays visible when the keyboard reduces the ${editor} viewport`, async ({ page }) => {
    await onboard(page)
    if (editor === 'section') {
      await page.getByRole('button', { name: 'Cancel' }).click()
      await page.getByRole('tab', { name: 'Discover' }).click()
      await page.getByRole('button', { name: 'Start: Emotional needs' }).click()
    }
    const note = page.getByLabel('Note')
    await page.getByRole('radio', { name: 'They told me' }).press('Space')
    await page.keyboard.press('Tab')
    await expect(note).toBeFocused()
    await page.keyboard.type('Sample')
    await page.setViewportSize({ width: 390, height: 320 })
    await expect(note).toBeInViewport({ ratio: 1 })
    await expect(note).toBeFocused()
    await expect(note).toHaveValue('Sample')
  })
}
