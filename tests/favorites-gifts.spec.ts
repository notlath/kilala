import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { onboard } from './journey'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const discoverPanel = (page: Page) => page.getByRole('tabpanel', { name: 'Discover' })

async function openDiscoverSection(page: Page, startLabel: string) {
  await onboard(page)
  await button(page, 'Cancel').click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, startLabel).click()
}

test('food restrictions enforce confirmed-only source, avoid asking for reasons, and survive reload', async ({ page }) => {
  await openDiscoverSection(page, 'Start: Food and dining')
  for (const _ of [0, 1, 2, 3]) await button(page, 'Skip').click()

  await expect(page.getByRole('heading', { name: 'Which foods does Mika avoid or not eat?' })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(1)
  await expect(page.getByRole('radio', { name: 'They told me' })).not.toBeChecked()
  await expect(page.getByLabel('Note (optional)')).toHaveAccessibleDescription(
    /List foods to avoid only—do not enter reasons, health, or religious details\./,
  )

  await page.getByLabel('Your list').fill('Shellfish\nPeanuts')
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await button(page, 'All sections').click()

  await expect(discoverPanel(page)).toContainText('Shellfish · Peanuts')
  await expect(discoverPanel(page)).toContainText('They told me')
  await page.reload()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByLabel('Your list')).toHaveValue('Shellfish\nPeanuts')
  await expect(page.getByRole('radio', { name: 'They told me' })).toBeChecked()
  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).toContainText('Shellfish · Peanuts')
  await expect(discoverPanel(page)).toContainText('They told me')
})

test('eligible guessed favorites show partner question and projection prompt in English and Taglish until confirmed', async ({ page }) => {
  await openDiscoverSection(page, 'Start: Food and dining')
  await page.getByLabel('Your list').fill('Sinigang\nHalo-halo')
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await button(page, 'Save answer').click()

  const askEn = 'What are your favorite foods or comfort dishes?'
  const projectionEn = 'Is this what Mika likes, or what you like?'
  await expect(discoverPanel(page)).toContainText(askEn)
  await expect(discoverPanel(page)).toContainText(projectionEn)

  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).toContainText(askEn)
  await expect(discoverPanel(page)).toContainText(projectionEn)

  await page.getByRole('tab', { name: 'Today' }).click()
  const todayPanel = page.getByRole('tabpanel', { name: 'Today' })
  await expect(todayPanel).toContainText('Sinigang · Halo-halo')
  await expect(todayPanel).toContainText(askEn)
  await expect(todayPanel).toContainText(projectionEn)

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await expect(todayPanel).toContainText('Sinigang · Halo-halo')
  await expect(todayPanel).toContainText('Ano ang mga paborito mong pagkain o comfort food?')
  await expect(todayPanel).toContainText('Ito ba talaga ang gusto ni Mika, o ito ang gusto mo?')

  await todayPanel.getByRole('button', { name: /Pagkain at kainan/ }).click()
  await page.getByRole('radio', { name: 'Sinabi niya sa akin' }).check()
  await button(page, 'I-save ang sagot').click()
  await page.getByRole('tab', { name: 'Today' }).click()
  await expect(todayPanel).toContainText('Sinigang · Halo-halo')
  await expect(todayPanel).toContainText('Sinabi niya sa akin')
  await expect(todayPanel).not.toContainText('Ito ba talaga ang gusto ni Mika, o ito ang gusto mo?')
  await page.reload()
  await expect(todayPanel).toContainText('Sinigang · Halo-halo')
  await expect(todayPanel).not.toContainText('Ito ba talaga ang gusto ni Mika, o ito ang gusto mo?')
})

test('non-favorite guesses do not show the projection prompt', async ({ page }) => {
  await openDiscoverSection(page, 'Start: Food and dining')
  for (const _ of [0, 1, 2]) await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'Which foods does Mika dislike?' })).toBeVisible()
  await page.getByLabel('Your list').fill('Okra')
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await button(page, 'Save answer').click()
  await expect(discoverPanel(page)).not.toContainText('Is this what Mika likes, or what you like?')
  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).toContainText('Okra')
  await expect(discoverPanel(page)).not.toContainText('Is this what Mika likes, or what you like?')
})

test('gifts, entertainment and lifestyle support no-gifts, custom text, edits, clearing and reload', async ({ page }) => {
  await openDiscoverSection(page, 'Start: Gifts and occasions')
  await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'What kinds of gifts does Mika usually like?' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Prefers no gifts' }).check()
  await page.getByLabel('Something else (optional)').fill('Handwritten letter\n{nickname}’s playlist')
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')

  await page.getByRole('checkbox', { name: 'Books' }).check()
  await page.getByLabel('Something else (optional)').fill('Handwritten letter\nLocal zines')
  await page.getByRole('radio', { name: 'I noticed it' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()

  await expect(discoverPanel(page)).toContainText('Books · Prefers no gifts · Handwritten letter · Local zines')
  await expect(discoverPanel(page)).toContainText('I noticed it')
  await page.reload()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByRole('checkbox', { name: 'Prefers no gifts' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Books' })).toBeChecked()
  await expect(page.getByLabel('Something else (optional)')).toHaveValue('Handwritten letter\nLocal zines')
  await expect(page.getByRole('radio', { name: 'I noticed it' })).toBeChecked()
  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).toContainText('Books · Prefers no gifts · Handwritten letter · Local zines')
  await expect(discoverPanel(page)).toContainText('I noticed it')

  await discoverPanel(page).getByRole('button', { name: /What kinds of gifts does Mika usually like/ }).click()
  await button(page, 'Clear answer').click()
  await expect(page.getByRole('status')).toHaveText('Answer cleared')
  await expect(discoverPanel(page)).not.toContainText('Local zines')
  await page.reload()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByLabel('Something else (optional)')).toHaveValue('')
  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).not.toContainText('Local zines')

  await button(page, 'Start: Entertainment').click()
  await button(page, 'Skip').click()
  await page.getByRole('checkbox', { name: 'Anime' }).check()
  await page.getByLabel('Something else (optional)').fill('Slice of life')
  await page.getByRole('radio', { name: 'I noticed it' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).toContainText('Anime · Slice of life')

  await button(page, 'Start: Lifestyle and hobbies').click()
  for (const _ of [0, 1, 2]) await button(page, 'Skip').click()
  await page.getByRole('checkbox', { name: 'Food trips' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await button(page, 'All sections').click()
  await expect(discoverPanel(page)).toContainText('Food trips')
})

test('guessed favorite prompt passes axe and fits 320px with keyboard operation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 720 })
  await openDiscoverSection(page, 'Start: Food and dining')
  await page.getByLabel('Your list').fill('Kare-kare')
  await page.getByRole('radio', { name: 'It is my guess' }).check()
  await button(page, 'Save answer').press('Enter')
  await expect(discoverPanel(page)).toContainText('Is this what Mika likes, or what you like?')

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

  await button(page, 'All sections').press('Enter')
  await expect(discoverPanel(page)).toContainText('Is this what Mika likes, or what you like?')
  const afterClose = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(afterClose.violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})
