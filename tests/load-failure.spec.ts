import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { answer, onboard } from './journey'
import { production } from './production'

// A service worker would answer from its copy, past the blocked routes.
test.use({ baseURL: production, serviceWorkers: 'block' })

const mainScript = '**/assets/index-*.js'
const stylesheet = '**/assets/index-*.css'
// Kilala has other alerts, so this one is found by ID and its role is asserted.
const container = (page: Page) => page.locator('#load-failed')
// The alert is empty until a failure and removed after a good load, so visibility is read from its text.
const message = (page: Page) => container(page).locator('p[lang="en"]')
const reload = (page: Page) => page.getByRole('button', { name: 'Reload / I-reload' })
const start = (page: Page) => page.getByRole('button', { name: 'Start' })

// Reports whether the message was ever visible, and whether its element was still there at the load event.
// Without the second, an element removed too early would also read as never shown.
async function watchMessage(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.removeItem('there')
    // Added before the page's own load listener, so it runs before the element can be removed.
    addEventListener('load', () => {
      if (document.getElementById('load-failed')) sessionStorage.setItem('there', 'yes')
    })
    new MutationObserver(() => {
      if (document.querySelector('#load-failed p')?.checkVisibility()) sessionStorage.setItem('seen', 'yes')
    }).observe(document, { subtree: true, childList: true, attributes: true })
  })
  return () => page.evaluate(() => ({ seen: sessionStorage.getItem('seen'), there: sessionStorage.getItem('there') }))
}

// What Chromium's accessibility tree holds inside the alert: the text and button names it can read out.
async function alertContents(page: Page) {
  const session = await page.context().newCDPSession(page)
  const { nodes } = await session.send('Accessibility.getFullAXTree')
  await session.detach()
  const byId = new Map(nodes.map(node => [node.nodeId, node]))
  const alert = nodes.find(node => !node.ignored && node.role?.value === 'alert')
  if (!alert) return 'no alert'
  const read = (id: string): string[] => {
    const node = byId.get(id)
    if (!node) return []
    if (!node.ignored && node.role?.value === 'button') return ['button: ' + node.name?.value]
    if (!node.ignored && node.role?.value === 'StaticText') return [String(node.name?.value)]
    return (node.childIds ?? []).flatMap(read)
  }
  return (alert.childIds ?? []).flatMap(read)
}

const spoken = [
  'Kilala didn’t load completely. Check your connection, then reload.',
  'Hindi na-load nang buo ang Kilala. I-check ang connection mo, tapos i-reload.',
  'button: Reload / I-reload',
]

// After a good load the element is gone, and it was never shown while it was there.
async function expectNoMessage(page: Page, watched: Awaited<ReturnType<typeof watchMessage>>) {
  await expect(container(page)).toHaveCount(0)
  expect(await watched()).toEqual({ seen: null, there: 'yes' })
}

async function expectMessage(page: Page) {
  await expect(message(page)).toBeVisible()
  await expect(container(page)).toHaveRole('alert')
  await expect(message(page)).toHaveText(
    'Kilala didn’t load completely. Check your connection, then reload.')
  await expect(container(page).locator('p[lang="fil"]')).toHaveText(
    'Hindi na-load nang buo ang Kilala. I-check ang connection mo, tapos i-reload.')
  await expect(reload(page).locator('[lang="en"]')).toHaveText('Reload')
  await expect(reload(page).locator('[lang="fil"]')).toHaveText('I-reload')
}

async function expectFits320(page: Page) {
  await page.setViewportSize({ width: 320, height: 640 })
  await expect(container(page)).toBeInViewport({ ratio: 1 })
  await expect(reload(page)).toBeInViewport({ ratio: 1 })
  expect((await reload(page).boundingBox())?.height).toBeGreaterThanOrEqual(44)
  expect(await container(page).evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
}

async function reloadByKeyboard(page: Page, key: 'Enter' | 'Space') {
  await page.keyboard.press('Tab')
  await expect(reload(page)).toBeFocused()
  await page.keyboard.press(key)
  await expect(container(page)).toHaveCount(0)
}

// Everything a page can keep on the device.
function stored(page: Page) {
  return page.evaluate(async () => {
    const databases = await Promise.all((await indexedDB.databases()).map(({ name }) => new Promise((resolve, reject) => {
      const open = indexedDB.open(name!)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const names = [...open.result.objectStoreNames]
        const transaction = open.result.transaction(names)
        const rows = names.map(store => transaction.objectStore(store).getAll())
        transaction.oncomplete = () => {
          open.result.close()
          resolve([name, names.map((store, index) => [store, rows[index].result])])
        }
      }
    })))
    return { databases, local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie, caches: await caches.keys() }
  })
}

test('a missing main script shows the message, and Reload brings Kilala back', async ({ page }) => {
  await page.clock.install()
  await page.route(mainScript, route => route.abort('failed'))
  await page.goto('/')
  await expectMessage(page)
  await expect(start(page)).toHaveCount(0)
  await expectFits320(page)
  // WCAG rules, as in the other specs: the best-practice rules also want a main landmark and a heading.
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([])

  const requests: string[] = []
  page.on('request', request => requests.push(request.url()))
  await page.unroute(mainScript)
  // The files are reachable again, yet nothing happens until the guest asks.
  // Runs every timer due within an hour, then leaves real time for a reload to send its request.
  await page.clock.fastForward('01:00:00')
  await page.waitForTimeout(500)
  expect(requests).toEqual([])
  await expectMessage(page)

  await reloadByKeyboard(page, 'Enter')
  await expect(start(page)).toBeVisible()
})

