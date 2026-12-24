import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { answer, denyNextWrite, hardDayEntry, onboard, pauseNextOpen } from './journey'
import { production } from './production'

test.use({ baseURL: production, viewport: { width: 320, height: 700 } })

async function setup(page: Page) {
  await onboard(page)
  await page.getByLabel('Note').fill('Sample')
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
}

async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const open = indexedDB.open('kilala')
      open.onsuccess = () => resolve(open.result)
    })
    const rows = await Promise.all([...db.objectStoreNames].map(name =>
      new Promise<unknown[]>(resolve => {
        const read = db.transaction(name).objectStore(name).getAll()
        read.onsuccess = () => resolve(read.result)
      })))
    db.close()
    return { rows: rows.flat(), caches: await caches.keys() }
  })
}

test('Settings explains privacy and cancel preserves every record', async ({ page }) => {
  await setup(page)
  const before = await snapshot(page)
  expect(before.rows.length).toBeGreaterThan(2)
  await page.getByRole('button', { name: 'Settings' }).click()
  const settings = page.getByRole('dialog')
  for (const text of ['browser profile on this device', 'Anyone', 'free up space', 'cloud', 'analytics', 'processing']) {
    await expect(settings).toContainText(text)
  }
  await page.getByRole('button', { name: 'Delete all data' }).press('Enter')
  const dialog = page.getByRole('dialog', { name: /Mika/ })
  await expect(dialog).toContainText('ask-list')
  await expect(dialog).toContainText('offline copy')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Delete all data' })).toBeFocused()
  expect(await snapshot(page)).toEqual(before)
})

async function confirm(page: Page) {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).press('Enter')
}

