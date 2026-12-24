import { expect, test } from '@playwright/test'
import type { Source } from '../src/catalog'
import { answer, onboard } from './journey'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
})

test('saveAnswer commits revisions, refuses stale ones and rejects invalid drafts', async ({ page }) => {
  const outcome = await page.evaluate(async () => {
    const { createGuest, loadGuest, saveAnswer } = await import('/src/store/index.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const created = await createGuest({ nickname: ' Mika ', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partner = created.guest.partner
    const question = findQuestion('need.underStress')
    const save = (option: string, source: Source | null, revision: number) =>
      saveAnswer(partner, question, { value: { type: 'multi', options: [option] }, source, note: '' }, revision)
    const results = [
      await save('advice', 'guess', 0),
      await save('timeAlone', 'confirmed', 1),
      await save('listen', 'observed', 1),
      await save('listen', null, 2),
    ]
    return { nickname: partner.nickname, results, loaded: await loadGuest() }
  })
  const committed = { questionId: 'need.underStress', value: { options: ['timeAlone'] }, source: 'confirmed', revision: 2 }
  expect(outcome.nickname).toBe('Mika')
  expect(outcome.results).toMatchObject([
    { status: 'committed', answer: { revision: 1, source: 'guess' } },
    { status: 'committed', answer: committed },
    { status: 'conflict', current: committed },
    { status: 'invalid', issues: ['source-required'] },
  ])
  expect(outcome.loaded).toMatchObject({ status: 'loaded', guest: { answers: { 'need.underStress': committed } } })
})

test('a second tab finishing onboarding adopts the existing guest', async ({ page }) => {
  const nicknames = await page.evaluate(async () => {
    const { createGuest } = await import('/src/store/index.ts')
    const created = [
      await createGuest({ nickname: 'Mika', pronouns: null }),
      await createGuest({ nickname: 'Alex', pronouns: null }),
    ]
    return created.map(result => result.status === 'committed' && result.guest.partner.nickname)
  })
  expect(nicknames).toEqual(['Mika', 'Mika'])
})

test('a transaction that aborts after the write is never announced as saved', async ({ page }) => {
  await onboard(page)
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value: unknown) {
      const request = put.call(this, value)
      request.addEventListener('success', () => this.transaction.abort())
      return request
    }
  })
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('alert')).toHaveText('Couldn’t save. Your draft is still here.')
  await expect(page.getByRole('checkbox', { name: 'Time alone first' })).toBeChecked()
  await expect(page.getByText('Saved on this device')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Answer this question' })).toBeVisible()
})

test('a cleared answer stays cleared, and a stale tab cannot overwrite what replaced it', async ({ page }) => {
  const outcome = await page.evaluate(async () => {
    const { clearAnswer, createGuest, loadGuest, saveAnswer } = await import('/src/store/index.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partner = created.guest.partner
    const question = findQuestion('need.underStress')
    const save = (option: string, revision: number) =>
      saveAnswer(partner, question, { value: { type: 'multi', options: [option] }, source: 'guess', note: '' }, revision)
    return {
      saved: await save('advice', 0),
      staleClear: await clearAnswer(partner, question, 0),
      cleared: await clearAnswer(partner, question, 1),
      afterClear: await loadGuest(),
      resurrected: await save('advice', 1),
      replaced: await save('timeAlone', 0),
      staleSave: await save('advice', 1),
      staleClearAgain: await clearAnswer(partner, question, 1),
      final: await loadGuest(),
    }
  })
  expect(outcome).toMatchObject({
    saved: { status: 'committed', answer: { revision: 1 } },
    staleClear: { status: 'conflict', current: { revision: 1 } },
    cleared: { status: 'committed' },
    resurrected: { status: 'conflict', current: null },
    replaced: { status: 'committed', answer: { revision: 2 } },
    staleSave: { status: 'conflict', current: { value: { options: ['timeAlone'] } } },
    staleClearAgain: { status: 'conflict', current: { value: { options: ['timeAlone'] } } },
    final: { guest: { answers: { 'need.underStress': { value: { options: ['timeAlone'] }, revision: 2 } } } },
  })
  expect(outcome.afterClear).toMatchObject({ status: 'loaded', guest: { answers: {} } })
  expect(JSON.stringify(outcome.afterClear)).not.toContain('advice')
})

test('the resume position is stored apart from answers and can be removed', async ({ page }) => {
  const positions = await page.evaluate(async () => {
    const { loadGuest, saveResume } = await import('/src/store/index.ts')
    const read = async () => {
      const loaded = await loadGuest()
      return loaded.status === 'loaded' && loaded.resume
    }
    const before = await read()
    await saveResume('need.stressSigns')
    const during = await read()
    await saveResume(null)
    return [before, during, await read()]
  })
  expect(positions).toEqual([null, 'need.stressSigns', null])
})
