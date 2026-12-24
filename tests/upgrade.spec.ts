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
    expect(result).toMatchObject({ rejected: true, version: 1, extra: false, rows: [result.seed] })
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