test('erase verifies app records and shell, preserves unrelated storage and allows a fresh offline install', async ({ page, context }) => {
  await setup(page)
  await page.reload()
  await expect(page.getByText('Time alone first')).toBeVisible()
  await page.evaluate(async () => {
    await caches.open('unrelated')
    localStorage.setItem('unrelated', 'keep')
    await new Promise<void>(resolve => {
      const open = indexedDB.open('unrelated', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('sample').put('keep', 1)
      open.onsuccess = () => { open.result.close(); resolve() }
    })
    await new Promise<void>(resolve => {
      const open = indexedDB.open('kilala')
      open.onsuccess = () => {
        const tx = open.result.transaction(['profiles', 'settings', 'askList'], 'readwrite')
        const profiles = tx.objectStore('profiles').getAll()
        profiles.onsuccess = () => {
          tx.objectStore('settings').put({ key: `filters:${profiles.result[0].id}`, value: { budget: 'free', time: 'halfDay' } })
          tx.objectStore('askList').put({ profileId: profiles.result[0].id, questionId: 'need.underStress' })
        }
        tx.oncomplete = () => { open.result.close(); resolve() }
      }
    })
  })
  await confirm(page)
  await expect(page.getByRole('status')).toHaveText('All Kilala data deleted.')
  await expect(page.getByRole('main')).toBeFocused()
  expect(await snapshot(page)).toEqual({ rows: [], caches: ['unrelated'] })
  expect(await page.evaluate(async () => {
    const value = await new Promise<string>(resolve => {
      const open = indexedDB.open('unrelated')
      open.onsuccess = () => {
        const read = open.result.transaction('sample').objectStore('sample').get(1)
        read.onsuccess = () => { open.result.close(); resolve(read.result) }
      }
    })
    return [localStorage.getItem('unrelated'), value, Boolean(await navigator.serviceWorker.getRegistration())]
  })).toEqual(['keep', 'keep', false])
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(page.getByText(/Mika/)).toHaveCount(0)
})

test('deletion dismisses an editor in another tab and Back cannot restore it', async ({ page, context }) => {
  await setup(page)
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: hardDayEntry }).click()
  await other.getByLabel('Note').fill('Unsaved')
  const history = await context.newPage()
  await history.goto('/')
  await expect(history.getByText('Time alone first')).toBeVisible()
  await history.goto('/mark.svg')
  await confirm(page)
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  await expect(other.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(other.getByRole('dialog')).toHaveCount(0)
  await history.goBack()
  await expect(history.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(history.getByText(/Mika/)).toHaveCount(0)
})

for (const pending of [true, false]) {
  test(`${pending ? 'pending' : 'late'} writes without BroadcastChannel cannot restore an erased workspace`, async ({ page, context }) => {
    await onboard(page)
    await page.getByRole('button', { name: 'Cancel' }).click()
    const stale = await context.newPage()
    await stale.addInitScript(() => Object.defineProperty(window, 'BroadcastChannel', { value: undefined }))
    await stale.goto('/')
    await stale.getByRole('button', { name: 'Answer this question' }).click()
    await stale.getByRole('checkbox', { name: 'Time alone first' }).check()
    await stale.getByRole('radio', { name: 'They told me' }).check()
    await stale.getByLabel('Note').fill('Late')
    const save = stale.getByRole('button', { name: 'Save answer' })
    if (pending) {
      await stale.evaluate(pauseNextOpen)
      await save.click()
      await expect(stale).toHaveTitle('Paused')
    }
    await confirm(page)
    await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
    if (!pending) {
      await onboard(page, 'New')
      await expect(page.getByRole('dialog')).toBeVisible()
    }
    const before = await snapshot(page)
    if (pending) await stale.evaluate(() => window.dispatchEvent(new Event('resume')))
    if (!pending) await save.click()
    await expect(stale.getByRole('dialog')).toHaveCount(0)
    await expect(stale.getByText(/Mika/)).toHaveCount(0)
    expect((await snapshot(page)).rows).toEqual(before.rows)
  })
}

for (const action of ['Clear answer', 'Skip', 'Save details', 'Save answer']) {
  for (const pending of [true, false]) {
    test(`a ${pending ? 'pending' : 'late'} ${action} without BroadcastChannel cannot write after an erase`, async ({ page, context }) => {
      await setup(page)
      const stale = await context.newPage()
      await stale.addInitScript(() => Object.defineProperty(window, 'BroadcastChannel', { value: undefined }))
      await stale.goto('/')
      if (action === 'Clear answer') await stale.getByRole('button', { name: hardDayEntry }).click()
      if (action === 'Skip') {
        await stale.getByRole('tab', { name: 'Discover' }).click()
        await stale.getByRole('button', { name: 'Continue: Emotional needs' }).click()
      }
      if (action === 'Save details') {
        await stale.getByRole('button', { name: 'Settings' }).click()
        await stale.getByLabel('Nickname').fill('Late')
      }
      if (action === 'Save answer') {
        await stale.getByRole('tab', { name: 'Discover' }).click()
        await stale.getByRole('radio', { name: 'Me', exact: true }).click()
        await stale.getByRole('button', { name: 'Start: Emotional needs' }).click()
        await stale.getByRole('checkbox', { name: 'Physical comfort' }).check()
      }
      const write = stale.getByRole('button', { name: action })
      await expect(write).toBeVisible()
      if (pending) {
        await stale.evaluate(pauseNextOpen)
        await write.click()
        await expect(stale).toHaveTitle('Paused')
      }
      await confirm(page)
      await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
      if (!pending) {
        await onboard(page, 'New')
        await expect(page.getByRole('dialog')).toBeVisible()
      }
      const before = await snapshot(page)
      if (pending) await stale.evaluate(() => window.dispatchEvent(new Event('resume')))
      if (!pending) await write.click()
      await expect(stale.getByText(pending ? 'Get to know your partner' : 'New & me')).toBeVisible()
      await expect(stale.getByText(/Mika/)).toHaveCount(0)
      expect((await snapshot(page)).rows).toEqual(before.rows)
    })
  }
}

test('erase removes flags, cleared markers and the resume position, and drops a section draft in another tab', async ({ page, context }) => {
  await setup(page)
  await page.getByRole('tab', { name: 'Today' }).click()
  await page.getByRole('button', { name: hardDayEntry }).click()
  await page.getByRole('button', { name: 'Clear answer' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Discover' }).click()
  await page.getByRole('button', { name: 'Start: Emotional needs' }).click()
  await page.getByRole('button', { name: 'Ask my partner' }).click()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect.poll(async () => (await snapshot(page)).rows).toEqual(expect.arrayContaining([
    expect.objectContaining({ key: expect.stringMatching(/^cleared:/), value: 1 }),
    { key: 'resume', value: 'need.asksForSupport' },
    expect.objectContaining({ questionId: 'need.underStress' }),
  ]))
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('tab', { name: 'Discover' }).click()
  await other.getByRole('radio', { name: 'Giving hints' }).check()
  await confirm(page)
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  await expect(other.getByRole('button', { name: 'Start' })).toBeVisible()
  expect(await snapshot(page)).toEqual({ rows: [], caches: [] })
  await onboard(other, 'New')
  await other.getByRole('button', { name: 'Cancel' }).click()
  await other.getByRole('tab', { name: 'Discover' }).click()
  await other.getByRole('button', { name: 'Start: Emotional needs' }).click()
  await other.getByRole('button', { name: 'Skip' }).click()
  await expect(other.getByRole('radio', { name: 'Giving hints' })).not.toBeChecked()
})

for (const fault of ['blocked', 'rollback', 'partial']) {
  test(`${fault} deletion tells the truth and allows retry`, async ({ page, context }) => {
    await setup(page)
    const before = await snapshot(page)
    if (fault === 'blocked') {
      const blocker = await context.newPage()
      await blocker.goto('/')
      await expect(blocker.getByText('Time alone first')).toBeVisible()
      await blocker.evaluate(async () => new Promise<void>(resolve => {
        const open = indexedDB.open('kilala')
        open.onsuccess = () => {
          const tx = open.result.transaction('profiles', 'readwrite')
          const profiles = tx.objectStore('profiles')
          const hold = () => { profiles.count().onsuccess = hold }
          profiles.count().onsuccess = () => { hold(); resolve() }
        }
      }))
      await confirm(page)
      await expect(page.getByRole('alert')).toContainText('Data may remain', { timeout: 8000 })
      await blocker.close()
    }
    if (fault === 'rollback') {
      await page.evaluate(() => {
        const clear = IDBObjectStore.prototype.clear
        IDBObjectStore.prototype.clear = function () {
          if (this.name !== 'settings') return clear.call(this)
          IDBObjectStore.prototype.clear = clear
          throw new DOMException('Storage unavailable', 'UnknownError')
        }
      })
      await confirm(page)
      await expect(page.getByRole('alert')).toContainText('Data may remain')
    }
    if (fault === 'partial') {
      await page.evaluate(() => {
        const remove = CacheStorage.prototype.delete
        CacheStorage.prototype.delete = async function () {
          CacheStorage.prototype.delete = remove
          return false
        }
      })
      await confirm(page)
      await expect(page.getByRole('alert')).toContainText('original records were removed')
    }
    await expect(page.getByText('All Kilala data deleted.')).toHaveCount(0)
    expect(await snapshot(page)).toEqual(fault === 'partial' ? { ...before, rows: [] } : before)
    await page.getByRole('button', { name: 'Retry' }).press('Enter')
    await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
    expect(await snapshot(page)).toEqual({ rows: [], caches: [] })
  })
}

test('Taglish delete works at 320px using the keyboard', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  const trigger = page.getByRole('button', { name: 'Burahin ang lahat ng data' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: /Mika/ })
  await expect(dialog.getByRole('button', { name: 'Kanselahin' })).toBeFocused()
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Burahin nang tuluyan' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText('Nabura na ang lahat ng data sa Kilala.')
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  expect(await snapshot(page)).toEqual({ rows: [], caches: [] })
})

test('ending a temporary session clears the draft and leaves saved data intact', async ({ page }) => {
  await setup(page)
  await page.locator('.detail', { hasText: 'Give Mika a little room' }).getByRole('button', { name: 'Edit answer' }).click()
  await page.getByLabel('Note').fill('Temporary')
  await page.evaluate(denyNextWrite)
  await page.getByRole('button', { name: 'Save answer' }).click()
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'End temporary session' }).click()
  await page.getByRole('button', { name: 'Clear this session' }).click()
  await expect(page.getByRole('status')).toHaveText('Temporary session cleared.')
  await page.getByRole('button', { name: hardDayEntry }).click()
  await expect(page.getByLabel('Note')).toHaveValue('Sample')
})

