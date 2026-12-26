import { expect, type Page } from '@playwright/test'
import type { AnswerValue, QuestionId, Source } from '../src/catalog'

// Today lists the first answer under its question. The question itself opens from "Answer this question".
export const hardDayEntry = /^When \w+ has a hard day/

// Kilala's own alerts. index.html keeps an empty one for a load failure on every page.
export const appAlert = (page: Page) => page.getByRole('alert').and(page.locator(':not(#load-failed)'))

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

export async function expectAgentPass(page: Page) {
  const result = page.locator('#result')
  // The agent runs a whole journey before it reports either PASS or an error.
  await result.filter({ hasNotText: 'Testing…' }).waitFor()
  await expect(result).toHaveText('PASS')
}

export function denyNextWrite() {
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = function () {
    IDBObjectStore.prototype.put = put
    throw new DOMException('Storage full', 'QuotaExceededError')
  }
}

export type Row = [QuestionId, Exclude<AnswerValue, { type: 'date' | 'dates' }> | { type: 'date'; month: string; day: string; year: string }, Source | null]

// Saves answers through the store, then opens Insights.
export async function openInsights(page: Page, rows: Row[]) {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  const statuses = await page.evaluate(async rows => {
    const { createGuest, saveAnswer } = await import('/src/store/index.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partner = created.guest.partner
    const results = []
    for (const [id, value, source] of rows) results.push(await saveAnswer(partner, findQuestion(id), { value, source, note: '' }, 0))
    return results.map(result => result.status)
  }, rows)
  expect(statuses.every(status => status === 'committed')).toBe(true)
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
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
