import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations).toEqual([])
  const overflow = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('[role="dialog"]')]
      .map(element => element.scrollWidth - element.clientWidth))
  expect(Math.max(...overflow)).toBe(0)
}

for (const width of [320, 1280]) {
  for (const language of ['English', 'Taglish']) {
    test(`every screen passes axe and fits ${width}px in ${language}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 720 })
      await page.goto('/')
      await page.getByRole('radio', { name: language }).click()
      await expectAccessible(page)
      await page.getByRole('main').getByRole('button').click()
      await page.getByRole('textbox').fill('Maximiliana-Bernadette-Consolacion')
      await expectAccessible(page)
      await page.keyboard.press('Enter')
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.getByRole('dialog').locator('[type=submit]').click()
      await expect(page.getByRole('alert')).not.toBeEmpty()
      await expectAccessible(page)
      await page.keyboard.press('Escape')
      for (const tab of await page.getByRole('tab').all()) {
        await tab.click()
        await expectAccessible(page)
      }
      await page.getByRole('tabpanel').getByRole('button').click()
      await page.getByRole('checkbox').nth(3).check()
      await page.getByRole('radio').last().check()
      await page.getByRole('dialog').locator('[type=submit]').click()
      await expect(page.getByRole('status')).not.toBeEmpty()
      for (const tab of await page.getByRole('tab').all()) {
        await tab.click()
        await expectAccessible(page)
      }
      await page.getByRole('button', { name: 'Settings' }).click()
      await expectAccessible(page)
    })
  }
}

test('the whole journey works with the keyboard alone', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  const tabTo = async (name: string) => {
    for (let presses = 0; presses < 20; presses++) {
      await page.keyboard.press('Tab')
      const focused = page.locator(':focus')
      if (await focused.count() && await focused.and(page.getByLabel(name).or(page.getByRole('button', { name }))).count()) return
    }
    throw Error(`Tab never reached ${name}`)
  }
  await tabTo('Start')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Nickname')).toBeFocused()
  await page.keyboard.type('Mika')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Answer this question' })).toBeFocused()
  await page.keyboard.press('Enter')

  await tabTo('Time alone first')
  await page.keyboard.press('Space')
  await tabTo('They told me')
  await page.keyboard.press('Space')
  await tabTo('Save answer')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Give Mika a little room' })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
})
