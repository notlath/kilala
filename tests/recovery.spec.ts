import { production } from './production'
import { expect, test } from '@playwright/test'
import { answer, denyNextWrite, hardDayEntry, onboard, pauseNextOpen } from './journey'

test.use({ baseURL: production, viewport: { width: 320, height: 680 } })

test('a competing commit preserves an Insights draft and requires a fresh comparison', async ({ page, context }) => {
  await onboard(page)
  await answer(page, 'Advice, if asked for', 'It is my guess')
  const edit = page.getByRole('button', { name: 'Edit answer' })
  await edit.click()
  await page.getByRole('checkbox', { name: /Advice/ }).uncheck()
  await page.getByRole('checkbox', { name: 'Physical comfort' }).check()
  await page.getByRole('radio', { name: 'I noticed it' }).check()
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: hardDayEntry }).click()
  await other.getByRole('checkbox', { name: /Advice/ }).uncheck()
  await answer(other, 'Time alone first', 'They told me')
  await expect(other.getByText('Give Mika a little room')).toBeVisible()
  await page.getByRole('button', { name: 'Save answer' }).click()
  const comparison = page.getByRole('region', { name: 'Compare answers' })
  await expect(comparison).toContainText('Time alone first')
  await expect(comparison).toContainText('They told me')
  await expect(comparison).toContainText('Physical comfort')
  await expect(comparison).toContainText('I noticed it')
  expect(await page.getByRole('dialog').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
  await other.locator('.detail', { hasText: 'Give Mika a little room' }).getByRole('button', { name: 'Edit answer' }).click()
  await other.getByRole('checkbox', { name: 'Time alone first' }).uncheck()
  await answer(other, 'Practical help', 'They told me')
  await expect(other.getByRole('heading', { name: 'Take one task off Mika’s hands' })).toBeVisible()
  const draft = comparison.getByRole('button', { name: 'Save my draft' })
  await draft.press('Enter')
  await expect(comparison).toContainText('Practical help')
  await draft.press('Enter')
  await expect(other.getByRole('tabpanel')).toContainText('Physical comfort')
  await expect(page.getByText('Offer Mika a hug')).toBeVisible()
})

for (const temporary of [false, true]) {
  test(`quota denial keeps the draft for ${temporary ? 'a temporary session' : 'retry'}`, async ({ page }) => {
    await onboard(page)
    await page.evaluate(denyNextWrite)
    await page.getByLabel('Note').fill('Test note')
    await answer(page, 'Time alone first', 'They told me')
    await expect(page.getByLabel('Note')).toHaveValue('Test note')
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
    await page.getByRole('button', { name: temporary ? 'Use temporary session' : 'Retry' }).press('Enter')
    await expect(page.getByText('Give Mika a little room')).toBeVisible()
    await expect(page.getByRole('status')).toContainText(temporary ? 'Temporary session' : 'Saved on this device')
    await page.reload()
    await expect(temporary ? page.getByText('Nothing saved yet.') : page.getByRole('button', { name: hardDayEntry })).toBeVisible()
  })
}

test('unavailable storage at startup allows temporary onboarding without a persistence claim', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { value: class {
      constructor() { throw new DOMException('Denied', 'SecurityError') }
    } })
    IDBFactory.prototype.open = () => { throw new DOMException('Denied', 'SecurityError') }
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  await expect(page.getByText(/Saved in this browser/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByLabel('Nickname').fill('Mika')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('checkbox', { name: 'Time alone first' }).check()
  await page.getByRole('radio', { name: 'They told me' }).check()
  await page.getByRole('button', { name: 'Use in this tab' }).click()
  await expect(page.getByRole('status')).toContainText('Temporary session')
  await expect(page.getByText('Saved on this device')).toHaveCount(0)
})

test('a failed language change can be retried inside Settings', async ({ page }) => {
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.evaluate(denyNextWrite)
  await page.getByRole('radio', { name: 'Taglish' }).click()
  const settings = page.getByRole('dialog')
  await expect(settings.getByRole('alert')).toContainText('Hindi na-save')
  await settings.getByRole('button', { name: 'Subukan ulit' }).press('Enter')
  await expect(settings.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
})

test('keeping the stored answer closes the editor without overwriting it', async ({ page, context }) => {
  await onboard(page)
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: 'Answer this question' }).click()
  await answer(other, 'Time alone first', 'They told me')
  await expect(other.getByRole('status')).toHaveText('Saved on this device')
  await answer(page, 'Physical comfort', 'I noticed it')
  await page.getByRole('button', { name: 'Keep stored answer' }).press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Time alone first')).toBeVisible()
  await expect(page.getByRole('status')).toBeEmpty()
})

test('an unknown stored locale falls back to English without replacing guest data', async ({ page }) => {
  await onboard(page)
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.evaluate(() => new Promise<void>(resolve => {
    const open = indexedDB.open('kilala')
    open.onsuccess = () => {
      const transaction = open.result.transaction('settings', 'readwrite')
      transaction.objectStore('settings').put({ key: 'locale', value: 'zz' })
      transaction.oncomplete = () => { open.result.close(); resolve() }
    }
  }))
  await page.reload()
  await expect(page.getByText('Time alone first')).toBeVisible()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('button', { name: 'Delete all data' })).toBeVisible()
})

for (const dialog of [true, false]) {
  test(`pending save protects the ${dialog ? 'dialog' : 'section'} draft through quota failure`, async ({ page }) => {
    await onboard(page)
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    if (!dialog) {
      await button('Cancel').click()
      await page.getByRole('tab', { name: 'Discover' }).click()
      await button('Start: Emotional needs').click()
    }
    const note = page.getByLabel('Note')
    await note.fill('Submitted')
    await page.getByRole('checkbox', { name: 'Time alone first' }).check()
    await page.getByRole('radio', { name: 'They told me' }).check()
    await page.evaluate(pauseNextOpen)
    await button('Save answer').click()
    await expect(page).toHaveTitle('Paused')
    await expect(button('Save answer')).toBeFocused()
    await note.focus()
    await page.keyboard.insertText('Extra')
    await expect(note).toHaveValue('Submitted')
    await expect(button(dialog ? 'Cancel' : 'Skip')).toBeDisabled()
    if (dialog) await page.keyboard.press('Escape')
    else await expect(button('All sections')).toBeDisabled()
    await page.evaluate(denyNextWrite)
    await page.evaluate(() => window.dispatchEvent(new Event('resume')))
    await expect(button('Retry')).toBeVisible()
    await expect(note).toHaveValue('Submitted')
    await button('Retry').click()
    await expect(page.getByRole('status')).toHaveText('Saved on this device')
  })
}
