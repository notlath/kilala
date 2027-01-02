import { expect, test, type Page, type Route } from '@playwright/test'
import { denyNextWrite, openInsights, pauseNextOpen } from './journey'

async function enable(page: Page) {
  await openInsights(page, [['life.hobbies', { type: 'list', entries: ['Walking'] }, 'confirmed']])
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await page.keyboard.press('Escape')
}

async function send(page: Page) {
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send' }).click()
}

async function reload(page: Page) {
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
}

test('a checked plan and its provenance survive reload', async ({ page }) => {
  await enable(page)
  await send(page)
  await expect(page.getByText(/Written by AI/)).toBeVisible()
  await reload(page)
  await expect(page.getByText(/Written by AI/)).toBeVisible()
  const rows = await page.evaluate(async () => {
    const { request } = await import('/src/store/database.ts')
    const db = await request(indexedDB.open('kilala'))
    const rows = await request(db.transaction('plans').objectStore('plans').getAll())
    db.close()
    return rows
  })
  expect(rows).toMatchObject([{ language: 'en', model: expect.any(String), promptVersion: 1, revisions: { 'life.hobbies': 1 } }])
})

test('another tab can delete the plan with AI off and a delayed replacement cannot restore it', async ({ page, context }) => {
  await enable(page)
  await send(page)
  await expect(page.getByText(/Written by AI/)).toBeVisible()
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('tab', { name: 'Insights' }).click()
  await expect(other.getByText(/Written by AI/)).toBeVisible()
  const held = new Promise<Route>(resolve => { void page.route('**/api/plan', route => resolve(route)) })
  await send(page)
  const route = await held
  const response = await route.fetch()
  await other.getByRole('button', { name: 'Settings', exact: true }).click()
  await other.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await other.keyboard.press('Escape')
  await expect(other.getByRole('button', { name: /Make an AI plan/ })).toHaveCount(0)
  await other.getByRole('button', { name: /Delete plan/ }).press('Enter')
  await expect(other.getByText(/Written by AI/)).toHaveCount(0)
  await route.fulfill({ response })
  await expect(page.getByText('Make time for each other.')).toHaveCount(0)
  await reload(page)
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await expect(page.getByText(/Written by AI/)).toHaveCount(0)
})

test('a saved plan keeps its language while its headings follow the app', async ({ page }) => {
  await enable(page)
  await send(page)
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.keyboard.press('Escape')
  const language = (text: string) => page.getByText(text, { exact: true }).evaluate(node => node.closest('[lang]')!.getAttribute('lang'))
  await expect(page.getByRole('button', { name: /Burahin ang plano/ })).toBeVisible()
  expect(await language('Make time for each other.')).toBe('en')
  expect(await language('Burahin ang plano')).toBe('fil')
})

test('a quota failure offers local retry without sending twice', async ({ page }) => {
  await enable(page)
  let requests = 0
  page.on('request', request => { if (request.url().endsWith('/api/plan')) requests++ })
  await page.evaluate(denyNextWrite, 'plans')
  await send(page)
  await expect(page.getByText('Make time for each other.')).toBeVisible()
  await page.getByRole('tab', { name: 'Today' }).click()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText(/Couldn’t save this plan/)).toBeVisible()
  await expect(page.getByText('Make time for each other.')).toBeVisible()
  await page.getByRole('button', { name: /Retry saving/ }).press('Enter')
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
  await reload(page)
  await expect(page.getByText(/Written by AI/)).toBeVisible()
  expect(requests).toBe(1)
})

test('a changed answer discards a plan that could not be saved', async ({ page }) => {
  await enable(page)
  await page.evaluate(denyNextWrite, 'plans')
  await send(page)
  await expect(page.getByRole('button', { name: /Retry saving/ })).toBeVisible()
  await page.getByRole('article').filter({ hasText: 'Stroll around' }).getByRole('button', { name: 'Edit answer' }).click()
  await page.getByLabel('Note').fill('New note')
  await page.getByRole('button', { name: 'Save answer' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText(/Stroll around/)).toBeVisible()
  await expect(page.getByText('Make time for each other.')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Retry saving/ })).toHaveCount(0)
})

test('a reply during deletion cannot hide that the offline copy remains', async ({ page }) => {
  await enable(page)
  const held = new Promise<Route>(resolve => { void page.route('**/api/plan', route => resolve(route)) })
  await send(page)
  const route = await held
  const response = await route.fetch()
  await page.evaluate(() => {
    const keys = CacheStorage.prototype.keys
    CacheStorage.prototype.keys = async function () {
      CacheStorage.prototype.keys = keys
      document.title = 'Records cleared'
      await new Promise(resolve => window.addEventListener('resume', resolve, { once: true }))
      throw new DOMException('Denied', 'UnknownError')
    }
  })
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page).toHaveTitle('Records cleared')
  // The aborted request may already be gone.
  await route.fulfill({ response }).catch(() => {})
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 200)))
  await page.evaluate(() => window.dispatchEvent(new Event('resume')))
  await expect(page.getByRole('alert')).toContainText('original records were removed')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
})

