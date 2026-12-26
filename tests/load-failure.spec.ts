import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { answer, onboard } from './journey'
import { production } from './production'

// A service worker would answer from its copy, past the blocked routes.
test.use({ baseURL: production, serviceWorkers: 'block' })

const mainScript = '**/assets/index-*.js'
const stylesheet = '**/assets/index-*.css'
// Kilala has other alerts, so this one is found by ID and its role is asserted.
const message = (page: Page) => page.locator('#load-failed')
const reload = (page: Page) => page.getByRole('button', { name: 'Reload / I-reload' })
const start = (page: Page) => page.getByRole('button', { name: 'Start' })

// Reports whether the message was ever visible, not only whether it is visible at the end.
async function watchMessage(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.getElementById('load-failed')?.checkVisibility()) sessionStorage.setItem('seen', 'yes')
    }).observe(document, { subtree: true, childList: true, attributes: true })
  })
  return () => page.evaluate(() => sessionStorage.getItem('seen'))
}

async function expectMessage(page: Page) {
  await expect(message(page)).toBeVisible()
  await expect(message(page)).toHaveRole('alert')
  await expect(message(page).locator('p[lang="en"]')).toHaveText(
    'Kilala didn’t load completely. Check your connection, then reload.')
  await expect(message(page).locator('p[lang="fil"]')).toHaveText(
    'Hindi na-load nang buo ang Kilala. I-check ang connection mo, tapos i-reload.')
  await expect(reload(page).locator('[lang="en"]')).toHaveText('Reload')
  await expect(reload(page).locator('[lang="fil"]')).toHaveText('I-reload')
}

async function expectFits320(page: Page) {
  await page.setViewportSize({ width: 320, height: 640 })
  await expect(message(page)).toBeInViewport({ ratio: 1 })
  await expect(reload(page)).toBeInViewport({ ratio: 1 })
  expect((await reload(page).boundingBox())?.height).toBeGreaterThanOrEqual(44)
  expect(await message(page).evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
}

async function reloadByKeyboard(page: Page, key: 'Enter' | 'Space') {
  await page.keyboard.press('Tab')
  await expect(reload(page)).toBeFocused()
  await page.keyboard.press(key)
  await expect(message(page)).toBeHidden()
}

test('a missing main script shows the message, and Reload brings Kilala back', async ({ page }) => {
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
  await page.waitForTimeout(1500)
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
  expect(await seen()).toBe('yes')
})

test('a file the main script imports not arriving shows the message', async ({ page }) => {
  await page.route(mainScript, route => route.fulfill({ contentType: 'text/javascript', body: 'import "./missing.js"' }))
  await page.route('**/assets/missing.js', route => route.abort('failed'))
  await page.goto('/')
  await expectMessage(page)
})

test('the message leaves saved data alone and sends nothing', async ({ page }) => {
  await onboard(page, 'Zyxwv')
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  const requests: string[] = []
  page.on('request', request => requests.push(request.method() + ' ' + new URL(request.url()).pathname))
  await page.route(mainScript, route => route.abort('failed'))
  await page.reload()
  await expectMessage(page)
  expect(requests.filter(request => !/^GET (\/|\/assets\/.*|\/mark\.svg)$/.test(request))).toEqual([])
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
  expect(await seen()).toBeNull()
})

test('a normal load never shows the message', async ({ page }) => {
  const seen = await watchMessage(page)
  await page.goto('/', { waitUntil: 'load' })
  await expect(start(page)).toBeVisible()
  await expect(message(page)).toBeHidden()
  expect(await seen()).toBeNull()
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
  expect(await seen()).toBeNull()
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
  await expect(message(page)).toBeHidden()
  expect(await seen()).toBeNull()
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
    await expect(message(page)).toBeHidden()
    expect(await seen()).toBeNull()
  })
})
