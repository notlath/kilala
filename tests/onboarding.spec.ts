import { expect, test } from '@playwright/test'
import { appAlert, answer, hardDayEntry, onboard } from './journey'

test('welcome explains the audience and storage before anything is saved', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('main')).toContainText('For adults 18 and older.')
  await expect(page.getByRole('main')).toContainText('Anyone using this browser profile may see your answers.')
  await expect(page.getByRole('main')).toContainText('Clearing site data can erase your answers')
})

test('the first question is three interactions from welcome and needs only a nickname', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByLabel('Nickname')).toBeFocused()
  await page.keyboard.type('Mika')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('dialog', { name: 'When Mika has a hard day, what helps most?' })).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(6)
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
})

test('a blank nickname is refused with a message', async ({ page }) => {
  await onboard(page, '   ')
  await expect(appAlert(page)).toHaveText('Enter a nickname to continue.')
  await expect(page.getByLabel('Nickname')).toHaveAttribute('aria-invalid', 'true')
})

test('a guest with no answers sees conversation starters only', async ({ page }) => {
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('tab', { name: 'Insights' }).click()
  const insights = page.getByRole('tabpanel')
  await expect(insights).toContainText('What made you smile this week?')
  await expect(insights).not.toContainText('Because')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mika & me' })).toBeVisible()
})

test('pronouns change the wording and nothing else', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByLabel('Nickname').fill('Mika')
  await page.getByRole('radio', { name: 'He / him' }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('tabpanel')).toContainText('Let him know you’re around')
})

test('several choices and a note are restored with their source after a refresh', async ({ page }) => {
  await onboard(page)
  await page.getByRole('checkbox', { name: 'Someone who listens' }).check()
  await page.getByLabel('Note').fill('Lalo na after exams')
  await answer(page, 'Physical comfort', 'I noticed it')
  await expect(page.getByRole('tabpanel')).toContainText('You noticed this.')
  await page.reload()
  await page.getByRole('button', { name: hardDayEntry }).click()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await expect(page.getByRole('checkbox', { name: 'Someone who listens' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'I noticed it' })).toBeChecked()
  await expect(page.getByLabel('Note')).toHaveValue('Lalo na after exams')
})

test('changing language in Settings keeps the answer and survives a refresh', async ({ page }) => {
  await onboard(page)
  await answer(page, 'Time alone first', 'They told me')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tabpanel')).toContainText('Bigyan muna ng space si Mika')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
  await expect(page.getByRole('tabpanel')).toContainText('Sinabi niya sa akin')
})