test('v1 data survives blocking, interrupted migration and retry', async ({ page }) => {
  await page.goto('/mark.svg')
  const result = await page.evaluate(async () => {
    const { openDatabase, upgrades, request, databaseEvents } = await import('/src/store/database.ts')
    const db = await openDatabase(upgrades.slice(0, 1))
    const stores = [...db.objectStoreNames]
    const tx = db.transaction(stores, 'readwrite')
    tx.objectStore('workspace').add({ id: 'old', createdAt: 1 })
    tx.objectStore('profiles').add({ id: 'partner', nickname: 'Mika', role: 'partner', pronouns: null })
    tx.objectStore('settings').add({ key: 'locale', value: 'fil' })
    tx.objectStore('askList').add({ profileId: 'partner', questionId: 'life.hobbies' })
    tx.objectStore('answers').add({
      profileId: 'partner', questionId: 'life.hobbies', value: { type: 'list', entries: ['Walking'] },
      revision: 2, updatedAt: 2, note: 'Sample', source: 'confirmed',
    })
    const snapshot = (database: IDBDatabase) => Promise.all(stores.map(name =>
      request(database.transaction(name).objectStore(name).getAll())))
    const before = await snapshot(db)
    db.onversionchange = null
    let blocked = false
    databaseEvents.addEventListener('blocked', () => { blocked = true; db.close() }, { once: true })
    const interrupted = await openDatabase([upgrades[0], (database, transaction) => {
      upgrades[1](database, transaction)
      transaction.objectStore('answers').clear()
      transaction.abort()
    }]).then(() => false, () => true)
    const original = await request(indexedDB.open('kilala'))
    const preserved = await snapshot(original)
    original.close()
    const next = await openDatabase()
    const after = await snapshot(next)
    next.close()
    return { before, preserved, after, blocked, interrupted, from: original.version, to: next.version }
  })
  expect(result).toEqual({
    before: result.before, preserved: result.before, after: result.before, blocked: true, interrupted: true, from: 1, to: 2,
  })
})

for (const change of ['answer', 'off and on', 'save and delete', 'erase']) {
  test(`a paused write cannot survive ${change} even without tab notifications`, async ({ page, context }) => {
    await page.addInitScript(() => { Object.defineProperty(window, 'BroadcastChannel', { value: undefined }) })
    await enable(page)
    await expect(page.getByRole('button', { name: /Make an AI plan/ })).toBeVisible()
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('tab', { name: 'Insights' }).click()
    await expect(other.getByRole('button', { name: /Make an AI plan/ })).toBeVisible()
    // Each request first opens the database for the anonymous ID. Pause the open that saves the plan.
    await page.route('**/api/plan', async route => {
      await page.evaluate(pauseNextOpen)
      await route.continue()
    })
    await send(page)
    await expect(page).toHaveTitle('Paused')
    if (change === 'answer') {
      await other.getByRole('article').filter({ hasText: 'Stroll around' }).getByRole('button', { name: 'Edit answer' }).click()
      await other.getByLabel('Note').fill('New note')
      await other.getByRole('button', { name: 'Save answer' }).click()
      await expect(other.getByRole('dialog')).toHaveCount(0)
    } else if (change === 'save and delete') {
      await send(other)
      await other.getByRole('button', { name: /Delete plan/ }).click()
      await expect(other.getByText(/Written by AI/)).toHaveCount(0)
    } else {
      await other.getByRole('button', { name: 'Settings', exact: true }).click()
      if (change === 'erase') {
        await other.getByRole('button', { name: 'Delete all data' }).click()
        await expect(other.getByRole('dialog', { name: /Mika/ })).toContainText('saved AI plans, the AI plans setting')
        await other.getByRole('button', { name: 'Delete permanently' }).click()
        await expect(other.getByText('All Kilala data deleted.')).toBeVisible()
      } else {
        const toggle = other.getByRole('checkbox', { name: 'AI plans' })
        await toggle.press('Space')
        await expect(toggle).not.toBeChecked()
        await toggle.press('Space')
        await expect(toggle).toBeChecked()
      }
    }
    await page.evaluate(() => window.dispatchEvent(new Event('resume')))
    if (change === 'erase') await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
    else await expect(page.getByText(/Saving your plan/)).toHaveCount(0)
    const state = await other.evaluate(async () => {
      const { loadGuest } = await import('/src/store/index.ts')
      const result = await loadGuest()
      if (result.status !== 'loaded') throw Error(result.status)
      return result.guest?.plans ?? null
    })
    expect(state).toEqual(change === 'erase' ? null : [])
  })
}

test('a rejected replacement leaves the saved plan and delete-all clears plans and settings', async ({ page }) => {
  await enable(page)
  await send(page)
  await expect(page.getByText(/Written by AI/)).toBeVisible()
  const labels = await page.evaluate(async () => {
    const { planControls } = await import(new URL('/tests/plan-agent.ts', location.href).href)
    return planControls()
  })
  expect(labels).toContain('Delete plan · Take a late-afternoon walk')
  await page.route('**/api/plan', route => route.fulfill({ json: { model: 'test', promptVersion: 1, plan: {} } }))
  await send(page)
  await expect(page.getByText(/Couldn’t make/)).toBeVisible()
  await reload(page)
  await expect(page.getByText('Make time for each other.')).toBeVisible()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  expect(await page.evaluate(async () => {
    const { request, openDatabase } = await import('/src/store/database.ts')
    const db = await openDatabase()
    const counts = await Promise.all(['plans', 'settings'].map(name => request(db.transaction(name).objectStore(name).count())))
    db.close()
    return counts
  })).toEqual([0, 0])
})
