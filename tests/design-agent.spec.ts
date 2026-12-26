import { denyNextWrite, expectAgentPass } from './journey'
import { test } from '@playwright/test'

test('the UI SDK agent onboards a real guest and corrects a guess', async ({ page }) => {
  await page.goto('/tests/design-agent.html')
  await expectAgentPass(page)
})

test('the UI SDK agent finds both recovery actions and retries the draft', async ({ page }) => {
  await page.addInitScript(denyNextWrite)
  await page.goto('/tests/design-agent.html?retry')
  await expectAgentPass(page)
})

test('the UI SDK agent finds Cancel and confirms deletion', async ({ page }) => {
  await page.goto('/tests/design-agent.html?erase')
  await expectAgentPass(page)
})
