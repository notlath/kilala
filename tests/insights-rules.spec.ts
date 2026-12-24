import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { onboard } from './journey'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('communication and support insights respect source policy, separate generic help and footer, and update on edit/clear in English and Taglish', async ({ page }) => {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Discover' }).click()

  await button(page, 'Start: Personality and communication').click()
  for (const _ of [0, 1, 2]) await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'How does Mika prefer to discuss important topics?' })).toBeVisible()
  await page.getByRole('radio', { name: 'In person' }).check()
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await button(page, 'Save answer').click()
  for (const _ of [0, 1, 2]) await button(page, 'Next').or(button(page, 'Skip')).click()
  await expect(page.getByRole('heading', { name: 'What good news or goals does Mika have now?' })).toBeVisible()
  await page.getByLabel('Your list').fill('Finished a 5K run')
  await page.getByRole('radio', { name: 'I noticed it' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'Finish section').click()

  await button(page, 'Start: Emotional needs').click()
  for (const _ of [0, 1, 2]) await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'What is demanding for Mika at this time?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Work or study' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()

  await page.getByRole('tab', { name: 'Insights' }).click()
  const insights = page.getByRole('tabpanel', { name: 'Insights' })
  await expect(insights.getByRole('heading', { name: 'Communication tips' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Emotional support' })).toBeVisible()

  await expect(insights.getByRole('heading', { name: 'Ask how to discuss important topics' })).toBeVisible()
  await expect(insights).toContainText('Finished a 5K run')
  await expect(insights.getByRole('heading', { name: 'Take one practical task off Mika’s plate' })).toBeVisible()

  const supportGuide = insights.locator('.support-guide')
  const supportFooter = insights.locator('.support-footer')
  await expect(supportGuide).toContainText('Listen first.')
  await expect(supportGuide).not.toContainText('Because')
  await expect(supportFooter).toContainText('Kilala is not therapy.')
  await expect(supportFooter).not.toContainText('Because')

  await insights.locator('.detail', { hasText: 'Ask how to discuss important topics' })
    .getByRole('button', { name: 'Edit answer', exact: true }).click()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(insights.getByRole('heading', { name: 'Talk in person for important topics' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Ask how to discuss important topics' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await expect(insights.getByRole('heading', { name: 'Mga gabay sa komunikasyon' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Emosyonal na suporta' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Mag-usap nang personal sa mahahalagang bagay' })).toBeVisible()
  await expect(insights).toContainText('Finished a 5K run')
  await expect(supportFooter).toContainText('Hindi therapy ang Kilala.')

  await insights.locator('.detail', { hasText: 'Finished a 5K run' })
    .getByRole('button', { name: 'Baguhin ang sagot', exact: true }).click()
  await button(page, 'Burahin ang sagot').click()
  await expect(insights).not.toContainText('Finished a 5K run')
})

test('populated communication and support insights pass axe and fit 320px with keyboard access', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 720 })
  await onboard(page)
  await page.getByRole('checkbox', { name: 'Time alone first' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').press('Enter')

  const insights = page.getByRole('tabpanel', { name: 'Insights' })
  await expect(insights.getByRole('heading', { name: 'Give Mika a little room' })).toBeVisible()
  await expect(insights.getByRole('heading', { name: 'Hold off on solutions unless asked' })).toBeVisible()
  await expect(insights.locator('.support-footer')).toContainText('Kilala is not therapy.')
  await expect(insights.locator('.support-guide')).toHaveCount(0)

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})
