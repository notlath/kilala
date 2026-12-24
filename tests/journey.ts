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

export function pauseNextOpen() {
  const open = IDBFactory.prototype.open
  IDBFactory.prototype.open = function (name, version) {
    IDBFactory.prototype.open = open
    const request = open.call(this, name, version)
    request.addEventListener('success', event => {
      event.stopImmediatePropagation()
      window.addEventListener('resume', () => request.dispatchEvent(new Event('success')), { once: true })
      document.title = 'Paused'
    }, { once: true })
    return request
  }
}
