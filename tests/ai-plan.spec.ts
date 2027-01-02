import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page, type Route } from '@playwright/test'
import { openInsights } from './journey'

const plan = {
  introduction: 'Walk together.',
  steps: ['Pick a route.', 'Walk.', 'Head back.'].map(text => ({ text, minutes: 15 })),
  prepare: ['Shoes'], personalTouch: 'Find a shady path.', backup: '<b>Wait for cooler weather.</b>',
}
const action = (page: Page) => page.getByRole('button', { name: 'Make an AI plan' })
const settings = (page: Page) => page.getByRole('button', { name: 'Settings', exact: true })
const toggle = (page: Page) => page.getByRole('checkbox', { name: 'AI plans' })
async function enable(page: Page) {
  await openInsights(page, [
    ['life.hobbies', { type: 'list', entries: ['Walking', 'Drawing', 'Mika alone'] }, 'confirmed'],
    ['food.cuisines', { type: 'multi', options: ['thai'] }, 'confirmed'],
    ['gift.wishes', { type: 'list', entries: ['Film camera'] }, 'confirmed'],
    ['life.wantToTry', { type: 'list', entries: ['Freediving'] }, 'confirmed'],
  ])
  await turnOn(page)
}

async function turnOn(page: Page) {
  await expect(action(page)).toHaveCount(0)
  await settings(page).press('Enter')
  await expect(toggle(page)).not.toBeChecked()
  await toggle(page).press('Space')
  await page.keyboard.press('Escape')
  await expect(action(page)).toHaveCount(1)
}

