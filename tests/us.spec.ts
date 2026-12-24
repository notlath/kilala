import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import type { QuestionId, Role, Source } from '../src/catalog'
import type { AnswerValue } from '../src/catalog'
import { onboard } from './journey'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
const panel = (page: Page) => page.getByRole('tabpanel')
const pair = (page: Page, topic: string) => page.getByRole('article', { name: topic })

type Seed = [Role, QuestionId, AnswerValue, Source | null]

// Goes through the real store, so other tabs hear about it.
const seed = (page: Page, answers: Seed[]) => page.evaluate(async answers => {
  const { loadGuest, saveAnswer, selfProfile } = await import('/src/store/index.ts')
  const { findQuestion } = await import('/src/catalog/index.ts')
  const loaded = await loadGuest()
  if (loaded.status !== 'loaded' || !loaded.guest) throw Error('Expected a guest')
  for (const [role, id, value, source] of answers) {
    if (value.type === 'date' || value.type === 'dates') throw Error('No date is paired')
    const subject = role === 'self' ? selfProfile(loaded.guest.partner.id) : loaded.guest.partner
    const current = (role === 'self' ? loaded.guest.self : loaded.guest.answers)[id]
    const result = await saveAnswer(subject, findQuestion(id), { value, source, note: '' }, current?.revision ?? 0)
    if (result.status !== 'committed') throw Error(result.status)
  }
}, answers)

async function openUs(page: Page, discover = 'Discover', us = 'Us') {
  await page.getByRole('tab', { name: discover }).click()
  await page.getByRole('radio', { name: us, exact: true }).click()
  await expect(page.getByRole('radio', { name: us, exact: true })).toBeChecked()
}

const plans = (option: string): AnswerValue => ({ type: 'single', option })
const list = (...entries: string[]): AnswerValue => ({ type: 'list', entries })
const everyOutcome: Seed[] = [
  ['partner', 'comm.plans', plans('mix'), 'confirmed'], ['self', 'comm.plans', plans('mix'), null],
  ['partner', 'comm.directness', plans('hints'), 'observed'], ['self', 'comm.directness', plans('direct'), null],
  ['partner', 'food.cuisines', { type: 'multi', options: ['thai', 'korean'], custom: ['Ilocano'] }, 'confirmed'],
  ['self', 'food.cuisines', { type: 'multi', options: ['korean', 'mexican'], custom: ['ilocano'] }, null],
  ['partner', 'food.favorites', list('Sinigang'), 'guess'], ['self', 'food.favorites', list('Sinigang'), null],
  ['partner', 'ent.music', list('SB19'), 'confirmed'],
  ['self', 'need.underStress', { type: 'multi', options: ['comfort'] }, null],
  ['partner', 'habit.boundaries', list('No phones at dinner'), 'observed'], ['self', 'habit.boundaries', list('No phones at dinner'), null],
]

test('Us shows each outcome with who said it and never a verdict on a guess', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await openUs(page)
  await expect(page.getByRole('heading', { name: 'You and Mika' })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(button(page, 'Answer about yourself')).toBeVisible()
  await seed(page, everyOutcome)
  await page.reload()
  await openUs(page)
  await expect(page.getByRole('article')).toHaveCount(7)

  await expect(pair(page, 'Planned or spontaneous')).toContainText('Same answer')
  await expect(button(page, 'You said A mix')).toBeVisible()
  await expect(button(page, 'Mika told you A mix')).toBeVisible()

  await expect(pair(page, 'Bringing up a problem')).toContainText('Different answers')
  await expect(button(page, 'You said Saying it directly')).toBeVisible()
  await expect(button(page, 'You noticed about Mika Giving hints')).toBeVisible()

  await expect(pair(page, 'Cuisines')).toContainText('Partly the same. In both answers: Korean · Ilocano')

  const guess = pair(page, 'Favorite food')
  await expect(guess).toContainText('Not compared yet')
  await expect(guess).toContainText('Your guess about Mika')
  await expect(guess).toContainText('This is your guess. You can ask Mika')
  await expect(guess).not.toContainText(/same|different/i)

  await expect(pair(page, 'Music')).toContainText('You haven’t answered yet')
  await expect(pair(page, 'Music')).toContainText('What music or artists do you like?')
  await expect(pair(page, 'Support on a hard day')).toContainText('No answer yet. You can ask Mika:')

  const boundaries = pair(page, 'Boundaries')
  await expect(boundaries).toContainText('Nothing here is permission')
  await expect(boundaries).not.toContainText(/same|different/i)
  await expect(panel(page)).not.toContainText(/%|score|compatib/i)
})

