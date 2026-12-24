import { expect, test, type Page } from '@playwright/test'
import { answer, denyNextWrite, onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production })

const markers = ['QzGuest', 'QzNote + ñ', 'QzSingle', 'QzMulti', 'QzList', 'QzEvent', 'QzSelf', 'QzThanks', '1987-11-23']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function addPreferences(page: Page) {
  const click = (name: string) => button(page, name).click()
  const save = async (next: string, fact = false) => {
    if (!fact) await page.getByRole('radio', { name: 'They told me' }).check()
    await click('Save answer')
    await expect(page.getByRole('status')).toHaveText('Saved on this device')
    await click(next)
  }
  await click('Start: Personality and communication')
  await page.getByRole('radio', { name: 'Something else' }).check()
  await page.getByLabel('Describe it in your own words').fill('QzSingle')
  await save('Next')
  await click('Skip')
  await click('Skip')
  await page.getByRole('radio', { name: 'In person' }).check()
  await save('All sections')
  await click('Start: Food and dining')
  await click('Skip')
  await page.getByRole('checkbox', { name: 'Thai' }).check()
  await page.getByLabel('Something else (optional)').fill('QzMulti')
  await save('All sections')
  await click('Start: Gifts and occasions')
  await page.getByLabel('Your list').fill('QzList')
  await save('All sections')
  await click('Start: Important dates')
  await page.getByRole('combobox', { name: 'Month' }).click()
  await page.getByRole('option', { name: 'November' }).click()
  await page.getByLabel('Day', { exact: true }).fill('23')
  await page.getByLabel('Year (optional)').fill('1987')
  await save('Next', true)
  await click('Skip')
  await page.getByLabel('Name', { exact: true }).fill('QzEvent')
  await page.getByRole('combobox', { name: 'Month' }).click()
  await page.getByRole('option', { name: 'August' }).click()
  await page.getByLabel('Day', { exact: true }).fill('21')
  await save('All sections', true)
}

