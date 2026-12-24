import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { onboard } from './journey'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const panel = (page: Page, name = 'Insights') => page.getByRole('tabpanel', { name })

test('an empty profile shows starters and a questionnaire link only, with no gaps or activities', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Insights' }).click()

  const insights = panel(page)
  await expect(insights.getByRole('heading', { name: 'Questions to start with' })).toBeVisible()
  await expect(insights).toContainText('What made you smile this week?')
  await expect(insights.getByRole('button', { name: 'Answer this question', exact: true })).toHaveCount(1)
  await expect(insights.getByRole('heading', { name: 'Relationship activities' })).toHaveCount(0)
  await expect(insights.getByRole('heading', { name: 'Questions to ask' })).toHaveCount(0)
  await expect(insights).not.toContainText('Not answered yet')
  await expect(insights).not.toContainText('Because')
})

test('activities respect policies, caring needs two values, and edits remove stale guidance in English and Taglish', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Discover' }).click()

  await button(page, 'Start: Emotional needs').click()
  for (const _ of [0, 1, 2, 3, 4]) await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'Which caring actions matter to Mika?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Kind or encouraging words' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'Next').click()

  await expect(page.getByRole('heading', { name: 'Which of Mika’s efforts deserve more thanks?' })).toBeVisible()
  await page.getByLabel('Your list').fill('Making morning coffee')
  await page.getByRole('radio', { name: 'I noticed it' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'Finish section').click()

  await button(page, 'Start: Relationship habits').click()
  await expect(page.getByRole('heading', { name: 'How does Mika usually show affection to you?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Help with tasks' }).check()
  await page.getByRole('radio', { name: 'I noticed it' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'Next').click()
  await button(page, 'Skip').click()
  await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'After a disagreement, what does Mika need?' })).toBeVisible()
  await page.getByRole('radio', { name: 'Space first, then closeness' }).check()
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'Next').click()
  await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'Which type of time together does Mika like most?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Quiet time in the same room' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()

  await page.getByRole('tab', { name: 'Insights' }).click()
  const insights = panel(page)
  const activities = insights.locator('section.category', { has: page.getByRole('heading', { name: 'Relationship activities' }) })
  await expect(activities).toBeVisible()
  await expect(activities.getByRole('heading', { name: 'Thank Mika specifically' })).toBeVisible()
  await expect(activities).toContainText('Making morning coffee')
  await expect(activities.getByRole('heading', { name: 'Share quiet time in the same room' })).toBeVisible()
  await expect(activities.getByRole('heading', { name: 'Notice when Mika helps with tasks' })).toBeVisible()
  // Only one caring value was selected, so act.caring must not fire yet.
  await expect(activities.getByRole('heading', { name: /encouraging word/i })).toHaveCount(0)
  // Guessed afterConflict becomes a confirmFirst ask under activities and is not duplicated in discovery.
  await button(page, 'Show 1 more: Relationship activities').click()
  await expect(activities.getByRole('heading', { name: 'Ask what helps Mika reconnect after a disagreement' })).toBeVisible()
  const discovery = insights.locator('section.category', { has: page.getByRole('heading', { name: 'Questions to ask' }) })
  await expect(discovery.getByText('After we disagree, what helps you feel okay again?')).toHaveCount(0)

  // Confirm afterConflict from Insights -> becomes an action that respects space.
  await activities.locator('.detail', { hasText: 'Ask what helps Mika reconnect after a disagreement' })
    .getByRole('button', { name: 'Edit answer', exact: true }).click()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(activities.getByRole('heading', { name: 'Give space first, then offer to reconnect' })).toBeVisible()
  await expect(activities.getByRole('heading', { name: 'Ask what helps Mika reconnect after a disagreement' })).toHaveCount(0)

  // Add a second caring choice (physical affection) -> both actions appear, and touch asks first.
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'All sections').click()
  await page.getByRole('button', { name: /Which caring actions matter to Mika/ }).click()
  await page.getByRole('checkbox', { name: 'Physical affection' }).check()
  await button(page, 'Save answer').click()
  await expect(activities.getByRole('heading', { name: 'Share an encouraging word with Mika' })).toBeVisible()
  // A second card of one rule comes after the first card of each other rule, so it is behind the control.
  await activities.getByRole('button', { name: /^Show \d+ more: Relationship activities$/ }).click()
  await expect(activities.getByRole('heading', { name: 'Offer gentle physical affection' })).toBeVisible()
  await expect(activities.locator('.detail', { hasText: 'Offer gentle physical affection' })).toContainText('Ask Mika first')

  // Switch to Taglish and verify both categories and clearing an answer.
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await expect(insights.getByRole('heading', { name: 'Mga gawaing pang-relasyon' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Mga tanong na puwedeng itanong' })).toBeVisible()
  // The category is still open, so the observed answer after the confirmed ones shows too.
  await expect(insights.getByRole('heading', { name: 'Magpasalamat nang partikular kay Mika' })).toBeVisible()

  await insights.locator('.detail', { hasText: 'Making morning coffee' })
    .getByRole('button', { name: 'Baguhin ang sagot', exact: true }).click()
  await button(page, 'Burahin ang sagot').click()
  await expect(insights).not.toContainText('Making morning coffee')
})

test('discovery orders flagged, guesses, stale and gaps, opens editors, and updates live across tabs', async ({ page, context }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Discover' }).click()

  // Save a confirmed answer on comm.directness (which we will backdate to be stale)
  await button(page, 'Start: Personality and communication').click()
  await button(page, 'Skip').click()
  await button(page, 'Skip').click()
  await page.getByRole('radio', { name: 'Saying it directly' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()

  // Flag habit.afterConflict (factor 12) unanswered, and save a guess on need.thanksFor (factor 6)
  await button(page, 'Start: Relationship habits').click()
  for (const _ of [0, 1, 2]) await button(page, 'Skip').click()
  await button(page, 'Ask my partner').click()
  await expect(button(page, 'Ask my partner')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'All sections').click()

  await button(page, 'Start: Emotional needs').click()
  for (const _ of [0, 1, 2, 3, 4, 5]) await button(page, 'Skip').click()
  await page.getByLabel('Your list').fill('Checking in before work')
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'Finish section').click()

  // Backdate comm.directness by 14 months so ask.stale triggers on reload.
  await page.evaluate(async () => {
    const { transact, request } = await import('/src/store/database.ts')
    await transact(['answers'], 'readwrite', async transaction => {
      const store = transaction.objectStore('answers')
      const rows = await request(store.getAll())
      const target = rows.find(row => row.questionId === 'comm.directness')
      if (!target) throw Error('Missing comm.directness answer')
      const staleTime = Date.now() - 430 * 24 * 60 * 60 * 1000
      await request(store.put({ ...target, updatedAt: staleTime }))
    })
  })
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()

  const insights = panel(page)
  const discovery = insights.locator('section.category', { has: page.getByRole('heading', { name: 'Questions to ask' }) })
  const cards = discovery.locator('article.detail')

  // Order: 0 = flagged (habit.afterConflict), 1 = guess (need.thanksFor), 2 = stale (comm.directness), 3+ = gaps (factor 2 first)
  await expect(cards.nth(0)).toContainText('After a disagreement, what does Mika need?')
  await expect(cards.nth(0)).toContainText('Not answered yet')
  await expect(cards.nth(0)).not.toContainText('Because')
  await expect(cards.nth(1)).toContainText('Which of Mika’s efforts deserve more thanks?')
  await expect(cards.nth(1)).toContainText('Checking in before work')
  await expect(cards.nth(2)).toContainText('Is this still true?')
  await expect(cards.nth(2)).toContainText('Saying it directly')
  await expect(cards.nth(2)).toContainText('They told me')
  await discovery.getByRole('button', { name: /^Show \d+ more: Questions to ask$/ }).click()
  await expect(cards.nth(3)).toContainText('What did Mika say about expectations from the relationship?')
  await expect(cards.nth(3)).toContainText('Not answered yet')
  await expect(cards.nth(3)).not.toContainText('Because')

  // Re-save stale answer from discovery -> "Is this still true?" disappears immediately.
  await cards.nth(2).getByRole('button', { name: 'Edit answer', exact: true }).click()
  await button(page, 'Save answer').click()
  await expect(discovery.getByRole('heading', { name: 'Is this still true?' })).toHaveCount(0)

  // Gifts matches no rule, so it asks its own gap, once. Answering it there opens the editor and removes the gap.
  await expect(insights.getByRole('heading', { name: 'What has Mika mentioned wanting?' })).toHaveCount(1)
  const wishesGap = insights.locator('section.category', { has: page.getByRole('heading', { name: 'Gift suggestions' }) })
    .locator('article.detail', { hasText: 'What has Mika mentioned wanting?' })
  await wishesGap.getByRole('button', { name: 'Answer this question: What has Mika mentioned wanting?', exact: true }).click()
  await page.getByLabel('Your list').fill('Ceramic mug')
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(insights.getByRole('heading', { name: 'What has Mika mentioned wanting?' })).toHaveCount(0)

  // Resolve the flagged question and guess from another tab -> both disappear at once here.
  const other = await context.newPage()
  await other.goto('/')
  await button(other, /^Ask-list/).click()
  const askDialog = other.getByRole('dialog', { name: 'Things I still want to learn' })
  await askDialog.getByRole('button', { name: 'Remove from ask-list: After a disagreement, what does Mika need?' }).click()
  await askDialog.getByRole('button', { name: /Which of Mika’s efforts deserve more thanks/ }).click()
  await other.getByRole('radio', { name: 'They told me' }).check()
  await button(other, 'Save answer').click()

  await expect(discovery.locator('article.detail', { hasText: 'After a disagreement, what does Mika need?' })).toHaveCount(0)
  await expect(discovery.locator('article.detail', { hasText: 'Which of Mika’s efforts deserve more thanks?' })).toHaveCount(0)
})

test('activities and discovery pass axe, fit 320px, work with keyboard, and expose named controls to the UI SDK agent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 720 })
  await onboard(page, 'Maximiliana-Bernadette-Consolacion')
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'Start: Emotional needs').click()
  for (const _ of [0, 1, 2, 3, 4]) await button(page, 'Skip').click()
  await page.getByRole('checkbox', { name: 'Kind or encouraging words' }).check()
  await page.getByRole('checkbox', { name: 'Physical affection' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()

  await page.getByRole('tab', { name: 'Insights' }).click()
  const insights = panel(page)
  await expect(insights.getByRole('heading', { name: 'Relationship activities' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Questions to ask' })).toBeVisible()

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

  // Verify keyboard opens a discovery gap editor and closes with Escape returning focus.
  const firstGapButton = insights.locator('section.category', { has: page.getByRole('heading', { name: 'Questions to ask' }) })
    .getByRole('button', { name: /^Answer this question:/ }).first()
  await firstGapButton.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(firstGapButton).toBeFocused()
})

test('the UI SDK agent verifies activities and discovery controls on Insights', async ({ page }) => {
  await page.goto('/tests/design-agent.html?activities')
  await expect(page.locator('#result')).not.toHaveText('Testing…')
  await expect(page.locator('#result')).toHaveText('PASS')
})
