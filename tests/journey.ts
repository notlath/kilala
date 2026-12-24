import type { Page } from '@playwright/test'

// Today lists the first answer under its question. The question itself opens from "Answer this question".
export const hardDayEntry = /^When \w+ has a hard day/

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

export function denyNextWrite() {
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function () {
    IDBObjectStore.prototype.put = put
    throw new DOMException('Storage full', 'QuotaExceededError')
  }
}
