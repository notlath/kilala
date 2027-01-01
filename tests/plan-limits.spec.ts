import { expect, test, type Page, type Route } from '@playwright/test'
import { denyNextWrite, openInsights } from './journey'

const settings = (page: Page) => page.getByRole('button', { name: 'Settings', exact: true })
async function enable(page: Page) {
  await openInsights(page, [['life.hobbies', { type: 'list', entries: ['Walking'] }, 'confirmed']])
  await settings(page).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).click()
  await page.keyboard.press('Escape')
}
async function send(page: Page) {
  await page.getByRole('button', { name: 'Make an AI plan' }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
}

test('anonymous IDs rotate daily, approval IDs are unique and device rejection reports only IDs', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-01T23:59:00Z'))
  const calls: Record<string, string>[] = []
  await page.route('**/api/plan', route => {
    const request = route.request()
    calls.push(request.headers())
    if (request.headers()['x-plan-refund']) {
      expect(request.postData()).toBeNull()
      return route.fulfill({ json: { refunded: true } })
    }
    return route.fulfill({ headers: { 'x-plan-request': request.headers()['x-plan-request'] }, json: { plan: {} } })
  })
  await enable(page)
  await send(page)
  await expect.poll(() => calls.length).toBe(2)
  expect(calls[0]['x-plan-guest']).toMatch(/^[a-f0-9-]{36}$/)
  expect(calls[1]['x-plan-request']).toBe(calls[0]['x-plan-request'])
  expect(calls[1]['x-plan-guest']).toBe(calls[0]['x-plan-guest'])
  await send(page)
  await expect.poll(() => calls.length).toBe(4)
  expect(calls[2]['x-plan-request']).not.toBe(calls[0]['x-plan-request'])
  expect(calls[2]['x-plan-guest']).toBe(calls[0]['x-plan-guest'])
  await page.clock.setFixedTime(new Date('2026-06-02T00:00:00Z'))
  await send(page)
  await expect.poll(() => calls.length).toBe(6)
  expect(calls[4]['x-plan-guest']).not.toBe(calls[0]['x-plan-guest'])
  await settings(page).click()
  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  await enable(page)
  await send(page)
  await expect.poll(() => calls.length).toBe(8)
  expect(calls[6]['x-plan-guest']).not.toBe(calls[4]['x-plan-guest'])
})

for (const fil of [false, true]) {
  test(`distinct ${fil ? 'Taglish' : 'English'} failures include the local reset time`, async ({ page, context }) => {
    await page.clock.setFixedTime(new Date('2026-06-01T23:59:00Z'))
    await enable(page)
    if (fil) {
      await settings(page).click()
      await page.getByRole('radio', { name: 'Taglish' }).click()
      await page.keyboard.press('Escape')
    }
    let error = ''
    await page.route('**/api/plan', route => route.fulfill({ status: 429, json: { error } }))
    const reset = await page.evaluate(locale => new Date('2026-06-02T00:00Z')
      .toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }), fil ? 'fil' : 'en')
    const ask = async () => {
      await page.getByRole('button', { name: fil ? 'Gumawa ng AI plan' : 'Make an AI plan' }).click()
      await page.getByRole('button', { name: fil ? 'Ipadala' : 'Send', exact: true }).click()
    }
    for (const [code, en, taglish] of [
      ['guest', 'three plans', 'tatlong plano'],
      ['limit', 'daily AI limit', 'daily AI limit'],
      ['rapid', 'Wait 15 seconds', 'Maghintay ng 15 segundo'],
      ['timeout', 'No plan after 15 seconds', 'Wala pang plano'],
      ['failed', 'Couldn’t make a plan.', 'Hindi nakagawa'],
      ['rejected', 'passed the checks', 'Hindi pumasa'],
      ['off', 'unavailable', 'Hindi available'],
    ]) {
      error = code
      await ask()
      const status = page.getByRole('status').filter({ hasText: fil ? taglish : en })
      await expect(status).toBeVisible()
      if (code === 'guest' || code === 'limit') await expect(status).toContainText(reset)
    }
    await page.unroute('**/api/plan')
    await page.route('**/api/plan', route => {
      const headers = route.request().headers()
      return headers['x-plan-refund']
        ? route.fulfill({ status: 400, json: { error: 'invalid' } })
        : route.fulfill({ headers: { 'x-plan-request': headers['x-plan-request'] }, json: { plan: {} } })
    })
    await ask()
    await expect(page.getByText(fil ? 'Hindi naibalik ang allowance mo.' : 'We couldn’t restore your allowance.')).toBeVisible()
    await page.unroute('**/api/plan')
    await context.setOffline(true)
    await ask()
    await expect(page.getByText(fil ? 'Kailangan mong mag-online' : 'You need a connection')).toBeVisible()
  })
}

test('a temporary session keeps its anonymous ID in memory and drops it when it ends', async ({ page }) => {
  const guests: string[] = []
  await page.route('**/api/plan', route => {
    guests.push(route.request().headers()['x-plan-guest'])
    return route.fulfill({ status: 502, json: { error: 'failed' } })
  })
  const stored = () => page.evaluate(async () => {
    const { request, transact } = await import('/src/store/database.ts')
    return transact(['settings'], 'readonly', async tx => (await request(tx.objectStore('settings').get('allowance')))?.value.id ?? null)
  })
  await enable(page)
  await page.evaluate(denyNextWrite)
  await page.getByRole('combobox', { name: 'Budget for this plan' }).click()
  await page.getByRole('option', { name: 'Free', exact: true }).click()
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  for (const count of [1, 2]) {
    await send(page)
    await expect.poll(() => guests.length).toBe(count)
    await expect(page.getByText('Couldn’t make a plan.')).toBeVisible()
  }
  expect(guests[1]).toBe(guests[0])
  expect(await stored()).toBeNull()
  await settings(page).click()
  await page.getByRole('button', { name: 'End temporary session' }).click()
  await page.getByRole('button', { name: 'Clear this session' }).click()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await settings(page).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).click()
  await page.keyboard.press('Escape')
  await send(page)
  await expect.poll(() => guests.length).toBe(3)
  expect(guests[2]).not.toBe(guests[0])
  expect(await stored()).toBe(guests[2])
})

test('cancelling while a device rejection is reported still returns the allowance', async ({ page }) => {
  let refund: Route | undefined
  await page.route('**/api/plan', route => {
    const headers = route.request().headers()
    if (headers['x-plan-refund']) {
      refund = route
      return
    }
    return route.fulfill({ headers: { 'x-plan-request': headers['x-plan-request'] }, json: { plan: {} } })
  })
  await enable(page)
  await send(page)
  await expect.poll(() => !!refund).toBe(true)
  const finished = page.waitForEvent('requestfinished', { predicate: request => !!request.headers()['x-plan-refund'], timeout: 5000 })
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await refund!.fulfill({ json: { refunded: true } })
  await finished
  await expect(page.getByText('Request cancelled.')).toBeVisible()
})
