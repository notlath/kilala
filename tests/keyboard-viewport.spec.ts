import { expect, test } from '@playwright/test'
import { onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production, viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' })

for (const language of ['English', 'Taglish']) {
  const fil = language === 'Taglish'
  for (const editor of ['dialog', 'section']) {
    test(`the focused note stays visible when the keyboard reduces the ${editor} viewport in ${language}`, async ({ page }) => {
      if (fil) {
        await page.goto('/')
        await page.getByRole('radio', { name: 'Taglish' }).click()
        await page.getByRole('button', { name: 'Magsimula' }).click()
        await page.getByLabel('Nickname').fill('Mika')
        await page.getByRole('button', { name: 'Magpatuloy' }).click()
      } else await onboard(page)
      if (editor === 'section') {
        await page.getByRole('button', { name: fil ? 'Kanselahin' : 'Cancel' }).click()
        await page.getByRole('tab', { name: 'Discover' }).click()
        await page.getByRole('button', { name: fil ? 'Simulan: Emosyonal na pangangailangan' : 'Start: Emotional needs' }).click()
      }
      const note = page.getByLabel('Note')
      await page.getByRole('radio', { name: fil ? 'Sinabi niya sa akin' : 'They told me' }).press('Space')
      await page.keyboard.press('Tab')
      await expect(note).toBeFocused()
      await page.keyboard.type('Sample')
      await page.setViewportSize({ width: 390, height: 320 })
      await expect(note).toBeInViewport({ ratio: 1 })
      await expect(note).toBeFocused()
      await expect(note).toHaveValue('Sample')
    })
  }
}
