import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import type { QuestionId } from '../src/catalog'
import { denyNextWrite, openInsights } from './journey'

const planText = 'Make time for each other.'
const removed = (page: Page) => page.getByText(/We deleted the AI plan for/)

async function enable(page: Page, hobby = 'Walking') {
  await openInsights(page, [['life.hobbies', { type: 'list', entries: [hobby] }, 'confirmed']])
  await toggle(page)
  await send(page, /Make an AI plan/)
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
}

async function toggle(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function send(page: Page, action: RegExp) {
  await page.getByRole('button', { name: action }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
}

async function editHobbies(page: Page, entries: string, save = 'Save answer') {
  await page.getByRole('article').filter({ hasText: 'Stroll around' }).getByRole('button', { name: 'Edit answer' }).click()
  await page.getByLabel('Your list').fill(entries)
  await page.getByRole('button', { name: save }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function openTab(page: Page) {
  const other = await page.context().newPage()
  await other.goto('/')
  await other.getByRole('tab', { name: 'Insights' }).click()
  await expect(other.getByText(planText)).toBeVisible()
  return other
}

// Saves through the store, as a form does, and returns the status.
function saveList(page: Page, questionId: QuestionId, entries: string[]) {
  return page.evaluate(async ({ questionId, entries }) => {
    const { loadGuest, saveAnswer } = await import('/src/store/index.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const result = await loadGuest()
    if (result.status !== 'loaded' || !result.guest) throw Error(result.status)
    const { partner, answers } = result.guest
    const draft = { value: { type: 'list' as const, entries }, source: 'confirmed' as const, note: '' }
    return (await saveAnswer(partner, findQuestion(questionId), draft, answers[questionId]?.revision ?? 0)).status
  }, { questionId, entries })
}

async function openBoundaries(page: Page) {
  await page.getByRole('tab', { name: 'Discover' }).click()
  await page.getByRole('button', { name: 'Start: Relationship habits' }).click()
  const question = page.getByRole('heading', { name: /boundar/i })
  for (let step = 0; step < 20 && !await question.isVisible(); step++) await page.getByRole('button', { name: /^(Next|Skip)/ }).click()
  await expect(question).toBeVisible()
}

function stored(page: Page) {
  return page.evaluate(async () => {
    const { loadGuest } = await import('/src/store/index.ts')
    const result = await loadGuest()
    if (result.status !== 'loaded' || !result.guest) throw Error(result.status)
    return { answers: Object.keys(result.guest.answers), plans: result.guest.plans!.length, removed: result.guest.removedPlans ?? null }
  })
}

test('a changed answer marks the plan in every tab until an approved new version replaces it', async ({ page }) => {
  await enable(page)
  const other = await openTab(page)
  const sent: string[] = []
  page.on('request', request => { if (request.url().endsWith('/api/plan')) sent.push(request.url()) })
  await expect(page.getByText(/Out of date/)).toHaveCount(0)
  await editHobbies(page, 'Walking\nChess')
  for (const tab of [page, other]) {
    await expect(tab.getByText(/Out of date/)).toBeVisible()
    await expect(tab.getByText(planText)).toBeVisible()
  }
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText(/Out of date/)).toBeVisible()

  await page.route('**/api/plan', route => route.fulfill({ json: { model: 'fake', promptVersion: 1, plan: {} } }))
  await page.getByRole('button', { name: /Make a new version/ }).click()
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible()
  expect(sent).toEqual([])
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.locator('.ai-plan [role=status]')).toContainText('You can still use the original suggestion')
  await expect(page.getByText(planText)).toBeVisible()
  await expect(page.getByText(/Out of date/)).toBeVisible()
  await page.unroute('**/api/plan')
  await send(page, /Make a new version/)
  for (const tab of [page, other]) {
    await expect(tab.getByText(/Out of date/)).toHaveCount(0)
    await expect(tab.getByText(planText)).toBeVisible()
  }
  await expect(page.getByRole('button', { name: /Make an AI plan/ })).toBeVisible()
})

test('a changed limit deletes the plan with an explanation in every tab, also while AI plans are off', async ({ page }) => {
  await enable(page)
  await toggle(page)
  const other = await openTab(page)
  expect(await saveList(other, 'habit.boundaries', ['No photos'])).toBe('committed')
  await expect(removed(page)).toContainText('boundaries or uncomfortable topics changed')
  await expect(page.getByText(planText)).toHaveCount(0)
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await page.reload()
  await expect(removed(page)).toBeVisible()
  await other.reload()
  await expect(removed(other)).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations).toEqual([])
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await page.getByRole('button', { name: 'Dismiss' }).press('Enter')
  await expect(removed(page)).toHaveCount(0)
  await expect(page.locator('main')).toBeFocused()
  await expect(removed(other)).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ plans: 0, removed: null })
})

test('an idea that no longer fits takes its plan with it and says why', async ({ page }) => {
  await enable(page)
  await editHobbies(page, 'Chess')
  await expect(removed(page)).toContainText('“Take a late-afternoon walk” because the idea no longer fits your answers')
  await expect(page.getByText(/Stroll around/)).toHaveCount(0)
  // Adding the hobby again brings back the idea, but never the deleted plan.
  expect(await saveList(page, 'life.hobbies', ['Walking'])).toBe('committed')
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await expect(page.getByText(planText)).toHaveCount(0)
})

