import { expect, test } from '@playwright/test'

const locales = [
  {
    language: 'English',
    start: 'Start',
    nickname: 'Nickname',
    next: 'Continue',
    advice: 'Advice, if asked for',
    timeAlone: 'Time alone first',
    guess: 'It is my guess',
    confirmed: 'They told me',
    save: 'Save answer',
    edit: 'Edit answer',
    saved: 'Saved on this device',
    ask: 'When you’ve had a rough day, what helps you most?',
    space: 'Give Mika a little room',
    because: 'When Mika has a hard day, what helps most?',
    insights: 'Insights',
  },
  {
    language: 'Taglish',
    start: 'Magsimula',
    nickname: 'Nickname',
    next: 'Magpatuloy',
    advice: 'Advice, kung hihingin',
    timeAlone: 'Time alone muna',
    guess: 'Hula ko lang',
    confirmed: 'Sinabi niya sa akin',
    save: 'I-save ang sagot',
    edit: 'Baguhin ang sagot',
    saved: 'Na-save sa device na ito',
    ask: 'Kapag stressful ang araw mo, ano ang nakakatulong sa ’yo?',
    space: 'Bigyan muna ng space si Mika',
    because: 'Kapag mahirap ang araw ni Mika, ano ang pinakanakakatulong?',
    insights: 'Insights',
  },
]

for (const text of locales) {
  test(`a corrected guess about a hard day becomes an explained suggestion in ${text.language}`, async ({ page }) => {
    await page.goto('/')
    await page.getByRole('radio', { name: text.language }).click()
    await page.getByRole('button', { name: text.start }).click()
    await page.getByLabel(text.nickname).fill('Mika')
    await page.getByRole('button', { name: text.next }).click()

    await page.getByRole('checkbox', { name: text.advice }).check()
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
    await page.getByRole('radio', { name: text.guess }).check()
    await page.getByRole('button', { name: text.save }).click()

    const insights = page.getByRole('tabpanel', { name: text.insights })
    await expect(page.getByRole('status')).toHaveText(text.saved)
    await expect(insights).toContainText(text.ask)
    await expect(insights).toContainText(text.guess)

    await insights.getByRole('button', { name: text.edit }).click()
    await expect(page.getByRole('checkbox', { name: text.advice })).toBeChecked()
    await expect(page.getByRole('radio', { name: text.guess })).toBeChecked()
    await page.getByRole('checkbox', { name: text.advice }).uncheck()
    await page.getByRole('checkbox', { name: text.timeAlone }).check()
    await page.getByRole('radio', { name: text.confirmed }).check()
    await page.getByRole('button', { name: text.save }).click()

    const expectSuggestion = async () => {
      await expect(insights.getByRole('heading', { name: text.space })).toBeVisible()
      await expect(insights).toContainText(text.because)
      await expect(insights).toContainText(text.timeAlone)
      await expect(insights).toContainText(text.confirmed)
      await expect(insights).not.toContainText(text.ask)
      await expect(insights).not.toContainText(text.advice)
    }
    await expectSuggestion()
    await page.reload()
    await page.getByRole('tab', { name: text.insights }).click()
    await expectSuggestion()
  })
}
