import { readFile, unlink, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { appAlert, answer, hardDayEntry, onboard } from './journey'
import { production } from './production'

test.use({ baseURL: production })

async function ready(page: Page) {
  await expect.poll(() => page.evaluate(async () =>
    Boolean((await navigator.serviceWorker.getRegistration())?.active))).toBe(true)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
}

for (const taglish of [false, true]) {
  test(`offline correction and private shell in ${taglish ? 'Taglish' : 'English'}`, async ({ page, context }) => {
    const trace: string[] = []
    context.on('request', request => trace.push(request.url(), request.postData() ?? ''))
    page.on('console', message => trace.push(message.text()))
    await onboard(page, 'Zyxwv')
    await page.getByLabel('Note').fill('Qponm')
    await answer(page, 'Advice, if asked for', 'It is my guess')
    await expect(page.getByRole('status')).toHaveText('Saved on this device')
    await ready(page)
    if (taglish) {
      await page.getByRole('button', { name: 'Settings' }).click()
      await page.getByRole('radio', { name: 'Taglish' }).click()
      await page.keyboard.press('Escape')
      await expect(page.getByText('Hula ko lang')).toBeVisible()
    }
    await context.setOffline(true)
    await page.reload()
    await page.getByRole('button', { name: taglish ? /^Kapag mahirap ang araw/ : hardDayEntry }).click()
    await expect(page.getByLabel('Note')).toHaveValue('Qponm')
    await page.getByRole('checkbox', { name: /Advice/ }).uncheck()
    await page.getByRole('checkbox', { name: /Time alone/ }).check()
    await page.getByRole('radio', { name: taglish ? 'Sinabi niya sa akin' : 'They told me' }).check()
    await page.getByRole('button', { name: taglish ? 'I-save ang sagot' : 'Save answer' }).click()
    const insight = page.getByText(taglish ? 'Bigyan muna ng space si Zyxwv' : 'Give Zyxwv a little room')
    await expect(insight).toBeVisible()
    await page.reload()
    await page.getByRole('tab', { name: 'Insights' }).click()
    await expect(insight).toBeVisible()
    await page.evaluate(async () => { await fetch('/mark.svg?private=1') }).catch(() => {})
    const cached = await page.evaluate(async () => {
      const entries = []
      for (const name of await caches.keys()) {
        const cache = await caches.open(name)
        for (const key of await cache.keys()) {
          const response = await cache.match(key)
          entries.push({ url: key.url, method: key.method, private: /Zyxwv|Qponm/.test(await response!.text()) })
        }
      }
      return entries
    })
    expect(cached.length).toBeGreaterThan(3)
    expect(cached.filter(entry => entry.private || entry.method !== 'GET' ||
      new URL(entry.url).origin !== production || entry.url.includes('?'))).toEqual([])
    expect([...trace, page.url()].join(' ')).not.toMatch(/Zyxwv|Qponm/)
  })
}

test('an incomplete update leaves the installed shell usable offline', async ({ page, context }) => {
  await onboard(page)
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await ready(page)
  await page.reload()
  const original = await page.evaluate(() => caches.keys())
  const script = await readFile('dist/sw.js', 'utf8')
  await writeFile('dist/incomplete.js', script.replace('kilala-shell-', 'kilala-shell-incomplete-')
    .replace('/mark.svg', '/missing.svg'))
  try {
    const state = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.register('/incomplete.js')
      const update = registration.installing!
      return new Promise<string>(resolve => {
        update.onstatechange = () => {
          if (update.state !== 'installing') resolve(update.state)
        }
      })
    })
    expect(state).toBe('redundant')
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(original)
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Time alone first')).toBeVisible()
  } finally {
    await unlink('dist/incomplete.js')
  }
})

test('a complete update waits for the open tab and retains its cached assets', async ({ page, context }) => {
  await page.goto('/')
  await ready(page)
  await page.reload()
  const previous = await page.evaluate(() => caches.keys())
  const script = await readFile('dist/sw.js', 'utf8')
  await writeFile('dist/update.js', script.replace('kilala-shell-', 'kilala-shell-next-'))
  try {
    await page.evaluate(async () => { await navigator.serviceWorker.register('/update.js') })
    await expect.poll(() => page.evaluate(async () =>
      (await navigator.serviceWorker.getRegistration())?.waiting?.state)).toBe('installed')
    expect(await page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining(previous))
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  } finally {
    await unlink('dist/update.js')
  }
})

test('precached Insights, Discover and ask-list chunks open offline without a prior visit', async ({ page, context }) => {
  const pageRequests: string[] = []
  page.on('request', request => pageRequests.push(request.url()))

  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await ready(page)
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  expect(pageRequests.some(url => /\/assets\/(Insights|Discover|AskItems|recommend)-/.test(url))).toBe(false)

  await context.setOffline(true)
  await page.getByRole('button', { name: 'Ask-list (0)' }).click()
  await expect(page.getByRole('dialog')).toContainText('What made you smile this week?')
  await page.keyboard.press('Escape')
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Insights' })).toContainText('What made you smile this week?')
  await page.getByRole('tab', { name: 'Discover' }).click()
  await expect(page.getByRole('button', { name: 'Start: Food and dining' })).toBeVisible()
})

test('Insights announces loading and recovers with Retry after a failed chunk load', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: production, serviceWorkers: 'block' })
  const page = await context.newPage()
  try {
    const state = { attempts: 0, release: () => {} }
    const firstPending = new Promise<void>(resolve => { state.release = resolve })

    await page.route('**/assets/Insights-*.js', async route => {
      state.attempts += 1
      if (state.attempts === 1) {
        await firstPending
        await route.abort('failed')
        return
      }
      await route.continue()
    })

    await onboard(page)
    await page.getByRole('button', { name: 'Cancel' }).click()
    expect(state.attempts).toBe(0)

    await page.getByRole('tab', { name: 'Insights' }).click()
    await expect(page.getByRole('tabpanel', { name: 'Insights' }).getByText('Loading…')).toHaveAttribute('aria-live', 'polite')
    state.release()

    await expect(appAlert(page)).toHaveText('Couldn’t open this view. Check your connection and try again.')
    await page.getByRole('button', { name: 'Try again' }).press('Enter')
    await expect(page.getByRole('tabpanel', { name: 'Insights' })).toContainText('What made you smile this week?')
    expect(state.attempts).toBe(2)
  } finally {
    await context.close()
  }
})
