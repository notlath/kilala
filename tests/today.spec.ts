import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { questions, type Question, type QuestionId, type Role, type Source } from '../src/catalog'
import type { DraftValue } from '../src/catalog/validate'
import { answer, hardDayEntry, onboard } from './journey'

type Seed = { id: QuestionId; value: DraftValue; source: Source | null; role?: Role }

const applicable = questions.filter(({ section }) => section !== 'learn')
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
const panel = (page: Page) => page.getByRole('tabpanel', { name: 'Today' })
const counts = (page: Page) => panel(page).getByRole('list')
const comingUp = (page: Page) => panel(page).locator('section', { hasText: 'Coming up' })
const primary = (page: Page) => panel(page).locator('.landscape')
const total = (answered: number) => `${answered} of ${applicable.length} answered`

const list = (id: QuestionId, source: Source, ...entries: string[]): Seed => ({ id, value: { type: 'list', entries }, source })
const date = (month: string, day: string, year = '') => ({ month, day, year })

// Goes through the real store, so other tabs hear about it.
const seed = (page: Page, answers: Seed[]) => page.evaluate(async answers => {
  const { loadGuest, saveAnswer, selfProfile } = await import('/src/store/index.ts')
  const { findQuestion } = await import('/src/catalog/index.ts')
  const loaded = await loadGuest()
  if (loaded.status !== 'loaded' || !loaded.guest) throw Error('Expected a guest')
  const { partner, answers: stored } = loaded.guest
  for (const { id, value, source, role } of answers) {
    const subject = role === 'self' ? selfProfile(partner.id) : partner
    const result = await saveAnswer(subject, findQuestion(id), { value, source, note: '' }, role === 'self' ? 0 : stored[id]?.revision ?? 0)
    if (result.status !== 'committed') throw Error(id + ' ' + result.status)
  }
}, answers)

function sample(question: Question): DraftValue {
  if (question.type === 'single') return { type: 'single', option: question.options[0].id }
  if (question.type === 'multi') return { type: 'multi', options: [question.options[0].id] }
  if (question.type === 'date') return { type: 'date', ...date('12', '25') }
  if (question.type === 'dates') return { type: 'dates', entries: [{ label: 'First trip', ...date('2', '29') }] }
  return question.type === 'text' ? { type: 'text', text: 'Sample' } : { type: 'list', entries: ['Sample'] }
}
const complete: Seed[] = applicable.map(question => ({
  id: question.id, value: sample(question), source: question.sourcePolicy === 'none' ? null : 'confirmed',
}))
const partial: Seed[] = [
  list('food.favorites', 'guess', 'Sinigang'),
  list('food.dislikes', 'observed', 'Okra'),
  { id: 'date.birthday', value: { type: 'date', ...date('12', '25', '1998') }, source: null },
  { id: 'habit.talkTiming', value: { type: 'single', option: 'notSure' }, source: 'confirmed' },
]

async function start(page: Page, answers: Seed[] = []) {
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await seed(page, answers)
  await page.reload()
  await expect(panel(page).getByRole('heading', { name: 'Coming up' })).toBeVisible()
}

test('an empty profile offers one question and a birthday, and counts nothing', async ({ page }) => {
  await start(page)
  await expect(primary(page)).toContainText('When Mika has a hard day, what helps most?')
  await expect(primary(page)).toContainText('Start with one question.')
  await expect(panel(page)).toContainText('Nothing saved yet.')
  await expect(panel(page)).not.toContainText('answered')
  await expect(panel(page).locator('.primary')).toHaveCount(1)

  await button(page, 'Add Mika’s birthday').click()
  await page.getByRole('combobox', { name: 'Month' }).click()
  await page.getByRole('option', { name: 'February' }).click()
  await page.getByLabel('Day', { exact: true }).fill('29')
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(comingUp(page).getByRole('button', { name: /^Birthday/ })).toBeVisible()
  await expect(panel(page)).toContainText(total(1))
  await expect(counts(page)).toContainText('Facts, no source needed: 1')
})