test('a pending registration cannot install the shell after successful deletion', async ({ page }) => {
  await page.addInitScript(() => {
    const register = ServiceWorkerContainer.prototype.register
    ServiceWorkerContainer.prototype.register = async function (url, options) {
      await new Promise(resolve => window.addEventListener('install', resolve, { once: true }))
      return register.call(this, url, options)
    }
  })
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await confirm(page)
  await expect.poll(() => snapshot(page).then(result => result.rows)).toEqual([])
  await page.evaluate(() => window.dispatchEvent(new Event('install')))
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  expect(await page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration()))).toBe(false)
  expect(await snapshot(page)).toEqual({ rows: [], caches: [] })
})

test('an apparently successful clear that leaves a record is rolled back', async ({ page }) => {
  await setup(page)
  const before = await snapshot(page)
  await page.evaluate(() => {
    const clear = IDBObjectStore.prototype.clear
    IDBObjectStore.prototype.clear = function () {
      if (this.name !== 'answers') return clear.call(this)
      IDBObjectStore.prototype.clear = clear
      return this.delete('absent')
    }
  })
  await confirm(page)
  await expect(page.getByRole('alert')).toContainText('Data may remain')
  expect(await snapshot(page)).toEqual(before)
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
})

test('a late completion cannot replace welcome with erased answers', async ({ page, context }) => {
  await setup(page)
  const editor = await context.newPage()
  await editor.goto('/')
  await editor.getByRole('button', { name: hardDayEntry }).click()
  await editor.getByLabel('Note').fill('New draft')
  await editor.evaluate(() => {
    const transaction = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (stores, mode, options) {
      const tx = transaction.call(this, stores, mode, options)
      if (mode === 'readwrite') {
        IDBDatabase.prototype.transaction = transaction
        tx.addEventListener('complete', event => {
          event.stopImmediatePropagation()
          window.addEventListener('resume', () => tx.dispatchEvent(new Event('complete')), { once: true })
          document.title = 'Committed'
        }, { once: true })
      }
      return tx
    }
  })
  await editor.getByRole('button', { name: 'Save answer' }).click()
  await expect(editor).toHaveTitle('Committed')
  await confirm(page)
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  await expect(editor.getByRole('button', { name: 'Start' })).toBeVisible()
  await editor.evaluate(() => window.dispatchEvent(new Event('resume')))
  await expect(editor.getByText(/Mika/)).toHaveCount(0)
  await expect(editor.getByRole('button', { name: 'Start' })).toBeVisible()
  expect(await snapshot(page)).toEqual({ rows: [], caches: [] })
})

