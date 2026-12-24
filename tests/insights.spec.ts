import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openInsights, type Row } from './journey'

const multi = (...options: string[]) => ({ type: 'multi' as const, options })
const single = (option: string) => ({ type: 'single' as const, option })
const list = (...entries: string[]) => ({ type: 'list' as const, entries })

// Every question a rule reads, answered so that as many suggestions as possible appear.
const complete: Row[] = [
  ['comm.social', single('depends'), 'confirmed'], ['comm.plans', single('planned'), 'confirmed'],
  ['comm.directness', single('hints'), 'confirmed'], ['comm.preferredChannel', single('inPerson'), 'confirmed'],
  ['comm.topics', list('Old films'), 'confirmed'], ['comm.goodNews', list('New studio', 'Passed an exam'), 'confirmed'],
  ['food.favorites', list('Sinigang'), 'confirmed'], ['food.cuisines', multi('filipino', 'thai', 'korean'), 'confirmed'],
  ['food.dining', multi('casual', 'homeCooked'), 'confirmed'], ['food.restrictions', list('Shrimp'), 'confirmed'],
  ['ent.genres', multi('anime', 'horror'), 'confirmed'], ['life.travel', multi('beach', 'foodTrips'), 'confirmed'],
  ['life.hobbies', list('Pottery'), 'confirmed'], ['life.wantToTry', list('Freediving'), 'confirmed'],
  ['gift.wishes', list('Film camera'), 'confirmed'], ['gift.types', multi('books', 'foodTreats', 'handmade'), 'confirmed'],
  ['gift.flowers', list('Sampaguita'), 'confirmed'], ['gift.surprises', single('likesSurprises'), 'confirmed'],
  ['need.underStress', multi('listen', 'practicalHelp', 'timeAlone', 'comfort'), 'confirmed'],
  ['need.asksForSupport', single('quiet'), 'confirmed'], ['need.stressSigns', list('Skips lunch'), 'confirmed'],
  ['need.currentLoad', multi('work'), 'confirmed'], ['need.thanksFor', list('Morning coffee'), 'confirmed'],
  ['need.caring', multi('words', 'attention', 'help', 'touch'), 'confirmed'],
  ['habit.showsAffection', multi('words', 'help', 'touch'), 'confirmed'], ['habit.qualityTime', multi('quiet', 'conversation'), 'confirmed'],
  ['habit.afterConflict', single('spaceFirst'), 'confirmed'], ['habit.talkTiming', single('later'), 'confirmed'],
  ['habit.disagreement', single('needsTime'), 'confirmed'],
]
const thai: Row = ['food.cuisines', multi('thai', 'korean', 'japanese'), 'confirmed']

const panel = (page: Page) => page.getByRole('tabpanel', { name: 'Insights' })
const category = (page: Page, name: string) => panel(page).locator('section.category', { has: page.getByRole('heading', { level: 2, name, exact: true }) })
const focusLost = (page: Page) => page.evaluate(() => document.activeElement === document.body)

