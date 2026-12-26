import { expect, test } from '@playwright/test'
import type { Source } from '../src/catalog'
import { appAlert, answer, onboard } from './journey'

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
  await expect(appAlert(page)).toHaveText('Couldn’t save. Your draft is still here.')
  await expect(page.getByRole('checkbox', { name: 'Time alone first' })).toBeChecked()
  await expect(page.getByText('Saved on this device')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('Nothing saved yet.')).toBeVisible()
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
    const { createGuest, loadGuest, saveResume } = await import('/src/store/index.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partnerId = created.guest.partner.id
    const read = async () => {
      const loaded = await loadGuest()
      return loaded.status === 'loaded' && loaded.resume
    }
    const before = await read()
    await saveResume('need.stressSigns', partnerId)
    const during = await read()
    await saveResume(null, partnerId)
    return [before, during, await read()]
  })
  expect(positions).toEqual([null, 'need.stressSigns', null])
})

test('budget and time are stored for the partner profile, and an unknown band loads as unset', async ({ page }) => {
  const outcome = await page.evaluate(async () => {
    const { createGuest, loadGuest, saveFilters } = await import('/src/store/index.ts')
    const { request, transact } = await import('/src/store/database.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partnerId = created.guest.partner.id
    const read = async () => {
      const loaded = await loadGuest()
      return loaded.status === 'loaded' && loaded.guest?.filters
    }
    const before = await read()
    await saveFilters({ budget: 'upTo500', time: 'halfDay' }, partnerId, true)
    const temporary = await read()
    await saveFilters({ budget: 'upTo500', time: 'halfDay' }, partnerId)
    const saved = await read()
    await transact(['settings'], 'readwrite', transaction => request(transaction.objectStore('settings')
      .put({ key: `filters:${partnerId}`, value: { budget: 'priceless', time: null } })))
    return { before, temporary, saved, damaged: await read() }
  })
  const unset = { budget: null, time: null }
  expect(outcome).toEqual({ before: unset, temporary: unset, saved: { budget: 'upTo500', time: 'halfDay' }, damaged: unset })
})

test('every write for an erased profile is refused and leaves storage empty', async ({ page }) => {
  const outcome = await page.evaluate(async () => {
    const { clearAnswer, createGuest, loadGuest, saveAnswer, saveFilters, saveFlag, saveLocale, saveResume } = await import('/src/store/index.ts')
    const { erase } = await import('/src/store/erase.ts')
    const { request, transact } = await import('/src/store/database.ts')
    const { findQuestion } = await import('/src/catalog/index.ts')
    const created = await createGuest({ nickname: 'Mika', pronouns: null })
    if (created.status !== 'committed') throw Error(created.status)
    const partner = created.guest.partner
    const question = findQuestion('need.underStress')
    const save = (revision: number) =>
      saveAnswer(partner, question, { value: { type: 'multi', options: ['advice'] }, source: 'guess', note: '' }, revision)
    await save(0)
    const erased = await erase(partner.id, false)
    const late = await Promise.all([
      save(1),
      save(0),
      clearAnswer(partner, question, 1),
      saveResume('need.stressSigns', partner.id),
      saveResume(null, partner.id),
      saveLocale('fil', partner.id),
      saveFlag(partner, question.id, true),
      saveFlag(partner, question.id, false),
      saveFilters({ budget: 'free', time: null }, partner.id),
    ])
    const settings = await transact(['settings'], 'readonly', transaction => request(transaction.objectStore('settings').count()))
    return { erased, late: late.map(result => result?.status), settings, loaded: await loadGuest() }
  })
  expect(outcome).toMatchObject({
    erased: 'deleted',
    late: Array.from({ length: 9 }, () => 'storage-failure'),
    settings: 0,
    loaded: { guest: null, locale: null, resume: null },
  })
})

test('only a committed guest requests persistence and onboarding never waits for permission', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createGuest } = await import('/src/store/index.ts')
    let calls = 0
    navigator.storage.persist = () => {
      calls++
      return new Promise<boolean>(() => {})
    }
    const details = { nickname: 'Mika', pronouns: null }
    await createGuest(details, true)
    const before = calls
    const guest = await createGuest(details)
    return { before, calls, status: guest.status }
  })
  expect(result).toEqual({ before: 0, calls: 1, status: 'committed' })
})
