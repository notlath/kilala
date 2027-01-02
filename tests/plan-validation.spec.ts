import { expect, test } from '@playwright/test'
import { openInsights } from './journey'

test('a private exclusion rejects the entire reply before display and retry requires approval', async ({ page }) => {
  const sent: unknown[] = []
  await page.route('**/api/plan', route => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: { model: 'fake-one', promptVersion: 1, plan: {
      introduction: sent.length === 1 ? 'Rejected introduction' : 'A quiet walk.',
      steps: ['Choose a route.', 'Walk.', 'Head back.'].map(text => ({ text, minutes: 15 })),
      prepare: ['Shoes'], personalTouch: 'Find a shady path.', backup: sent.length === 1 ? 'Pag-usapan ang sahod.' : 'Rest.',
    } } })
  })
  await openInsights(page, [
    ['life.hobbies', { type: 'list', entries: ['Walking'] }, 'confirmed'],
    ['comm.uncomfortable', { type: 'list', entries: ['Salary'] }, 'guess'],
    ['habit.boundaries', { type: 'list', entries: ['No photos'] }, 'observed'],
  ])
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).click()
  await page.keyboard.press('Escape')
  const action = page.getByRole('button', { name: 'Make an AI plan' })
  const send = page.getByRole('button', { name: 'Send', exact: true })
  await action.click()
  await expect(page.getByRole('dialog')).not.toContainText(/Salary|No photos/)
  await page.evaluate(() => {
    new MutationObserver(records => {
      if (records.some(record => [...record.addedNodes].some(node => /Rejected introduction|sahod/.test(node.textContent ?? '')))) {
        document.body.dataset.rejected = 'shown'
      }
    }).observe(document.body, { subtree: true, childList: true })
  })
  await send.click()
  await expect(page.getByRole('status').filter({ hasText: 'Couldn’t make' })).toBeVisible()
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await action.click()
  await expect(send).toBeVisible()
  expect(sent).toHaveLength(1)
  expect(JSON.stringify(sent)).not.toMatch(/Salary|No photos|boundaries|uncomfortable/)
  await send.click()
  await expect(page.getByText('A quiet walk.')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Written by AI' })).toContainText('uncomfortable topics')
  await expect(page.locator('body')).not.toHaveAttribute('data-rejected', 'shown')
  expect(sent).toHaveLength(2)
})