test('a missing stylesheet shows the message above a usable page, and Reload restores the style', async ({ page }) => {
  await page.route(stylesheet, route => route.abort('failed'))
  await page.goto('/')
  await expectMessage(page)
  await expect(start(page)).toBeVisible()
  await expectFits320(page)
  expect((await new AxeBuilder({ page }).include('#load-failed')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([])
  await page.unroute(stylesheet)
  await reloadByKeyboard(page, 'Space')
  await expect(page.locator('body')).toHaveCSS('margin-top', '0px')
  await expect(start(page)).toBeVisible()
})

test('a missing stylesheet leaves the page usable without reloading', async ({ page }) => {
  const seen = await watchMessage(page)
  await page.route(stylesheet, route => route.abort('failed'))
  await onboard(page)
  await expect(message(page)).toBeVisible()
  // Shows that the watcher the "never shows" tests rely on does record.
  expect((await seen()).seen).toBe('yes')
})

test('a file the main script imports not arriving shows the message', async ({ page }) => {
  await page.route(mainScript, route => route.fulfill({ contentType: 'text/javascript', body: 'import "./missing.js"' }))
  await page.route('**/assets/missing.js', route => route.abort('failed'))
  await page.goto('/')
  await expectMessage(page)
})

for (const [answer200, contentType, body] of [
  ['a page', 'text/html', '<!doctype html><title>Kilala</title>'],
  ['an empty file', 'text/css', ''],
]) {
  test(`a stylesheet answered with ${answer200} and a 200 status shows the message`, async ({ page }) => {
    await page.route(stylesheet, route => route.fulfill({ status: 200, contentType, body }))
    await page.goto('/')
    await expectMessage(page)
    await expect(start(page)).toBeVisible()
  })
}

test('the alert is there and empty while a file is on its way, then holds the text and the button', async ({ page }) => {
  let fail = () => {}
  const held = new Promise<void>(resolve => { fail = resolve })
  await page.route(mainScript, async route => {
    await held
    await route.abort('failed')
  })
  const styled = page.waitForEvent('requestfinished', request => request.url().endsWith('.css'))
  await page.goto('/', { waitUntil: 'commit' })
  await styled
  await expect.poll(() => alertContents(page)).toEqual([])
  fail()
  await expect.poll(() => alertContents(page)).toEqual(spoken)
})

test('the message leaves saved data alone and sends nothing', async ({ page }) => {
  await onboard(page, 'Zyxwv')
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  const before = await stored(page)
  const requests: string[] = []
  // The whole address, so that a request to any host is seen.
  page.on('request', request => requests.push(request.method() + ' ' + request.url()))
  await page.route(mainScript, route => route.abort('failed'))
  await page.reload()
  await expectMessage(page)
  const own = new RegExp(`^GET ${production}(/|/assets/[^?]*|/mark\\.svg)$`)
  expect(requests.filter(request => !own.test(request))).toEqual([])
  expect(await stored(page)).toEqual(before)
  await page.unroute(mainScript)
  await reload(page).click()
  await expect(page.getByText('Time alone first')).toBeVisible()
})

test('a screen that fails after Kilala has started does not bring up the message', async ({ page }) => {
  const seen = await watchMessage(page)
  await page.route('**/assets/TodayDetails-*.css', route => route.abort('failed'))
  const failed = page.waitForEvent('requestfailed')
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await failed
  await expect(page.getByText('Couldn’t open this view')).toBeVisible()
  await expectNoMessage(page, seen)
})

test('a normal load never shows the message', async ({ page }) => {
  const seen = await watchMessage(page)
  await page.goto('/', { waitUntil: 'load' })
  await expect(start(page)).toBeVisible()
  await expectNoMessage(page, seen)
})

test.describe('with the dev server, which adds the styles from JavaScript', () => {
  test.use({ baseURL: `http://localhost:${Number(process.env.PORT ?? 5199)}` })

  test('a normal load never shows the message', async ({ page }) => {
    const seen = await watchMessage(page)
    await page.goto('/')
    await expect(start(page)).toBeVisible()
    await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
    await expectNoMessage(page, seen)
  })
})

test('a file from elsewhere failing does not show the message', async ({ page }) => {
  const seen = await watchMessage(page)
  // Stands in for something an extension or a host adds to the page.
  await page.route(production + '/', async route => {
    const response = await route.fetch()
    const body = (await response.text()).replace('</body>', '<script src="http://elsewhere.invalid/added.js"></script></body>')
    await route.fulfill({ response, body })
  })
  await page.route('http://elsewhere.invalid/**', route => route.abort('failed'))
  const failed = page.waitForEvent('requestfailed')
  await page.goto('/')
  await failed
  await expect(start(page)).toBeVisible()
  await expectNoMessage(page, seen)
})

test('a slow load that succeeds never shows the message', async ({ page }) => {
  const seen = await watchMessage(page)
  for (const file of [mainScript, stylesheet]) {
    await page.route(file, async route => {
      await new Promise(resolve => setTimeout(resolve, 3000))
      await route.continue()
    })
  }
  await page.goto('/')
  await expect(start(page)).toBeVisible()
  await expectNoMessage(page, seen)
})

test.describe('with the offline copy', () => {
  test.use({ serviceWorkers: 'allow' })

  test('an offline return visit never shows the message', async ({ page, context }) => {
    const seen = await watchMessage(page)
    await page.goto('/')
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await context.setOffline(true)
    await page.reload()
    await expect(start(page)).toBeVisible()
    await expectNoMessage(page, seen)
  })
})