test('keyboard approval sends only the selected details once and preserves the suggestion at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const sent: unknown[] = []
  await page.route('**/api/plan', route => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: { plan, model: 'fake-one', promptVersion: 1 } })
  })
  await enable(page)
  await action(page).press('Enter')
  const review = page.getByRole('dialog')
  await expect(review).toContainText('Cloudflare')
  await expect(review).toContainText('up to two')
  await expect(review).not.toContainText('Mika')
  await expect(review).toContainText('Drawing')
  await review.getByRole('button', { name: 'Keep original suggestion' }).press('Enter')
  await expect(action(page)).toBeFocused()
  expect(sent).toEqual([])
  await action(page).press('Enter')
  await review.getByRole('checkbox', { name: 'Drawing' }).press('Space')
  expect(await review.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await review.getByRole('button', { name: 'Send' }).press('Enter')
  await expect(page.getByText(plan.backup)).toBeVisible()
  expect(sent).toEqual([{
    language: 'en',
    idea: {
      title: 'Take a late-afternoon walk',
      body: 'Stroll around a nearby park, plaza, or quiet neighborhood as the sun cools down. Keep phones away and talk at an easy pace.',
      budget: 'free', time: 'oneHour', setting: 'outside',
    },
    answers: [{ questionId: 'life.hobbies', entries: ['Walking'] }],
  }])
  const card = page.getByRole('article').filter({ hasText: plan.introduction })
  await expect(card).toContainText('Written by AI')
  await expect(card).toContainText('Free')
  await expect(card).toContainText('They told me')
  await expect(card).toContainText('Stroll around')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('Taglish approval can omit every answer and runs through the local Worker', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await enable(page)
  await settings(page).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Gumawa ng AI plan' }).click()
  const review = page.getByRole('dialog')
  await expect(review).toContainText('Hanggang dalawang AI model')
  for (const name of ['Walking', 'Drawing']) await review.getByRole('checkbox', { name }).press('Space')
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  expect(await review.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  const posted = page.waitForRequest('**/api/plan')
  await review.getByRole('button', { name: 'Ipadala' }).press('Enter')
  expect((await posted).postDataJSON()).toMatchObject({ language: 'fil', answers: [], idea: { title: 'Maglakad-lakad sa hapon' } })
  await expect(page.getByRole('status').filter({ hasText: 'AI ang sumulat' })).toBeVisible()
  await expect(page.getByText('Magplano ng oras na magkasama.')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('a malformed response leaves the suggestion usable and retry needs fresh approval', async ({ page }) => {
  let calls = 0
  await page.route('**/api/plan', route => {
    calls++
    return route.fulfill({ json: { plan: { ...plan, steps: [] } } })
  })
  await enable(page)
  await action(page).click()
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Couldn’t make' })).toBeVisible()
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await action(page).click()
  await page.keyboard.press('Escape')
  expect(calls).toBe(1)
})

for (const stop of ['off', 'cancel', 'timeout', 'erase']) {
  test(`${stop} aborts the pending plan and ignores a late reply`, async ({ page }) => {
    await enable(page)
    await page.clock.install()
    const failed = page.waitForEvent('requestfailed', request => request.url().endsWith('/api/plan'))
    const route = new Promise<Route>(resolve => {
      void page.route('**/api/plan', request => resolve(request))
    })
    await action(page).click()
    await page.getByRole('button', { name: 'Send' }).click()
    const held = await route
    await expect(page.getByRole('status').filter({ hasText: 'Writing' })).toBeVisible()
    if (stop === 'erase') {
      await settings(page).click()
      await page.getByRole('button', { name: 'Delete all data' }).click()
      await page.getByRole('button', { name: 'Delete permanently' }).click()
      await page.getByRole('button', { name: 'Start' }).click()
      await page.getByLabel('Nickname').fill('New partner')
      await page.getByRole('button', { name: 'Continue' }).click()
      await page.getByRole('button', { name: 'Close editor' }).click()
      await settings(page).click()
      await expect(toggle(page)).not.toBeChecked()
    } else if (stop === 'off') {
      await settings(page).click()
      await toggle(page).press('Space')
      await page.keyboard.press('Escape')
      await expect(action(page)).toHaveCount(0)
    } else if (stop === 'cancel') {
      await page.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(page.getByText('Request cancelled.')).toBeVisible()
    } else {
      await page.clock.fastForward(15000)
      await expect(page.getByText(/No plan after 15 seconds/)).toBeVisible()
    }
    await failed
    await held.fulfill({ json: { plan, model: 'fake-one', promptVersion: 1 } })
    await expect(page.getByText(plan.introduction)).toHaveCount(0)
    if (stop !== 'erase') await expect(page.getByText(/Stroll around/)).toBeVisible()
  })
}

test('offline failures leave the original available with no automatic replay', async ({ page, context }) => {
  await enable(page)
  await action(page).click()
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText('You need a connection for a new plan.')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await expect(action(page)).toBeEnabled()
})

test('Cooking matches the online class with its catalog budget and no food restrictions in review or POST', async ({ page }) => {
  await openInsights(page, [
    ['life.hobbies', { type: 'list', entries: ['Cooking'] }, 'confirmed'],
    ['food.restrictions', { type: 'list', entries: ['Peanuts'] }, 'confirmed'],
    ['food.dislikes', { type: 'list', entries: ['Okra'] }, 'confirmed'],
  ])
  await page.getByRole('button', { name: /Show .* more: Date ideas/ }).click()
  await turnOn(page)
  await action(page).click()
  const review = page.getByRole('dialog')
  await expect(review).toContainText('Take an online creative class together')
  await expect(review).toContainText('₱500 to ₱2,000')
  await expect(review).not.toContainText(/Peanuts|Okra/)
  const posted = page.waitForRequest('**/api/plan')
  await review.getByRole('button', { name: 'Send' }).click()
  const request = await posted
  expect(request.url()).toBe(new URL('/api/plan', page.url()).href)
  expect(request.postDataJSON().answers).toEqual([{ questionId: 'life.hobbies', entries: ['Cooking'] }])
  expect(request.postData()).not.toMatch(/Peanuts|Okra/)
  const card = page.getByRole('article').filter({ hasText: 'Written by AI' })
  await expect(card).toContainText('₱500 to ₱2,000')
})
