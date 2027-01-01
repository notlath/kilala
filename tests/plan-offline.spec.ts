import { expect, test, type Page } from '@playwright/test'
import { onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production })

async function create(page: Page, temporary = false) {
  if (temporary) {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => { throw new DOMException('Denied', 'SecurityError') }
    })
    await page.goto('/')
    await page.getByRole('button', { name: 'Use temporary session' }).click()
    await page.getByRole('button', { name: 'Start' }).click()
    await page.getByLabel('Nickname').fill('Mika')
    await page.getByRole('button', { name: 'Continue' }).click()
  } else await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await page.getByRole('button', { name: 'Start: Lifestyle and hobbies' }).click()
  await page.getByLabel('Your list').fill('Walking')
  await page.getByRole('radio', { name: 'They told me' }).check()
  await page.getByRole('button', { name: temporary ? 'Use in this tab' : 'Save answer' }).click()
  await page.getByRole('button', { name: 'All sections' }).click()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await page.keyboard.press('Escape')
  await page.route('**/api/plan', route => route.fulfill({ json: {
    model: 'fake-one', promptVersion: 1,
    plan: {
      introduction: 'Walk together.',
      steps: ['Pick a route.', 'Walk.', 'Head back.'].map(text => ({ text, minutes: 15 })),
      prepare: ['Shoes'], personalTouch: 'Find a shady path.', backup: 'Wait for cooler weather.',
    },
  } }))
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('Walk together.')).toBeVisible()
}

test('the offline shell reopens the saved plan and explains when a connection is needed', async ({ page, context }) => {
  await create(page)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText('Walk together.')).toBeVisible()
  await expect(page.getByText('You need a connection for a new plan.')).toBeVisible()
})

test('temporary plans stay in the tab and end on reload', async ({ page }) => {
  await create(page, true)
  await expect(page.getByText(/Plans disappear when you close/)).toBeVisible()
  await page.getByRole('tab', { name: 'Today' }).click()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText('Walk together.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Use temporary session' })).toBeVisible()
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
})
