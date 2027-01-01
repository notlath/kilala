import { createTranslator, type Locale } from '../src/i18n'
import { monthNames } from '../src/i18n/format'
import { insightsMessages, recommend } from '../src/recommend'
import type { Answer, AskListItem } from '../src/store/records'
import { expect, test, type Page } from '@playwright/test'
import { answer, denyNextWrite, onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production })

const markers = ['QzGuest', 'QzNote + ñ', 'QzSingle', 'QzMulti', 'QzList', 'QzEvent', 'QzSelf', 'QzThanks', '1987-11-23']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

const translate = (locale: Locale) => createTranslator(locale, { nickname: markers[0], pronouns: null }, insightsMessages)

async function addPreferences(page: Page, locale: Locale) {
  const t = translate(locale)
  const click = (name: string) => button(page, name).click()
  const save = async (next: string, fact = false) => {
    if (!fact) await page.getByRole('radio', { name: t('source.confirmed') }).check()
    await click(t('answer.save'))
    await expect(page.getByRole('status')).toHaveText(t('answer.saved'))
    await click(next)
  }
  await click(t('flow.start', { section: t('section.communication') }))
  await page.getByRole('radio', { name: t('answer.custom') }).check()
  await page.getByLabel(t('answer.customText')).fill('QzSingle')
  await save(t('flow.next'))
  await click(t('flow.skip'))
  await click(t('flow.skip'))
  await page.getByRole('radio', { name: t('comm.preferredChannel.inPerson') }).check()
  await save(t('flow.sections'))
  await click(t('flow.start', { section: t('section.food') }))
  await click(t('flow.skip'))
  await page.getByRole('checkbox', { name: 'Thai' }).check()
  await page.getByLabel(t('answer.customEntries')).fill('QzMulti')
  await save(t('flow.sections'))
  await click(t('flow.start', { section: t('section.gifts') }))
  await page.getByLabel(t('answer.entries')).fill('QzList')
  await save(t('flow.sections'))
  await click(t('flow.start', { section: t('section.dates') }))
  await page.getByRole('combobox', { name: t('answer.month') }).click()
  await page.getByRole('option', { name: monthNames(locale)[10] }).click()
  await page.getByLabel(t('answer.day'), { exact: true }).fill('23')
  await page.getByLabel(t('answer.year')).fill('1987')
  await save(t('flow.next'), true)
  await click(t('flow.skip'))
  await page.getByLabel(t('date.name'), { exact: true }).fill('QzEvent')
  await page.getByRole('combobox', { name: t('answer.month') }).click()
  await page.getByRole('option', { name: monthNames(locale)[7] }).click()
  await page.getByLabel(t('answer.day'), { exact: true }).fill('21')
  await save(t('flow.sections'), true)
}

async function recordTraffic(page: Page) {
  const context = page.context()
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
    const record: (text: string) => void = Reflect.get(window, 'recordSurface')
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
  return { trace, workers, headers, client, unexpected }
}

async function readProfile(page: Page) {
  return page.evaluate(() => new Promise<{ answers: Answer[]; flags: AskListItem[] }>((resolve, reject) => {
    const open = indexedDB.open('kilala')
    open.onsuccess = () => {
      const tx = open.result.transaction(['answers', 'askList'])
      const answers = tx.objectStore('answers').getAll()
      const flags = tx.objectStore('askList').getAll()
      tx.oncomplete = () => { open.result.close(); resolve({ answers: answers.result, flags: flags.result }) }
      tx.onabort = () => reject(tx.error)
    }
  }))
}

async function checkSuggestions(page: Page, locale: Locale, referenceDate: number) {
  const profile = await readProfile(page)
  const answers = Object.fromEntries(profile.answers.filter(row => !row.profileId.endsWith(':self')).map(row => [row.questionId, row]))
  const items = recommend({ answers, flags: profile.flags.map(row => row.questionId) }, { referenceDate })
  const t = translate(locale)
  const visible = [...new Set(items.map(item => item.category))]
    .flatMap(category => items.filter(item => item.category === category).slice(0, 3))
  await expect(page.getByRole('tabpanel').locator('article h3')).toHaveText(visible.map(item => t(item.title, item.values)))
  return { ...profile, ids: items.map(item => item.id) }
}

