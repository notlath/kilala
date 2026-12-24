import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { answer, denyNextWrite, onboard } from './journey'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const panel = (page: Page) => page.getByRole('tabpanel')

async function openSection(page: Page, name: string) {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'Start: ' + name).click()
}

async function expectAccessibleAt320(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 720 })
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations).toEqual([])
  const overflow = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('[role="dialog"]')]
      .map(element => element.scrollWidth - element.clientWidth))
  expect(Math.max(...overflow)).toBe(0)
}

async function save(page: Page, source?: string) {
  if (source) await page.getByRole('radio', { name: source }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
}

test('each response type is saved, reopened, edited and cleared', async ({ page }) => {
  await openSection(page, 'Relationship habits')
  await page.getByRole('checkbox', { name: 'Thoughtful gifts' }).check()
  await save(page, 'I noticed it')
  await button(page, 'Next').click()
  await page.getByRole('radio', { name: 'Becoming quiet' }).check()
  await save(page, 'They told me')
  await button(page, 'Next').click()
  await expect(page.getByRole('heading', { name: 'During a disagreement, what do you usually do?' })).toBeVisible()
  await expect(page.getByText('How do you know?')).toHaveCount(0)
  await page.getByRole('radio', { name: 'I need time first' }).check()
  await save(page)
  await button(page, 'Next').click()
  for (const _ of [1, 2, 3]) await button(page, 'Skip').click()
  await page.getByLabel('Your list').fill('No phones at dinner')
  await save(page, 'They told me')
  await page.reload()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'All sections').click()
  await expect(panel(page)).toContainText('4 of 8 answered')

  const edits = [
    { question: /usually show affection/, change: () => page.getByRole('checkbox', { name: 'Undivided attention' }).check(), shown: 'Undivided attention · Thoughtful gifts' },
    { question: /what does Mika usually do/, change: () => page.getByRole('radio', { name: 'Changing the topic' }).check(), shown: 'Changing the topic' },
    { question: /Which boundaries/, change: () => page.getByLabel('Your list').fill('Knock first'), shown: 'Knock first' },
  ]
  for (const { question, change, shown } of edits) {
    await page.getByRole('button', { name: question }).click()
    await change()
    await button(page, 'Save answer').click()
    await page.getByRole('tab', { name: 'Discover' }).click()
    // Discover reopens the unfinished section first.
    await button(page, 'All sections').click()
    await expect(panel(page)).toContainText(shown)
    await page.getByRole('button', { name: question }).click()
    await button(page, 'Clear answer').click()
    await expect(page.getByRole('status')).toHaveText('Answer cleared')
    await expect(panel(page)).not.toContainText(shown)
  }
  await page.reload()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'All sections').click()
  await expect(panel(page)).toContainText('1 of 8 answered')
  await expect(panel(page)).toContainText('I need time first')
})

test('a guess shows its question beside the answer until it is confirmed', async ({ page }) => {
  await openSection(page, 'Personality and communication')
  const ask = 'This is your guess. You can ask Mika: “After a long week, what kind of time helps you recharge?”'
  await page.getByRole('radio', { name: 'Quiet time alone' }).check()
  await expect(panel(page)).not.toContainText(ask)
  await save(page, 'It is my guess')
  await expect(panel(page)).toContainText(ask)
  await button(page, 'All sections').click()
  await expect(panel(page)).toContainText(ask)
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(panel(page)).toContainText('It is my guess')
  await expect(panel(page)).toContainText(ask)
  await button(page, 'Settings').click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toContainText('Hula ko lang')
  await expect(panel(page)).toContainText('Puwede mong itanong kay Mika: “Pagkatapos ng mahabang linggo, paano ka nakakapag-recharge?”')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'English' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Quiet time alone/ }).click()
  await save(page, 'They told me')
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(panel(page)).toContainText('Quiet time alone')
  await expect(panel(page)).not.toContainText(ask)
})

for (const source of ['I noticed it', 'It is my guess']) {
  test(`a boundary marked "${source}" says it needs confirming and only prompts to ask`, async ({ page }) => {
    await openSection(page, 'Relationship habits')
    for (const _ of [1, 2, 3, 4, 5, 6]) await button(page, 'Skip').click()
    await page.getByLabel('Your list').fill('No surprise visits')
    await save(page, source)
    const notice = 'This needs confirming. What you notice or guess is not permission.'
    await expect(panel(page)).toContainText(notice)
    await button(page, 'All sections').click()
    await expect(panel(page)).toContainText(source)
    await expect(panel(page)).toContainText(notice)
    await expectAccessibleAt320(page)
    await page.getByRole('tab', { name: 'Insights' }).click()
    await expect(panel(page)).toContainText('Are there boundaries you’d like me to know and respect?')
    await expect(panel(page)).toContainText(notice)
    // Every category only asks its own unanswered questions. The boundary is a reason once, for its own question.
    for (const name of ['Relationship activities', 'Communication tips', 'Emotional support', 'Date ideas', 'Gift suggestions']) {
      const category = panel(page).locator('section.category', { has: page.getByRole('heading', { name }) })
      await expect(category).toContainText('Not answered yet')
      await expect(category).not.toContainText('Because')
    }
    await expect(panel(page).getByRole('heading', { name: 'Because' })).toHaveCount(1)
  })
}