test('a corrected guess changes the source counts and leaves coverage alone', async ({ page, context }) => {
  await start(page, [...partial, { id: 'food.cuisines', value: { type: 'multi', options: ['thai'] }, source: null, role: 'self' }])
  await expect(panel(page)).toContainText(total(4))
  await expect(counts(page).getByRole('listitem')).toHaveText([
    'They told me: 0', 'I noticed it: 1', 'It is my guess: 1', 'Facts, no source needed: 1', 'Not sure yet: 1',
  ])
  const other = await context.newPage()
  await other.goto('/')
  await expect(counts(other)).toContainText('It is my guess: 1')

  await button(page, 'Food and dining').click()
  await button(page, /^What are Mika’s favorite foods/).click()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.getByRole('tab', { name: 'Today' }).click()

  const corrected = ['They told me: 1', 'I noticed it: 1', 'It is my guess: 0', 'Facts, no source needed: 1', 'Not sure yet: 1']
  for (const tab of [page, other]) {
    await expect(counts(tab).getByRole('listitem')).toHaveText(corrected)
    await expect(panel(tab)).toContainText(total(4))
  }
  await page.reload()
  await expect(counts(page).getByRole('listitem')).toHaveText(corrected)
  await expect(panel(page)).toContainText(total(4))
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByRole('tabpanel')).toContainText('2 of 6 answered')
})

test('an answer is cleared from Today and every count follows, also after a reload', async ({ page }) => {
  await start(page, partial)
  await button(page, 'Food and dining').click()
  await expect(button(page, /^Which foods does Mika dislike/)).toContainText('Last updated')
  await button(page, /^Which foods does Mika dislike/).click()
  await button(page, 'Clear answer').click()
  await expect(page.getByRole('status')).toHaveText('Answer cleared')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(panel(page)).toContainText(total(3))
  await comingUp(page).getByRole('button', { name: /^Birthday/ }).click()
  await button(page, 'Clear answer').click()
  await expect(comingUp(page)).toContainText('No dates saved yet.')
  await page.reload()
  await expect(panel(page)).toContainText(total(2))
  await expect(counts(page).getByRole('listitem'))
    .toHaveText(['They told me: 0', 'I noticed it: 0', 'It is my guess: 1', 'Not sure yet: 1'])
})

test('the next question follows the resume position, then the ask-list, then the questionnaire', async ({ page }) => {
  await start(page, [list('need.stressSigns', 'confirmed', 'Goes quiet')])
  await expect(primary(page)).toContainText('One more question')
  await expect(primary(page)).toContainText('When Mika has a hard day')

  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'Start: Food and dining').click()
  await button(page, 'Ask my partner').click()
  await expect(button(page, 'Ask my partner')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Skip').click()
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(primary(page)).toContainText('Pick up where you left off.')
  await expect(primary(page)).toContainText('Which cuisines')

  await page.getByRole('tab', { name: 'Discover' }).click()
  for (const _ of [1, 2, 3, 4, 5]) await button(page, 'Skip').click()
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(primary(page)).toContainText('You wanted to ask Mika about this.')
  await expect(primary(page)).toContainText('What are Mika’s favorite foods')

  // Taking the question off the list changes what Today offers, but not the editor that is open.
  await button(page, 'Answer this question').click()
  await page.getByLabel('Your list').fill('Sinigang')
  await button(page, 'Ask my partner').click()
  await expect(button(page, 'Ask my partner')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('dialog', { name: /favorite foods/ })).toBeVisible()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(primary(page)).toContainText('When Mika has a hard day')
  await button(page, 'Food and dining').click()
  await expect(button(page, /^What are Mika’s favorite foods/)).toContainText('Sinigang')
})