test('answering and editing from Us recomputes the pair and returns focus to it', async ({ page }) => {
  await onboard(page)
  await seed(page, [['partner', 'comm.plans', plans('mix'), 'guess']])
  await page.reload()
  await openUs(page)
  const plansPair = pair(page, 'Planned or spontaneous')
  await button(page, 'You haven’t answered yet').click()
  await expect(page.getByRole('dialog', { name: 'Do you prefer planned or spontaneous activities?' })).toBeVisible()
  await expect(page.getByText('How do you know?')).toHaveCount(0)
  await page.getByRole('radio', { name: 'A mix' }).check()
  await button(page, 'Save answer').click()
  await expect(button(page, 'You said A mix')).toBeFocused()
  await expect(plansPair).toContainText('Not compared yet')

  await button(page, 'Your guess about Mika A mix').click()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(button(page, 'Mika told you A mix')).toBeFocused()
  await expect(plansPair).toContainText('Same answer')

  await button(page, 'Mika told you A mix').click()
  await page.getByRole('radio', { name: 'Planned' }).check()
  await button(page, 'Save answer').click()
  await expect(plansPair).toContainText('Different answers')

  await button(page, 'You said A mix').click()
  await page.keyboard.press('Escape')
  await expect(button(page, 'You said A mix')).toBeFocused()

  await button(page, 'You said A mix').click()
  await button(page, 'Clear answer').click()
  await expect(plansPair).toContainText('You haven’t answered yet')
  await expect(button(page, 'You haven’t answered yet')).toBeFocused()
  await button(page, 'Mika told you Planned').click()
  await button(page, 'Clear answer').click()
  await expect(plansPair).toHaveCount(0)
  await expect(page.locator(':focus')).toBeVisible()

  await button(page, 'Answer about yourself').click()
  await expect(page.getByRole('heading', { name: 'About you' })).toBeFocused()
})

test('Us follows a change in another tab and stays open between tabs', async ({ page, context }) => {
  await onboard(page)
  await seed(page, [['partner', 'comm.plans', plans('mix'), 'confirmed'], ['self', 'comm.plans', plans('mix'), null]])
  await page.reload()
  await openUs(page)
  await expect(pair(page, 'Planned or spontaneous')).toContainText('Same answer')
  const other = await context.newPage()
  await other.goto('/')
  await seed(other, [['self', 'comm.plans', plans('planned'), null]])
  await expect(pair(page, 'Planned or spontaneous')).toContainText('Different answers')
  await page.getByRole('tab', { name: 'Today' }).click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByRole('heading', { name: 'You and Mika' })).toBeVisible()
  await page.getByRole('radio', { name: 'My Partner' }).click()
  await expect(button(page, 'Start: Food and dining')).toBeVisible()
})

for (const { language, us, status, edit, choice, save, next, after } of [
  { language: 'English', us: 'Us', status: 'Same answer', edit: 'You said A mix', choice: 'Planned', save: 'Save answer',
    next: 'You said Planned', after: 'Different answers' },
  { language: 'Taglish', us: 'Kami', status: 'Parehong sagot', edit: 'Sabi mo Halo', choice: 'Planado', save: 'I-save ang sagot',
    next: 'Sabi mo Planado', after: 'Magkaibang sagot' },
]) {
  test(`Us passes axe, fits 320px and works by keyboard in ${language}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto('/')
    await page.getByRole('radio', { name: language }).click()
    await page.getByRole('main').getByRole('button').click()
    await page.getByRole('textbox').fill('Maximiliana-Bernadette-Consolacion')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await seed(page, everyOutcome)
    await page.reload()
    await page.getByRole('tab').nth(1).click()
    await expect(page.getByRole('radio', { checked: true })).toBeVisible()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: us, exact: true })).toBeFocused()
    await expect(page.getByRole('article')).toHaveCount(7)
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 720 })
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    }
    await expect(page.getByRole('article').first()).toContainText(status)
    await page.keyboard.press('Tab')
    await expect(button(page, edit)).toBeFocused()
    await page.keyboard.press('Enter')
    await page.getByRole('radio', { name: choice }).press('Space')
    await button(page, save).press('Enter')
    await expect(button(page, next)).toBeFocused()
    await expect(page.getByRole('article').first()).toContainText(after)
  })
}