test('a back-forward cache restore hides the old view until the workspace remounts', async ({ page, context }) => {
  await setup(page)
  const cached = await context.newPage()
  await cached.addInitScript(() => Object.defineProperty(window, 'BroadcastChannel', { value: undefined }))
  await cached.goto('/')
  await expect(cached.getByText('Time alone first')).toBeVisible()
  await cached.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })))
  await expect(cached.getByText('Time alone first')).toBeHidden()
  await confirm(page)
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  await cached.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
  await expect(cached.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(cached.getByText(/Mika/)).toHaveCount(0)
})

test('a tab still controlled by the old worker cannot restore its cache or block a fresh install', async ({ page, context }) => {
  await setup(page)
  const controlled = await context.newPage()
  await controlled.goto('/')
  await expect(controlled.getByText('Time alone first')).toBeVisible()
  expect(await controlled.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await confirm(page)
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  await expect(controlled.getByRole('button', { name: 'Start' })).toBeVisible()
  expect(await controlled.evaluate(async () => (await fetch('/mark.svg')).ok)).toBe(true)
  expect(await snapshot(page)).toEqual({ rows: [], caches: [] })
  await page.reload()
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/index.html')))).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
})

test('returning without BroadcastChannel keeps a draft only while its workspace exists', async ({ page, context }) => {
  await setup(page)
  const other = await context.newPage()
  await other.addInitScript(() => Object.defineProperty(window, 'BroadcastChannel', { value: undefined }))
  await other.goto('/')
  await other.getByRole('button', { name: hardDayEntry }).click()
  await other.getByLabel('Note').fill('Unfinished')
  const returnToTab = async () => {
    await other.bringToFront()
    await other.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  }
  await returnToTab()
  await page.bringToFront()
  await confirm(page)
  await expect(page.getByRole('status')).toHaveText('All Kilala data deleted.')
  await expect(other.getByLabel('Note')).toHaveValue('Unfinished')
  await returnToTab()
  await expect(other.getByRole('button', { name: 'Start' })).toBeVisible()
  await expect(other.getByText(/Mika/)).toHaveCount(0)
})
