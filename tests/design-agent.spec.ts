import { denyNextWrite } from './journey'
import { expect, test } from '@playwright/test'

test('the UI SDK agent onboards a real guest and corrects a guess', async ({ page }) => {
  await page.goto('/tests/design-agent.html')
  await expect(page.locator('#result')).not.toHaveText('Testing…')
  await expect(page.locator('#result')).toHaveText('PASS')
})

test('the UI SDK agent finds both recovery actions and retries the draft', async ({ page }) => {
  await page.addInitScript(denyNextWrite)
  await page.goto('/tests/design-agent.html?retry')
  await expect(page.locator('#result')).toHaveText('PASS')
})

test('the UI SDK agent finds Cancel and confirms deletion', async ({ page }) => {
  await page.goto('/tests/design-agent.html?erase')
  await expect(page.locator('#result')).toHaveText('PASS')
})