for (const store of ['answers', 'settings']) {
  test(`a failed write to ${store} keeps both the answer and the plan as they were`, async ({ page }) => {
    await enable(page)
    const before = await stored(page)
    await page.evaluate(denyNextWrite, store)
    expect(await saveList(page, 'habit.boundaries', ['No photos'])).toBe('storage-failure')
    expect(await stored(page)).toEqual(before)
    expect(await saveList(page, 'habit.boundaries', ['No photos'])).toBe('committed')
    expect(await stored(page)).toMatchObject({ plans: 0, removed: { 'date.sunsetWalk': 'limits' } })
  })
}

test('a filter only hides the plan, and a changed limit still deletes it while hidden', async ({ page }) => {
  await enable(page, 'Running')
  const filter = async (option: string) => {
    await page.getByRole('combobox', { name: 'Time you have' }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  await filter('One hour')
  await expect(page.getByText(planText)).toHaveCount(0)
  await expect(removed(page)).toHaveCount(0)
  await filter('Any length')
  await expect(page.getByText(planText)).toBeVisible()
  await expect(page.getByText(/Out of date/)).toHaveCount(0)
  await filter('One hour')
  await expect(page.getByText(planText)).toHaveCount(0)
  expect(await stored(page)).toMatchObject({ plans: 1, removed: null })
  expect(await saveList(page, 'habit.boundaries', ['No photos'])).toBe('committed')
  await page.reload()
  await expect(removed(page)).toContainText('Spend a day on a public nature trail')
})

test('a language switch keeps the plan, offers a new version and sends nothing by itself', async ({ page }) => {
  await enable(page)
  let requests = 0
  page.on('request', request => { if (request.url().endsWith('/api/plan')) requests++ })
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Nasa English ang planong ito.')).toBeVisible()
  await expect(page.getByText(planText)).toBeVisible()
  expect(requests).toBe(0)
  await page.getByRole('button', { name: /Gumawa ng bagong version/ }).click()
  await page.getByRole('button', { name: 'Ipadala', exact: true }).click()
  await expect(page.getByText('Magplano ng oras na magkasama.')).toBeVisible()
  await expect(page.getByText('Nasa English ang planong ito.')).toHaveCount(0)
  expect(await saveList(page, 'food.dislikes', ['Okra'])).toBe('committed')
  await page.reload()
  await expect(page.getByText(/Binura namin ang AI plan para sa/)).toBeVisible()
})

test('a temporary session marks and deletes its own plans', async ({ page }) => {
  await enable(page)
  await page.evaluate(denyNextWrite)
  await page.getByRole('combobox', { name: 'Budget for this plan' }).click()
  await page.getByRole('option', { name: 'Free', exact: true }).click()
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  await editHobbies(page, 'Walking\nChess', 'Use in this tab')
  await expect(page.getByText(/Out of date/)).toBeVisible()
  await send(page, /Make a new version/)
  await expect(page.getByText(/Out of date/)).toHaveCount(0)
  await editHobbies(page, 'Chess', 'Use in this tab')
  await expect(removed(page)).toContainText('no longer fits your answers')
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(removed(page)).toHaveCount(0)
  // The saved workspace is untouched.
  expect(await stored(page)).toMatchObject({ plans: 1, removed: null })
})

test('an answer entered again in a temporary session does not reuse its old revision', async ({ page }) => {
  await page.goto('/mark.svg')
  const revisions = await page.evaluate(async () => {
    const { createGuest, saveAnswer } = await import('/src/store/index.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null }, true)
    if (created.status !== 'temporary') throw Error(created.status)
    const save = async () => {
      const result = await saveAnswer(created.guest.partner, findQuestion('life.hobbies'),
        { value: { type: 'list', entries: ['Walking'] }, source: 'confirmed', note: '' }, 0, true)
      return result.status === 'temporary' ? result.answer.revision : 0
    }
    const first = await save()
    await new Promise(resolve => setTimeout(resolve, 5))
    return [first, await save()]
  })
  expect(revisions[1]).toBeGreaterThan(revisions[0])
})

test('a failed limit change continued in a temporary session still deletes the plan', async ({ page }) => {
  await enable(page)
  await openBoundaries(page)
  await page.evaluate(denyNextWrite, 'answers')
  await page.getByLabel('Your list').fill('No photos')
  await page.getByRole('radio', { name: 'They told me' }).check()
  await page.getByRole('button', { name: 'Save answer' }).click()
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  // Shown while the section is still open, not only after leaving it.
  await expect(removed(page)).toContainText('boundaries or uncomfortable topics changed')
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await expect(page.getByText(planText)).toHaveCount(0)
})

test('the explanation stays in view, and a new plan for the idea replaces it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await enable(page)
  await editHobbies(page, 'Chess')
  await expect(removed(page)).toBeInViewport()
  expect(await saveList(page, 'life.hobbies', ['Walking'])).toBe('committed')
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(removed(page)).toBeVisible()
  await send(page, /Make an AI plan/)
  await expect(page.getByText(planText)).toBeVisible()
  await expect(removed(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Insights' })).toBeVisible()
  await expect(removed(page)).toHaveCount(0)
})
