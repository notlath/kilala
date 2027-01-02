import { expect, test, type Page } from '@playwright/test'
import { denyNextWrite, openInsights } from './journey'

async function enable(page: Page) {
  await openInsights(page, [['life.hobbies', { type: 'list', entries: ['Walking'] }, 'confirmed']])
  await toggle(page)
  await expect(page.getByRole('button', { name: /Make an AI plan/ })).toBeVisible()
}

async function toggle(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function editAnswer(page: Page, save = 'Save answer') {
  await page.getByRole('article').filter({ hasText: 'Stroll around' }).getByRole('button', { name: 'Edit answer' }).click()
  await page.getByLabel('Note').fill('New note')
  await page.getByRole('button', { name: save }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function addToAskList(page: Page) {
  await page.evaluate(async () => {
    const { loadGuest, saveFlag } = await import('/src/store/index.ts')
    const result = await loadGuest()
    if (result.status !== 'loaded' || !result.guest) throw Error(result.status)
    await saveFlag(result.guest.partner, 'life.hobbies', true)
  })
}

function countRequests(page: Page) {
  const sent: string[] = []
  page.on('request', request => { if (request.url().endsWith('/api/plan')) sent.push(request.postData() ?? '') })
  return sent
}

async function startTemporary(page: Page) {
  await page.evaluate(denyNextWrite)
  await page.getByRole('combobox', { name: 'Budget for this plan' }).click()
  await page.getByRole('option', { name: 'Free', exact: true }).click()
  await page.getByRole('button', { name: 'Use temporary session' }).click()
}

const status = (page: Page) => page.locator('.ai-plan [role=status]')

for (const [change, run] of [['turning AI plans off', toggle], ['changing a used answer', (page: Page) => editAnswer(page)]] as const) {
  test(`${change} in another tab stops a send even without tab notifications`, async ({ page, context }) => {
    await context.addInitScript(() => { Object.defineProperty(window, 'BroadcastChannel', { value: undefined }) })
    await enable(page)
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('tab', { name: 'Insights' }).click()
    await expect(other.getByRole('button', { name: /Make an AI plan/ })).toBeVisible()
    const sent = countRequests(page)
    await page.getByRole('button', { name: /Make an AI plan/ }).click()
    await run(other)
    await page.getByRole('button', { name: 'Send', exact: true }).click()
    await expect(status(page)).toContainText('Request cancelled.')
    await expect(page.getByRole('button', { name: /Make an AI plan/ })).toHaveCount(change === 'turning AI plans off' ? 0 : 1)
    await expect(status(page)).toContainText('Request cancelled.')
    expect(sent).toEqual([])
    if (change === 'turning AI plans off') return
    // The refreshed card can be reviewed and sent again.
    await page.getByRole('button', { name: /Make an AI plan/ }).click()
    await page.getByRole('button', { name: 'Send', exact: true }).click()
    await expect(page.getByText('Make time for each other.')).toBeVisible()
    expect(sent).toHaveLength(1)
  })
}

test('an unrelated change in another tab does not stop a send', async ({ page, context }) => {
  await context.addInitScript(() => { Object.defineProperty(window, 'BroadcastChannel', { value: undefined }) })
  await enable(page)
  const other = await context.newPage()
  await other.goto('/')
  await addToAskList(other)
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.getByText('Make time for each other.')).toBeVisible()
})

test('a temporary session rechecks its own setting and answers, not the saved ones', async ({ page }) => {
  await enable(page)
  await startTemporary(page)
  const sent = countRequests(page)
  await editAnswer(page, 'Use in this tab')
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.getByText('Make time for each other.')).toBeVisible()
  expect(sent).toHaveLength(1)

  // Hold the next request open, then turn AI plans off in this session.
  await page.route('**/api/plan', () => {})
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(status(page)).toContainText('Writing your plan…')
  await toggle(page)
  await expect(status(page)).toContainText('Request cancelled.')
  await expect(page.getByRole('button', { name: /Make an AI plan/ })).toHaveCount(0)
})

for (const temporary of [false, true]) {
  test(`saving a plan${temporary ? ' in a temporary session' : ''} keeps the live region and focus`, async ({ page }) => {
    await enable(page)
    if (temporary) await startTemporary(page)
    await status(page).evaluate(node => { node.dataset.kept = 'yes' })
    const action = page.getByRole('button', { name: /Make an AI plan/ })
    await action.press('Enter')
    await page.getByRole('button', { name: 'Send', exact: true }).press('Enter')
    await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
    await expect(status(page)).toContainText('Written by AI')
    await expect(status(page)).toHaveAttribute('data-kept', 'yes')
    await expect(action).toBeFocused()
    await page.getByRole('button', { name: /Delete plan/ }).press('Enter')
    await expect(page.getByText('Make time for each other.')).toHaveCount(0)
    await expect(action).toBeFocused()
  })
}

test('cancelling and a successful save retry return focus to the plan button', async ({ page }) => {
  await enable(page)
  const action = page.getByRole('button', { name: /Make an AI plan/ })
  await page.route('**/api/plan', () => {})
  await action.press('Enter')
  await page.getByRole('button', { name: 'Send', exact: true }).press('Enter')
  await page.getByRole('button', { name: 'Cancel', exact: true }).press('Enter')
  await expect(status(page)).toContainText('Request cancelled.')
  await expect(action).toBeFocused()
  await page.unroute('**/api/plan')
  await status(page).evaluate(node => { node.dataset.kept = 'yes' })
  await page.evaluate(denyNextWrite, 'plans')
  await action.press('Enter')
  await page.getByRole('button', { name: 'Send', exact: true }).press('Enter')
  await page.getByRole('button', { name: /Retry saving/ }).press('Enter')
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
  await expect(status(page)).toHaveAttribute('data-kept', 'yes')
  await expect(action).toBeFocused()
})

test('a Taglish plan shows its minutes in Taglish', async ({ page }) => {
  await enable(page)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Gumawa ng AI plan/ }).click()
  await page.getByRole('button', { name: 'Ipadala', exact: true }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Pumili ng oras.' })).toHaveText('15 minuto · Pumili ng oras.')
})