test('production guest journey stays private through offline discovery and erase', async ({ page, context }) => {
  const trace: string[] = []
  const workers: string[] = []
  const unexpected: string[] = []
  const headers: Promise<void>[] = []
  const client = await context.newCDPSession(page)
  context.on('request', request => {
    const url = new URL(request.url())
    if (request.serviceWorker()) workers.push(url.pathname)
    if (request.method() !== 'GET' || url.origin !== production || url.search || request.postDataBuffer()) {
      unexpected.push(request.url())
    }
    trace.push(request.method(), request.url(), request.postData() ?? '', request.resourceType())
    headers.push(request.allHeaders().then(value => { trace.push(JSON.stringify(value)) }))
  })
  context.on('console', message => trace.push(message.text()))
  context.on('weberror', error => trace.push(String(error.error())))
  page.on('websocket', socket => {
    unexpected.push(socket.url())
    trace.push(socket.url())
    socket.on('framesent', frame => trace.push(String(frame.payload)))
  })
  await page.exposeFunction('recordSurface', (text: string) => trace.push(text))
  await page.addInitScript(() => {
    const record = Reflect.get(window, 'recordSurface')
    const beacon = navigator.sendBeacon.bind(navigator)
    navigator.sendBeacon = (url, body) => {
      record(String(url) + String(body))
      return beacon(url, body)
    }
    let title = ''
    new MutationObserver(() => {
      if (title === document.title) return
      title = document.title
      record(title)
    }).observe(document, { childList: true, subtree: true, characterData: true })
    for (const method of ['pushState', 'replaceState'] as const) {
      const original = history[method].bind(history)
      history[method] = (...args) => {
        record(JSON.stringify(args))
        original(...args)
      }
    }
  })
  await onboard(page, markers[0])
  const panel = page.getByRole('tabpanel')
  await page.getByLabel('Note').fill(markers[1])
  await answer(page, 'Advice, if asked for', 'It is my guess')
  const prompt = 'When you’ve had a rough day, what helps you most?'
  await expect(panel).toContainText(prompt)
  await button(page, 'Edit answer').click()
  await page.getByRole('checkbox', { name: /Advice/ }).uncheck()
  await answer(page, 'Time alone first', 'They told me')
  const suggestion = 'Give QzGuest a little room'
  await expect(panel).toContainText(suggestion)
  await expect(panel).not.toContainText(prompt)
  await page.getByRole('tab', { name: 'Discover' }).click()
  await button(page, 'Continue: Emotional needs').click()
  await button(page, 'Ask my partner').click()
  await expect(button(page, 'Ask my partner')).toHaveAttribute('aria-pressed', 'true')
  for (let step = 0; step < 5; step++) await button(page, 'Skip').click()
  await page.getByLabel('Your list').fill('QzThanks')
  await page.getByRole('radio', { name: 'They told me' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await button(page, 'All sections').click()
  await page.getByRole('radio', { name: 'Me', exact: true }).click()
  await button(page, 'Start: Emotional needs').click()
  await page.getByLabel('Note').fill('QzSelf')
  await page.getByRole('checkbox', { name: 'Physical comfort' }).check()
  await button(page, 'Save answer').click()
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await button(page, 'All sections').click()
  await page.getByRole('radio', { name: 'Us', exact: true }).click()
  await expect(panel).toContainText('Physical comfort')
  await expect(panel).toContainText('Time alone first')
  await page.getByRole('radio', { name: 'My Partner' }).click()
  await addPreferences(page)
  const id = await page.evaluate(() => new Promise<string>(resolve => {
    const open = indexedDB.open('kilala')
    open.onsuccess = () => {
      const read = open.result.transaction('profiles').objectStore('profiles').index('role').getKey('partner')
      read.onsuccess = () => { open.result.close(); resolve(String(read.result)) }
    }
  }))
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.reload()
  await expect(button(page, 'Ask-list (1)')).toBeVisible()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(panel).toContainText(suggestion)
  for (const name of ['Communication tips', 'Emotional support', 'Relationship activities', 'Date ideas', 'Gift suggestions', 'Questions to ask']) {
    const category = panel.locator('section.category', { has: page.getByRole('heading', { name, exact: true }) })
    await expect(category.getByRole('article').first()).toBeVisible()
  }
  await page.getByRole('combobox', { name: 'Budget for this plan' }).click()
  await page.getByRole('option', { name: 'Free', exact: true }).click()
  await context.setOffline(false)
  trace.push(JSON.stringify(await client.send('Page.getNavigationHistory')))
  const cached = await page.evaluate(async () => {
    const entries: string[] = []
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const key of await cache.keys()) entries.push(key.url, await (await cache.match(key))!.text())
    }
    return entries.join('\n')
  })
  expect(cached).toContain('/index.html')
  await button(page, 'Settings').click()
  await button(page, 'Delete all data').click()
  await button(page, 'Delete permanently').click()
  await expect(page.getByRole('status')).toHaveText('All Kilala data deleted.')
  const state = await page.evaluate(async () => {
    const databases = await indexedDB.databases()
    const rows = await Promise.all(databases.map(item => new Promise<number[]>((resolve, reject) => {
      const open = indexedDB.open(item.name!)
      open.onsuccess = () => {
        const names = [...open.result.objectStoreNames]
        const tx = open.result.transaction(names)
        const counts = names.map(name => tx.objectStore(name).count())
        tx.oncomplete = () => { open.result.close(); resolve(counts.map(count => count.result)) }
        tx.onabort = () => reject(tx.error)
      }
    })))
    return [rows.flat(), await caches.keys(), (await navigator.serviceWorker.getRegistrations()).length,
      localStorage.length, sessionStorage.length]
  })
  expect(state).toEqual([[0, 0, 0, 0, 0], [], 0, 0, 0])
  expect(await context.cookies()).toEqual([])
  await Promise.all(headers)
  trace.push(JSON.stringify(await client.send('Page.getNavigationHistory')))
  expect(unexpected).toEqual([])
  const log = trace.join('\n')
  expect(workers).toContain('/index.html')
  expect(log).toContain('/sw.js')
  for (const token of [...markers, id, 'QzNote', 'timeAlone', 'inPerson', '1987']) {
    for (const spelling of [token, encodeURIComponent(token), new URLSearchParams({ q: token }).toString().slice(2), Buffer.from(token).toString('base64')]) {
      expect(log.includes(spelling), token).toBe(false)
      if (token.startsWith('Qz') || token === id) expect(cached.includes(spelling), token).toBe(false)
    }
  }
})

test('quota denial while saving resume leaves the committed answer intact', async ({ page }) => {
  await onboard(page)
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(button(page, 'Continue: Emotional needs')).toBeVisible()
  await page.evaluate(denyNextWrite)
  await button(page, 'Continue: Emotional needs').click()
  await expect(button(page, 'Skip')).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(button(page, 'Continue: Emotional needs')).toBeVisible()
  await expect(page.getByRole('tabpanel')).toContainText('Time alone first')
})

test('quota denial after creating the workspace rolls back onboarding and allows retry', async ({ page }) => {
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (value) {
      if (this.name === 'profiles') {
        IDBObjectStore.prototype.add = add
        throw new DOMException('Storage full', 'QuotaExceededError')
      }
      return add.call(this, value)
    }
  })
  await onboard(page, 'QzGuest')
  await expect(page.getByLabel('Nickname')).toHaveValue('QzGuest')
  await expect(button(page, 'Retry')).toBeVisible()
  await button(page, 'Retry').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'QzGuest & me' })).toBeVisible()
  expect(await page.evaluate(() => new Promise<number>(resolve => {
    const open = indexedDB.open('kilala')
    open.onsuccess = () => {
      const count = open.result.transaction('workspace').objectStore('workspace').count()
      count.onsuccess = () => { open.result.close(); resolve(count.result) }
    }
  }))).toBe(1)
})