test('a complete profile confirms its last guess and then has nothing left to do', async ({ page }) => {
  await start(page, complete.map(item => item.id === 'food.dislikes' ? { ...item, source: 'guess' } : item))
  await expect(panel(page)).toContainText(total(applicable.length))
  await expect(primary(page)).toContainText('This one still needs confirming.')
  await expect(primary(page)).toContainText('Which foods does Mika dislike?')
  await button(page, 'Edit answer').click()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(primary(page).getByRole('heading', { name: 'Nothing left to do' })).toBeVisible()
  await expect(panel(page).locator('.primary')).toHaveCount(0)
  await expect(counts(page)).toContainText('It is my guess: 0')
  await expect(panel(page)).toContainText(total(applicable.length))
})

test('dates are in order of their next local day, and move on when a new day starts', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 23, 50))
  await start(page, [
    { id: 'date.birthday', value: { type: 'date', ...date('12', '30', '1998') }, source: null },
    { id: 'date.anniversary', value: { type: 'date', ...date('12', '31', '2020') }, source: null },
    { id: 'date.other', value: { type: 'dates', entries: [
      { label: 'Leap day', ...date('2', '29', '2024') }, { label: 'New Year', ...date('1', '1') },
    ] }, source: null },
  ])
  const rows = comingUp(page).getByRole('button')
  await expect(rows).toHaveText([
    'AnniversaryDecember 31, 2026 · today', 'New YearJanuary 1, 2027 · tomorrow',
    'Leap dayFebruary 28, 2027 · in 59 days', 'BirthdayDecember 30, 2027 · in 364 days',
  ])
  await expect(panel(page).getByText(/1998 ·/)).toHaveCount(0)

  await page.clock.setFixedTime(new Date(2027, 0, 1, 0, 10))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(rows.first()).toHaveText('New YearJanuary 1, 2027 · today')
  await rows.first().click()
  await expect(page.getByRole('dialog', { name: 'Which other dates matter to you and Mika?' })).toBeVisible()
})

for (const width of [320, 1280]) {
  for (const language of ['English', 'Taglish']) {
    for (const [state, answers] of [['empty', []], ['partial', partial], ['complete', complete]] as const) {
      test(`Today passes axe with the ${state} profile, fits ${width}px and works by keyboard in ${language}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.setViewportSize({ width, height: 720 })
        await page.goto('/')
        await page.getByRole('radio', { name: language }).click()
        await page.getByRole('main').getByRole('button').click()
        await page.getByRole('textbox').fill('Maximiliana-Bernadette-Consolacion')
        await page.keyboard.press('Enter')
        await page.keyboard.press('Escape')
        await seed(page, [...answers])
        await page.reload()
        const today = page.getByRole('tabpanel')
        await expect(today.getByRole('heading', { name: language === 'English' ? 'Coming up' : 'Mga paparating' })).toBeVisible()
        const triggers = today.locator('h3').getByRole('button')
        await expect(triggers).toHaveCount(answers.length ? 9 : 0)
        const expectAccessible = async () => {
          const { violations } = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
          expect(violations).toEqual([])
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
          expect(await today.getByRole('button').evaluateAll(items => items.filter(item => item.getBoundingClientRect().height < 44).length)).toBe(0)
        }
        await expectAccessible()
        if (answers.length) {
          for (const trigger of await triggers.all()) {
            if (await trigger.getAttribute('aria-expanded') === 'false') await trigger.press('Enter')
            await expect(trigger).toHaveAttribute('aria-expanded', 'true')
          }
          await expectAccessible()
          await triggers.nth(2).focus()
          await page.keyboard.press('Tab')
          await page.keyboard.press('Enter')
          await expect(page.getByRole('dialog')).toBeVisible()
          await page.keyboard.press('Escape')
          await expect(today.locator('.entry:focus')).toHaveCount(1)
        }
      })
    }
  }
}

test('the first answer after onboarding is waiting on Today', async ({ page }) => {
  await onboard(page)
  await answer(page, 'Time alone first', 'They told me')
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(button(page, hardDayEntry)).toContainText('Time alone first')
  await expect(primary(page)).toContainText('How does Mika usually ask for support?')
})