async function openDetails(page: Page) {
  await button(page, 'Settings').click()
  return page.getByRole('dialog')
}

test('editing the nickname and pronouns changes the wording and keeps the answer', async ({ page }) => {
  await onboard(page)
  await answer(page, 'Time alone first', 'They told me')
  await expect(panel(page)).toContainText('Let them know')
  const settings = await openDetails(page)
  await expect(settings.getByLabel('Nickname')).toHaveValue('Mika')
  await settings.getByLabel('Nickname').fill(' ')
  await settings.getByRole('radio', { name: 'She / her' }).check()
  await button(page, 'Save details').click()
  await expect(settings.getByRole('alert')).toHaveText('Enter a nickname to continue.')
  await settings.getByLabel('Nickname').fill('Miks')
  await button(page, 'Save details').click()
  await expect(settings).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Saved on this device')
  const check = async () => {
    await expect(page.getByRole('heading', { name: 'Give Miks a little room' })).toBeVisible()
    await expect(panel(page)).toContainText('Let her know')
    await expect(panel(page)).toContainText('Time alone first')
    await expect(panel(page)).toContainText('They told me')
  }
  await check()
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await check()
})

for (const temporary of [false, true]) {
  test(`failed profile details stay in the form for ${temporary ? 'a temporary session' : 'retry'}`, async ({ page }) => {
    await onboard(page)
    await button(page, 'Cancel').click()
    const settings = await openDetails(page)
    await settings.getByLabel('Nickname').fill('Miks')
    await page.evaluate(denyNextWrite)
    await button(page, 'Save details').click()
    await expect(settings.getByRole('alert')).toHaveText('Couldn’t save. What you entered is still here.')
    await expect(settings.getByLabel('Nickname')).toHaveValue('Miks')
    await button(page, temporary ? 'Use temporary session' : 'Retry').click()
    await expect(settings).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Miks & me' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: temporary ? 'Mika & me' : 'Miks & me' })).toBeVisible()
  })
}

for (const keep of [true, false]) {
  test(`profile details changed in another tab can be ${keep ? 'kept' : 'replaced'}`, async ({ page, context }) => {
    await onboard(page)
    await button(page, 'Cancel').click()
    const settings = await openDetails(page)
    await settings.getByLabel('Nickname').fill('Miks')
    const other = await context.newPage()
    await other.goto('/')
    await (await openDetails(other)).getByLabel('Nickname').fill('Mikay')
    await button(other, 'Save details').click()
    await expect(other.getByRole('heading', { name: 'Mikay & me' })).toBeVisible()
    await button(page, 'Save details').click()
    await expect(settings.getByRole('alert')).toHaveText('These details changed in another tab. Your draft is still here and wasn’t saved.')
    await expect(settings.getByRole('region', { name: 'Compare details' })).toContainText('Mikay')
    await expectAccessibleAt320(page)
    await button(page, keep ? 'Keep stored details' : 'Save my draft').click()
    const nickname = keep ? 'Mikay' : 'Miks'
    await expect(page.getByRole('heading', { name: nickname + ' & me' })).toBeVisible()
    await expect(other.getByRole('heading', { name: nickname + ' & me' })).toBeVisible()
  })
}

test('opening Settings does not discard an unsaved section answer', async ({ page }) => {
  await openSection(page, 'Relationship habits')
  await page.getByRole('checkbox', { name: 'Thoughtful gifts' }).check()
  await openDetails(page)
  await page.getByLabel('Nickname').fill('Miks')
  await button(page, 'Save details').click()
  await expect(page.getByRole('heading', { name: 'How does Miks usually show affection to you?' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Thoughtful gifts' })).toBeChecked()
  await expect(panel(page)).toContainText('You have changes that aren’t saved yet.')
})

test('profile details can be edited with the keyboard alone', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await button(page, 'Settings').press('Enter')
  const settings = page.getByRole('dialog')
  const tabTo = async (target: ReturnType<Page['getByRole']>) => {
    for (let presses = 0; presses < 10; presses++) {
      if (await target.evaluate(element => element === document.activeElement)) return
      await page.keyboard.press('Tab')
    }
    await expect(target).toBeFocused()
  }
  await tabTo(settings.getByLabel('Nickname'))
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Miks')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await tabTo(button(page, 'Save details'))
  await page.keyboard.press('Enter')
  await expect(settings).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Miks & me' })).toBeVisible()
  await expect(button(page, 'Settings')).toBeFocused()
  await button(page, 'Settings').press('Enter')
  await expect(settings.getByRole('radio', { name: 'She / her' })).toBeChecked()
})
