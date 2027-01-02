import { expect, test, type Page } from '@playwright/test'
import { openInsights } from './journey'

// Runs in every browser project. Browsers differ in the Origin header they send, so nothing here may replace the request or its reply.
async function send(page: Page, topics: string[]) {
  await openInsights(page, [
    ['life.hobbies', { type: 'list', entries: ['Walking'] }, 'confirmed'],
    ['comm.uncomfortable', { type: 'list', entries: topics }, 'guess'],
  ])
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await page.keyboard.press('Escape')
  const replies: { refund: boolean; status: number }[] = []
  page.on('response', response => {
    if (response.url().endsWith('/api/plan')) {
      replies.push({ refund: response.request().headers()['x-plan-refund'] === '1', status: response.status() })
    }
  })
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  return replies
}

test('the Worker accepts a plan request from this browser', async ({ page }) => {
  const replies = await send(page, ['Salary'])
  await expect.poll(() => replies).toEqual([{ refund: false, status: 200 }])
  await expect(page.getByText('Make time for each other.')).toBeVisible()
})

test('the Worker accepts the refund of a reply this device rejects', async ({ page }) => {
  // The fake plan asks the guest to prepare "A question".
  const replies = await send(page, ['A question'])
  await expect.poll(() => replies).toEqual([{ refund: false, status: 200 }, { refund: true, status: 200 }])
  await expect(page.getByRole('status').filter({ hasText: 'passed the checks' })).toBeVisible()
})
