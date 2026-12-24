import type { Page } from '@playwright/test'

export async function onboard(page: Page, nickname = 'Mika') {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByLabel('Nickname').fill(nickname)
  await page.getByRole('button', { name: 'Continue' }).click()
}

export async function answer(page: Page, choice: string, source: string) {
  await page.getByRole('checkbox', { name: choice }).check()
  await page.getByRole('radio', { name: source }).check()
  await page.getByRole('button', { name: 'Save answer' }).click()
}