const locales = [
  { language: 'English', headings: ['Communication tips', 'Emotional support', 'Relationship activities', 'Fit ideas to your plan', 'Date ideas', 'Gift suggestions', 'Questions to ask'], more: /^Show \d+ more: / },
  { language: 'Taglish', headings: ['Mga gabay sa komunikasyon', 'Emosyonal na suporta', 'Mga gawaing pang-relasyon', 'Iakma ang mga idea sa plano mo', 'Mga date idea', 'Mga mungkahing regalo', 'Mga tanong na puwedeng itanong'], more: /^Magpakita pa ng \d+: / },
]
for (const width of [320, 1280]) {
  for (const { language, headings, more } of locales) {
    test(`a complete profile starts with three suggestions per category in ${language} at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 720 })
      await openInsights(page, complete)
      if (language === 'Taglish') {
        await page.getByRole('button', { name: 'Settings' }).click()
        await page.getByRole('radio', { name: 'Taglish' }).click()
        await page.keyboard.press('Escape')
      }
      await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText(headings)
      for (const name of headings) expect(await category(page, name).getByRole('article').count()).toBeLessThanOrEqual(3)
      for (const trigger of await panel(page).getByRole('button', { name: more }).all()) await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      test.info().annotations.push({ type: 'length', description: `${await panel(page).getByRole('article').count()} cards, ${await page.evaluate(() => document.documentElement.scrollHeight)}px` })

      const ideas = category(page, headings[4])
      await ideas.getByRole('button', { name: more }).click()
      expect(await ideas.getByRole('article').count()).toBeGreaterThan(3)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    })
  }
}

test('the rest of a category opens and closes by keyboard, and its first new card is next', async ({ page }) => {
  await openInsights(page, [thai])
  const ideas = category(page, 'Date ideas')
  const total = Number((await ideas.getByRole('button', { name: /^Show \d+ more: Date ideas$/ }).textContent())?.match(/\d+/)?.[0]) + 3
  await ideas.getByRole('button', { name: /^Show \d+ more/ }).press('Enter')
  const fewer = ideas.getByRole('button', { name: 'Show fewer: Date ideas' })
  await expect(fewer).toBeFocused()
  await expect(fewer).toHaveAttribute('aria-expanded', 'true')
  await expect(ideas.getByRole('article')).toHaveCount(total)
  await page.keyboard.press('Tab')
  await expect(ideas.getByRole('article').nth(3).getByRole('button', { name: 'Edit answer' })).toBeFocused()
  await fewer.press('Space')
  await expect(ideas.getByRole('article')).toHaveCount(3)
  await expect(ideas.getByRole('button', { name: /^Show \d+ more/ })).toBeFocused()
})

test('an open category stays open after its last card is edited, and focus is kept', async ({ page }) => {
  await openInsights(page, [thai])
  const ideas = category(page, 'Date ideas')
  await ideas.getByRole('button', { name: /^Show \d+ more/ }).click()
  const before = await ideas.getByRole('article').count()
  await ideas.getByRole('article').last().getByRole('button', { name: 'Edit answer' }).click()
  await page.getByRole('checkbox', { name: 'Chinese' }).check()
  await page.getByRole('button', { name: 'Save answer' }).click()
  await expect.poll(() => ideas.getByRole('article').count()).toBeGreaterThan(before)
  await expect(ideas.getByRole('button', { name: 'Show fewer: Date ideas' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => focusLost(page)).toBe(false)
})

test('adding a question to the ask-list from its card keeps the draft, then lists it once with focus kept', async ({ page }) => {
  await openInsights(page, [thai])
  const title = 'What has Mika mentioned wanting?'
  await category(page, 'Gift suggestions').getByRole('button', { name: `Answer this question: ${title}` }).click()
  await page.getByLabel('Your list').fill('Ceramic mug')
  await page.getByRole('button', { name: 'Ask my partner' }).click()
  await expect(page.getByRole('button', { name: 'Ask my partner' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Your list')).toHaveValue('Ceramic mug')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(category(page, 'Questions to ask').getByRole('article').first()).toContainText(title)
  await expect(panel(page).getByRole('heading', { name: title })).toHaveCount(1)
  await expect.poll(() => focusLost(page)).toBe(false)
})

test('a category without a match asks its own questions once, and a removed category explains itself instead', async ({ page }) => {
  await openInsights(page, [['need.currentLoad', multi('work'), 'confirmed'], ['food.cuisines', multi('thai'), 'confirmed'], ['food.dislikes', list('Peanuts'), 'confirmed']])
  for (const name of ['Communication tips', 'Relationship activities', 'Gift suggestions']) {
    const cards = category(page, name).getByRole('article')
    await expect(cards).toHaveCount(3)
    for (const card of await cards.all()) await expect(card).toContainText('Not answered yet')
  }
  await expect(category(page, 'Date ideas')).toContainText('these removed all of them')
  await expect(category(page, 'Date ideas')).not.toContainText('Not answered yet')
  const titles = await panel(page).getByRole('button', { name: /^Answer this question: / }).evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')))
  expect(new Set(titles).size).toBe(titles.length)
})

test('old answers are flagged on every card that uses them', async ({ page }) => {
  await openInsights(page, complete)
  await page.evaluate(async () => {
    const { transact, request } = await import('/src/store/database.ts')
    await transact(['answers'], 'readwrite', async transaction => {
      const store = transaction.objectStore('answers')
      for (const row of await request(store.getAll())) await request(store.put({ ...row, updatedAt: Date.now() - 430 * 24 * 60 * 60 * 1000 }))
    })
  })
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  for (const name of ['Communication tips', 'Emotional support', 'Relationship activities', 'Date ideas', 'Gift suggestions']) {
    const reasons = category(page, name).locator('article .because')
    await expect(reasons.first()).toBeVisible()
    await expect(reasons.filter({ hasNotText: 'Saved more than a year ago' })).toHaveCount(0)
  }
})
