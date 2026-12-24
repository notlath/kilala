import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import type { AnswerValue, QuestionId, Source } from '../src/catalog'
import { denyNextWrite } from './journey'

type Row = [QuestionId, Exclude<AnswerValue, { type: 'date' | 'dates' }> | { type: 'date'; month: string; day: string; year: string }, Source | null]

const thai: Row = ['food.cuisines', { type: 'multi', options: ['thai'] }, 'confirmed']
const beach: Row = ['life.travel', { type: 'multi', options: ['beach'] }, 'confirmed']
const insights = (page: Page) => page.getByRole('tabpanel', { name: 'Insights' })
const budget = (page: Page) => page.getByRole('combobox', { name: 'Budget for this plan' })
const time = (page: Page) => page.getByRole('combobox', { name: 'Time you have' })

async function openInsights(page: Page, rows: Row[]) {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  const statuses = await page.evaluate(async rows => {
    const { createGuest, saveAnswer } = await import('/src/store/index.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partner = created.guest.partner
    const results = []
    for (const [id, value, source] of rows) results.push(await saveAnswer(partner, findQuestion(id), { value, source, note: '' }, 0))
    return results.map(result => result.status)
  }, rows)
  expect(statuses.every(status => status === 'committed')).toBe(true)
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
}

async function choose(page: Page, field: ReturnType<typeof budget>, option: string) {
  await field.click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

test('filters and answers update the ideas at once, explain an empty result and survive a reload', async ({ page }) => {
  await openInsights(page, [thai, beach])
  const panel = insights(page)
  const count = panel.locator('[aria-live="polite"]')
  const spice = panel.getByRole('article').filter({ hasText: 'Try a Thai dinner spot together' })
  await expect(spice).toContainText('Thai')
  await expect(spice).toContainText('They told me')
  await expect(spice).toContainText('Check first: confirm which foods Mika does not or cannot eat.')
  await expect(count).toHaveText('Date ideas: 3. Gift ideas: 0.')
  await expect(panel).toContainText('Is there something you want but did not buy for yourself?')

  await choose(page, budget(page), 'Up to ₱500')
  await expect(count).toHaveText('Date ideas: 1. Gift ideas: 0.')
  await expect(spice).toHaveCount(0)

  await choose(page, time(page), 'One hour')
  await expect(count).toHaveText('Date ideas: 0. Gift ideas: 0.')
  await expect(panel).toContainText('these removed all of them')
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(budget(page)).toHaveText('Up to ₱500')
  await expect(time(page)).toHaveText('One hour')

  await panel.getByRole('button', { name: 'Show any budget' }).press('Enter')
  await expect(budget(page)).toBeFocused()
  await expect(spice).toBeVisible()

  await spice.getByRole('button', { name: 'Edit answer' }).click()
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await page.getByRole('button', { name: 'Save answer' }).click()
  await expect(spice).toHaveCount(0)
  await expect(panel).toContainText('Ask before planning around a guess')
  await expect(count).toHaveText('Date ideas: 0. Gift ideas: 0.')
})

test('an answer that removes every idea is named and can be edited, and words with no match stay visible', async ({ page }) => {
  await openInsights(page, [thai, ['food.dislikes', { type: 'list', entries: ['Peanuts', 'Okra'] }, 'guess']])
  const panel = insights(page)
  await expect(panel).toContainText('these removed all of them')
  await expect(panel).toContainText('Which foods does Mika dislike?')
  const notes = panel.locator('section', { hasText: 'Words Kilala did not interpret' }).last()
  await expect(notes).toContainText('OkraIt is my guess')
  await expect(notes).not.toContainText('Peanuts')
  await panel.getByRole('button', { name: 'Edit answer' }).first().click()
  await page.getByLabel('Your list').fill('Okra')
  await page.getByRole('button', { name: 'Save answer' }).click()
  await expect(panel).toContainText('Try a Thai dinner spot together')
  await expect(notes).toContainText('Okra')
})

test('an upcoming birthday puts gifts first and names the day', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 24, 10))
  await openInsights(page, [
    thai, ['gift.wishes', { type: 'list', entries: ['Film camera'] }, 'confirmed'],
    ['date.birthday', { type: 'date', month: '1', day: '5', year: '' }, null],
  ])
  const panel = insights(page)
  await expect(panel).toContainText('Mika’s birthday: in 12 days, January 5, 2027.')
  await expect(panel.getByRole('heading', { name: 'Mika said they want “Film camera”' })).toBeVisible()
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText([
    'Fit ideas to your plan', 'Gift suggestions', 'Date ideas', 'Emotional support', 'Questions to ask',
  ])
})

test('a flagged guess is asked once, and a filter that is set stays within reach', async ({ page }) => {
  await openInsights(page, [
    ['food.dining', { type: 'multi', options: ['casual'] }, 'guess'],
    ['gift.types', { type: 'multi', options: ['noGifts'] }, 'guess'],
  ])
  const panel = insights(page)
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText([
    'Emotional support', 'Fit ideas to your plan', 'Date ideas', 'Gift suggestions', 'Questions to ask',
  ])
  await choose(page, budget(page), 'More than ₱2,000')
  await page.evaluate(async () => {
    const { loadGuest, saveFlag } = await import('/src/store/index.ts')
    const loaded = await loadGuest()
    if (loaded.status !== 'loaded' || !loaded.guest) throw Error('Expected a guest')
    for (const id of ['food.dining', 'gift.types'] as const) await saveFlag(loaded.guest.partner, id, true)
  })
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText([
    'Emotional support', 'Fit ideas to your plan', 'Questions to ask',
  ])
  await expect(budget(page)).toHaveText('More than ₱2,000')
  await expect(panel).not.toContainText('No gift idea fits')
})

test('a failed save keeps the selection, and a temporary session applies it without writing', async ({ page }) => {
  await openInsights(page, [thai])
  await page.evaluate(denyNextWrite)
  await choose(page, budget(page), 'Free')
  await expect(page.getByRole('alert')).toContainText('Couldn’t save your budget and time.')
  await expect(insights(page)).toContainText('these removed all of them')
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await choose(page, budget(page), 'More than ₱2,000')
  await expect(insights(page)).toContainText('Try a Thai dinner spot together')
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(budget(page)).toHaveText('Any budget')
})

for (const width of [320, 1280]) {
  test(`the plan passes axe, fits ${width}px and works by keyboard in Taglish`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 720 })
    await openInsights(page, [thai, beach, ['life.hobbies', { type: 'list', entries: ['Napakahabang-libangang-walang-katugma-sa-listahan'] }, 'guess']])
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('radio', { name: 'Taglish' }).click()
    await page.keyboard.press('Escape')
    const field = page.getByRole('combobox', { name: 'Budget para sa planong ito' })
    await field.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('option', { name: 'Libre' })).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(field).toHaveText('Libre')
    await expect(field).toBeFocused()
    await expect(insights(page)).toContainText('inalis ng mga ito ang lahat')
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  })
}