for (const locale of ['en', 'fil'] as const) {
  test(`production guest journey stays private through offline discovery and erase in ${locale}`, async ({ page, context }) => {
    const { trace, workers, headers, client, unexpected } = await recordTraffic(page)
    const t = translate(locale)
    const referenceDate = Date.now()
    if (locale === 'en') await onboard(page, markers[0])
    else {
      await page.goto('/')
      await page.getByRole('radio', { name: 'Taglish' }).click()
      await button(page, t('welcome.start')).click()
      await page.getByLabel(t('welcome.nickname')).fill(markers[0])
      await button(page, t('welcome.continue')).click()
    }
    const panel = page.getByRole('tabpanel')
    await page.getByLabel('Note').fill(markers[1])
    const saveChoice = async (choice: string, source: string) => {
      await page.getByRole('checkbox', { name: choice }).check()
      await page.getByRole('radio', { name: source }).check()
      await button(page, t('answer.save')).click()
    }
    await saveChoice(t('need.underStress.advice'), t('source.guess'))
    const prompt = t('need.underStress.ask')
    await expect(panel).toContainText(prompt)
    await button(page, t('answer.edit')).click()
    await page.getByRole('checkbox', { name: t('need.underStress.advice') }).uncheck()
    await saveChoice(t('need.underStress.timeAlone'), t('source.confirmed'))
    const suggestion = t('support.timeAlone.title')
    await expect(panel).toContainText(suggestion)
    await expect(panel).not.toContainText(prompt)
    await page.getByRole('tab', { name: 'Discover' }).click()
    await button(page, t('flow.continue', { section: t('section.needs') })).click()
    await button(page, t('ask.add')).click()
    await expect(button(page, t('ask.add'))).toHaveAttribute('aria-pressed', 'true')
    for (let step = 0; step < 5; step++) await button(page, t('flow.skip')).click()
    await page.getByLabel(t('answer.entries')).fill('QzThanks')
    await page.getByRole('radio', { name: t('source.confirmed') }).check()
    await button(page, t('answer.save')).click()
    await expect(page.getByRole('status')).toHaveText(t('answer.saved'))
    await button(page, t('flow.sections')).click()
    await page.getByRole('radio', { name: t('discover.self'), exact: true }).click()
    await button(page, t('flow.start', { section: t('section.needs') })).click()
    await page.getByLabel('Note').fill('QzSelf')
    await page.getByRole('checkbox', { name: t('need.underStress.comfort') }).check()
    await button(page, t('answer.save')).click()
    await expect(page.getByRole('status')).toHaveText(t('answer.saved'))
    await button(page, t('flow.sections')).click()
    await page.getByRole('radio', { name: t('discover.us'), exact: true }).click()
    await expect(panel).toContainText(t('need.underStress.comfort'))
    await expect(panel).toContainText(t('need.underStress.timeAlone'))
    await page.getByRole('radio', { name: t('discover.partner') }).click()
    await addPreferences(page, locale)
    const before = await readProfile(page)
    expect(before.flags).toHaveLength(1)
    const id = before.flags[0].profileId
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await context.setOffline(true)
    await page.reload()
    await expect(button(page, 'Ask-list (1)')).toBeVisible()
    await page.getByRole('tab', { name: 'Insights' }).click()
    await expect(panel).toContainText(suggestion)
    expect(await readProfile(page)).toEqual(before)
    const original = await checkSuggestions(page, locale, referenceDate)
    for (const category of ['communication', 'support', 'activities', 'dates', 'gifts', 'discovery'] as const) {
      const name = t(`insights.category.${category}`)
      const section = panel.locator('section.category', { has: page.getByRole('heading', { name, exact: true }) })
      await expect(section.getByRole('article').first()).toBeVisible()
    }
    const counts = () => panel.locator('[aria-live="polite"]').allTextContents().then(lines => lines.join(' ').match(/\d+/g))
    const initialCounts = await counts()
    expect(initialCounts).toHaveLength(2)
    for (const next of [locale === 'en' ? 'fil' : 'en', locale] as const) {
      await button(page, 'Settings').click()
      await page.getByRole('radio', { name: next === 'fil' ? 'Taglish' : 'English' }).click()
      await page.keyboard.press('Escape')
      await expect(page.locator('html')).toHaveAttribute('lang', next)
      expect(await checkSuggestions(page, next, referenceDate)).toEqual(original)
      expect(await counts()).toEqual(initialCounts)
    }
    await page.getByRole('combobox', { name: t('plan.budget') }).click()
    await page.getByRole('option', { name: t('plan.budget.free'), exact: true }).click()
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
    await button(page, t('privacy.delete')).click()
    await button(page, t('privacy.confirm')).click()
    await expect(page.getByRole('status')).toHaveText(t('privacy.deleted'))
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
    expect(state).toEqual([[0, 0, 0, 0, 0, 0], [], 0, 0, 0])
    expect(await context.cookies()).toEqual([])
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('body')).not.toContainText('Qz')
    const values = await page.locator('input,textarea').evaluateAll(fields =>
      fields.map(field => field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field.value : ''))
    expect(values.join(' ')).not.toContain('Qz')
    await button(page, 'Start').click()
    await expect(page.getByLabel('Nickname')).toHaveValue('')
    await page.getByLabel('Nickname').fill('NewFixture')
    await button(page, 'Continue').click()
    await expect(page.getByLabel('Note')).toHaveValue('')
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0)
    await button(page, 'Cancel').click()
    await expect(button(page, 'Ask-list (0)')).toBeVisible()
    await expect(panel).toContainText('Nothing saved yet.')
    expect(await readProfile(page)).toEqual({ answers: [], flags: [] })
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
}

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
