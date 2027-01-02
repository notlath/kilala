import { expect, test } from '@playwright/test'
import { answer, onboard } from './journey'

test.beforeEach(async ({ page }) => {
  await onboard(page)
  await page.getByLabel('Note').fill('Sample')
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
})

test('an already aborted request preserves the original error', async ({ page }) => {
  const name = await page.evaluate(async () => {
    const { transact, request } = await import('/src/store/database.ts')
    return transact(['settings'], 'readwrite', async transaction => {
      const settings = transaction.objectStore('settings')
      await request(settings.add({ key: 'locale', value: 'fil' }))
      const duplicate = settings.add({ key: 'locale', value: 'en' })
      duplicate.addEventListener('error', () => transaction.abort())
      await request(duplicate)
    }).catch(error => error.name)
  })
  expect(name).toBe('ConstraintError')
})

test('a blocked upgrade waits, preserves the seed and rejects an older client', async ({ page }) => {
  const blocker = await page.context().newPage()
  await blocker.goto('/')
  await blocker.evaluate(async () => {
    const { request } = await import('/src/store/database.ts')
    const db = await request(indexedDB.open('kilala'))
    window.addEventListener('pagehide', () => db.close())
  })
  const upgraded = page.evaluate(async () => {
    const { openDatabase, upgrades, request } = await import('/src/store/database.ts')
    const db = await openDatabase([...upgrades, database => { database.createObjectStore('extra') }])
    const answers = await request(db.transaction('answers').objectStore('answers').getAll())
    db.close()
    return answers
  })
  await expect(page.getByText(/Close the other Kilala tab/)).toBeVisible()
  await blocker.close()
  expect(await upgraded).toMatchObject([{ note: 'Sample', revision: 1, source: 'confirmed' }])
  await page.reload()
  await expect(page.getByText(/newer version/)).toBeVisible()
})

for (const failure of ['interrupted', 'unknown value', 'bad revision']) {
  test(`${failure} rolls back a seeded upgrade`, async ({ page }) => {
    const result = await page.evaluate(async failure => {
      const { openDatabase, upgrades, request } = await import('/src/store/database.ts')
      const db = await openDatabase()
      const answers = db.transaction('answers', 'readwrite').objectStore('answers')
      const [seed] = await request(answers.getAll())
      if (failure === 'unknown value') seed.value.options = ['unknown']
      if (failure === 'bad revision') seed.revision = -1
      await request(answers.put(seed))
      db.close()
      const rejected = await openDatabase([...upgrades, (database, transaction) => {
        database.createObjectStore('extra')
        if (failure === 'interrupted') {
          transaction.objectStore('answers').clear()
          transaction.abort()
        }
      }]).then(database => { database.close(); return false }, () => true)
      const original = await request(indexedDB.open('kilala'))
      const rows = await request(original.transaction('answers').objectStore('answers').getAll())
      original.close()
      return { rejected, version: original.version, extra: original.objectStoreNames.contains('extra'), rows, seed }
    }, failure)
    expect(result).toMatchObject({ rejected: true, version: 2, extra: false, rows: [result.seed] })
  })
}

test('a version change closes the old connection and tells the guest to reopen', async ({ page }) => {
  await page.evaluate(async () => {
    const { openDatabase, upgrades } = await import('/src/store/database.ts')
    const current = await openDatabase()
    const next = await openDatabase([...upgrades, () => {}])
    next.close()
    current.close()
  })
  await expect(page.getByText(/Close this tab and reopen/)).toBeVisible()
})

for (const damaged of [null, 'cleared marker', 'flag on the self profile', 'named date', 'plan filter', 'plan filter owner', 'deleted plan reason'] as const) {
  test(`an upgrade ${damaged ? `rejects a damaged ${damaged}` : 'keeps every answer type, self-reports, flags, plan filters, deleted plan reasons, both resume positions and cleared markers'}`, async ({ page }) => {
    const outcome = await page.evaluate(async damaged => {
      const { clearAnswer, loadGuest, saveAnswer, saveFilters, saveFlag, saveResume, selfProfile } = await import('/src/store/index.ts')
      const { openDatabase, request, upgrades } = await import('/src/store/database.ts')
      const { findQuestion } = await import('/src/catalog/index.ts')
      const loaded = await loadGuest()
      if (loaded.status !== 'loaded' || !loaded.guest) throw Error('Expected a guest')
      const partner = loaded.guest.partner
      const drafts = [
        await saveAnswer(partner, findQuestion('need.asksForSupport'), { value: { type: 'single', option: null, custom: 'Sends a song' }, source: 'guess', note: '' }, 0),
        await saveAnswer(partner, findQuestion('gift.wishes'), { value: { type: 'list', entries: ['Film camera'] }, source: 'confirmed', note: '' }, 0),
        await saveAnswer(partner, findQuestion('date.birthday'), { value: { type: 'date', month: '2', day: '29', year: '' }, source: null, note: '' }, 0),
        await saveAnswer(partner, findQuestion('date.other'), { value: { type: 'dates', entries: [{ label: 'First trip', month: '2', day: '29', year: '' }] }, source: null, note: '' }, 0),
        await saveAnswer(selfProfile(partner.id), findQuestion('need.underStress'), { value: { type: 'multi', options: ['comfort'] }, source: null, note: '' }, 0),
        await clearAnswer(partner, findQuestion('need.underStress'), 1),
        await saveFlag(partner, 'need.underStress', true),
        await saveFilters({ budget: 'free', time: 'fullDay' }, partner.id),
      ]
      await saveResume('need.stressSigns', partner.id)
      await saveResume('food.favorites', partner.id, 'self')
      const db = await openDatabase()
      if (damaged === 'flag on the self profile') await request(db.transaction('askList', 'readwrite').objectStore('askList')
        .put({ profileId: selfProfile(partner.id).id, questionId: 'need.underStress' }))
      if (damaged === 'named date') {
        const answers = db.transaction('answers', 'readwrite').objectStore('answers')
        const row = await request(answers.get([partner.id, 'date.other']))
        await request(answers.put({ ...row, value: { type: 'dates', entries: [{ label: 'First trip', month: 2, day: 30, year: null }] } }))
      }
      await request(db.transaction('settings', 'readwrite').objectStore('settings')
        .put({ key: 'removedPlans', value: { 'date.sunsetWalk': damaged === 'deleted plan reason' ? 'bored' : 'limits' } }))
      if (damaged === 'cleared marker') await request(db.transaction('settings', 'readwrite').objectStore('settings')
        .put({ key: `cleared:${partner.id}:need.underStress`, value: -1 }))
      if (damaged === 'plan filter' || damaged === 'plan filter owner') await request(db.transaction('settings', 'readwrite').objectStore('settings')
        .put({ key: `filters:${damaged === 'plan filter' ? partner.id : 'someone-else'}`, value: { budget: damaged === 'plan filter' ? 'priceless' : 'free', time: null } }))
      db.close()
      return openDatabase([...upgrades, () => {}]).then(async upgraded => {
        const read = upgraded.transaction(['answers', 'askList', 'settings'])
        const answers = await request(read.objectStore('answers').getAllKeys())
        const settings = await request(read.objectStore('settings').getAllKeys())
        const flags = await request(read.objectStore('askList').getAllKeys())
        upgraded.close()
        return { statuses: drafts.map(draft => draft.status), answers: answers.length, settings: settings.length, flags: flags.length }
      }, () => 'rejected')
    }, damaged)
    expect(outcome).toEqual(damaged ? 'rejected'
      : { statuses: Array(8).fill('committed'), answers: 5, settings: 5, flags: 1 })
  })
}
