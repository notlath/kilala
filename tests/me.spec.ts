import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { answer, denyNextWrite, onboard } from './journey'
import { production } from './production'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const panel = (page: Page) => page.getByRole('tabpanel')
// Screens load on demand, so wait for the heading before reading or tabbing into one.
async function openTab(page: Page, name: string) {
  await page.getByRole('tab', { name }).click()
  await expect(panel(page).getByRole('heading', { level: 1 })).toBeVisible()
}

async function openMe(page: Page) {
  await openTab(page, 'Discover')
  await page.getByRole('radio', { name: 'Me', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'About you' })).toBeVisible()
}

async function startNeeds(page: Page) {
  await onboard(page)
  await button(page, 'Cancel').click()
  await openMe(page)
  await button(page, 'Start: Emotional needs').click()
}

const readRecords = (page: Page) => page.evaluate(async () => {
  const { transact, request } = await import('/src/store/database.ts')
  return transact(['profiles', 'answers', 'settings'], 'readonly', async transaction => ({
    roles: (await request(transaction.objectStore('profiles').getAll())).map(profile => profile.role).sort(),
    sources: (await request(transaction.objectStore('answers').getAll())).map(row => row.source),
  }))
})

test('a self-report is saved, reopened, edited and cleared without touching the partner', async ({ page }) => {
  await startNeeds(page)
  await expect(page.getByRole('heading', { name: 'When you have a hard day, what helps you most?' })).toBeFocused()
  await expect(page.getByText('How do you know?')).toHaveCount(0)
  expect(await readRecords(page)).toEqual({ roles: ['partner'], sources: [] })
  await page.getByRole('checkbox', { name: 'Physical comfort' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  expect(await readRecords(page)).toEqual({ roles: ['partner', 'self'], sources: [null] })
  await button(page, 'Next').click()
  await button(page, 'Skip').click()
  await button(page, 'All sections').click()
  await expect(panel(page)).toContainText('1 of 6 answered')

  await page.getByRole('radio', { name: 'My Partner' }).click()
  await expect(page.getByRole('heading', { name: 'Discover Mika' })).toBeVisible()
  await expect(button(page, 'Start: Emotional needs')).toBeVisible()
  await expect(panel(page)).not.toContainText('Physical comfort')
  await openTab(page, 'Today')
  await expect(panel(page)).not.toContainText('Physical comfort')
  await expect(page.getByText('Nothing saved yet.')).toBeVisible()
  await openTab(page, 'Insights')
  await expect(panel(page)).toContainText('No suggestions about Mika yet.')

  await page.reload()
  await openMe(page)
  await page.getByRole('button', { name: /When you have a hard day/ }).click()
  await page.getByRole('checkbox', { name: 'Time alone first' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(panel(page)).toContainText('Time alone first · Physical comfort')
  await page.getByRole('button', { name: /When you have a hard day/ }).click()
  await button(page, 'Clear answer').click()
  await expect(page.getByRole('status')).toHaveText('Answer cleared')
  await page.reload()
  await openMe(page)
  await expect(panel(page)).not.toContainText('Physical comfort')
  await expect(panel(page)).toContainText('0 of 6 answered')
})

test('partner suggestions and progress stay the same whatever Me says', async ({ page }) => {
  await onboard(page)
  await answer(page, 'Advice, if asked for', 'It is my guess')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await expect(page.getByRole('heading', { name: 'Insights' })).toBeVisible()
  const suggestions = await panel(page).innerText()
  await openTab(page, 'Discover')
  const progress = await panel(page).innerText()
  await openMe(page)
  await button(page, 'Start: Emotional needs').click()
  await page.getByRole('checkbox', { name: 'Someone who listens' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.reload()
  await openTab(page, 'Insights')
  await expect(page.getByRole('heading', { name: 'Insights' })).toBeVisible()
  expect(await panel(page).innerText()).toBe(suggestions)
  await openTab(page, 'Discover')
  expect(await panel(page).innerText()).toBe(progress)
})

test('each person keeps their own unfinished section', async ({ page }) => {
  await startNeeds(page)
  await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'How do you usually ask for support?' })).toBeVisible()
  // Leaving the tab keeps Me open at the same question.
  await openTab(page, 'Today')
  await openTab(page, 'Discover')
  await expect(page.getByRole('heading', { name: 'How do you usually ask for support?' })).toBeVisible()
  await button(page, 'All sections').click()
  await page.getByRole('radio', { name: 'My Partner' }).click()
  await button(page, 'Start: Food and dining').click()
  await button(page, 'Skip').click()
  const partnerQuestion = page.getByRole('heading', { name: 'Which cuisines does Mika enjoy?' })
  await expect(partnerQuestion).toBeVisible()
  await expect.poll(() => page.evaluate(async () => {
    const { loadGuest } = await import('/src/store/index.ts')
    const loaded = await loadGuest()
    return loaded.status === 'loaded' && [loaded.resume, loaded.selfResume]
  })).toEqual(['food.cuisines', 'need.asksForSupport'])
  await page.reload()
  await openTab(page, 'Discover')
  await expect(partnerQuestion).toBeVisible()
  await button(page, 'All sections').click()
  await page.getByRole('radio', { name: 'Me', exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Me', exact: true })).toBeFocused()
  await expect(button(page, 'Start: Food and dining')).toBeVisible()
  await button(page, 'Continue: Emotional needs').click()
  await expect(page.getByRole('heading', { name: 'How do you usually ask for support?' })).toBeFocused()
})

test('two tabs writing a first self-report compare versions and share one profile', async ({ page, context }) => {
  await startNeeds(page)
  const other = await context.newPage()
  await other.goto('/')
  await openMe(other)
  // The first tab stored Me's place, so this one continues.
  await button(other, 'Continue: Emotional needs').click()
  await other.getByRole('checkbox', { name: 'Practical help' }).check()
  await page.getByRole('checkbox', { name: 'Physical comfort' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await button(other, 'Save answer').click()
  await expect(other.getByRole('region', { name: 'Compare answers' })).toContainText('Physical comfort')
  await button(other, 'Save my draft').click()
  await expect(other.getByRole('status')).toHaveText('Saved on this device')
  expect(await readRecords(page)).toEqual({ roles: ['partner', 'self'], sources: [null] })
})

for (const temporary of [false, true]) {
  test(`a failed self-report is kept for ${temporary ? 'a temporary session' : 'retry'}`, async ({ page }) => {
    await startNeeds(page)
    await page.getByRole('checkbox', { name: 'Physical comfort' }).check()
    await page.evaluate(denyNextWrite)
    await button(page, 'Save answer').click()
    await expect(page.getByRole('alert')).toHaveText('Couldn’t save. Your draft is still here.')
    await button(page, temporary ? 'Use temporary session' : 'Retry').click()
    await expect(page.getByRole('status')).toContainText(temporary ? 'Temporary session' : 'Saved on this device')
    await button(page, 'All sections').click()
    await expect(panel(page)).toContainText('1 of 6 answered')
    await page.reload()
    await openMe(page)
    await expect(panel(page)).toContainText(temporary ? '0 of 6 answered' : '1 of 6 answered')
  })
}

test('Me explains a failed download and can try again', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.route(/i18n\/self/, route => route.abort())
  await openMe(page)
  await expect(page.getByRole('alert')).toHaveText('Couldn’t open these questions. Your answers are still saved.')
  await page.unroute(/i18n\/self/)
  await button(page, 'Try again').click()
  await expect(button(page, 'Start: Emotional needs')).toBeVisible()
})

for (const { language, me, start } of [
  { language: 'English', me: 'Me', start: 'Start: Food and dining' },
  { language: 'Taglish', me: 'Ako', start: 'Simulan: Pagkain at kainan' },
]) {
  test(`Me passes axe, fits 320px and works by keyboard in ${language}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto('/')
    await page.getByRole('radio', { name: language }).click()
    await page.getByRole('main').getByRole('button').click()
    await page.getByRole('textbox').fill('Maximiliana-Bernadette-Consolacion')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await openTab(page, 'Discover')
    const expectAccessible = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    }
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('radio', { checked: true })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: me, exact: true })).toBeChecked()
    await expect(button(page, start)).toBeVisible()
    await expectAccessible()
    await button(page, start).press('Enter')
    await expectAccessible()
  })
}

test.describe('installed app', () => {
  test.use({ baseURL: production })

  test('Me opens offline although its questions load on demand', async ({ page, context }) => {
    await onboard(page)
    await button(page, 'Cancel').click()
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await context.setOffline(true)
    await page.reload()
    await openMe(page)
    await button(page, 'Start: Emotional needs').click()
    await expect(page.getByRole('heading', { name: 'When you have a hard day, what helps you most?' })).toBeVisible()
  })
})

test('celebrations are asked in Me and compared in Us, and the dates themselves are not', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await openMe(page)
  await button(page, 'Start: Important dates').click()
  await expect(page.getByRole('heading', { name: 'Which celebrations matter to you?' })).toBeFocused()
  await page.getByRole('checkbox', { name: 'Christmas' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  expect(await readRecords(page)).toEqual({ roles: ['partner', 'self'], sources: [null] })
  await button(page, 'All sections').click()
  await expect(panel(page)).toContainText('1 of 1 answered')
  await page.getByRole('radio', { name: 'Us', exact: true }).click()
  const pair = page.getByRole('article', { name: 'Celebrations' })
  await expect(pair).toContainText('Christmas')
  await expect(pair).toContainText('Which celebrations matter most to you?')
})
