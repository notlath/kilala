import { expect, test } from '@playwright/test'

test('the UI SDK agent onboards a real guest and corrects a guess', async ({ page }) => {
  await page.goto('/tests/design-agent.html')
  await expect(page.locator('#result')).not.toHaveText('Testing…')
  await expect(page.locator('#result')).toHaveText('PASS')
})
