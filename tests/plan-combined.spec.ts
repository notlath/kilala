import { expect, test, type Page, type Route } from '@playwright/test'
import { openInsights } from './journey'

const reply = (introduction: string, backup = 'Rest.') => ({
  model: 'fake-one', promptVersion: 1,
  plan: {
    introduction, backup, prepare: ['Shoes'], personalTouch: 'Find a shady path.',
    steps: ['Choose a route.', 'Walk.', 'Head back.'].map(text => ({ text, minutes: 15 })),
  },
})
const echo = (route: Route) => ({ 'x-plan-request': route.request().headers()['x-plan-request'] })

async function enable(page: Page) {
  await openInsights(page, [
    ['life.hobbies', { type: 'list', entries: ['Walking'] }, 'confirmed'],
    ['comm.uncomfortable', { type: 'list', entries: ['Salary'] }, 'guess'],
  ])
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('checkbox', { name: 'AI plans' }).press('Space')
  await page.keyboard.press('Escape')
}

async function send(page: Page) {
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
}

function stored(page: Page) {
  return page.evaluate(async () => {
    const { openDatabase, request } = await import('/src/store/database.ts')
    const db = await openDatabase()
    const read = (name: string) => request(db.transaction(name).objectStore(name).getAll())
    const rows = { plans: await read('plans'), settings: (await read('settings')).map(row => row.key) }
    db.close()
    return rows
  })
}

test('a device rejection saves nothing, keeps the old plan, returns the allowance and needs a new approval', async ({ page }) => {
  await enable(page)
  let introduction = 'A quiet walk.'
  const sent: Record<string, string>[] = []
  const refunds: Record<string, string>[] = []
  await page.route('**/api/plan', route => {
    const headers = route.request().headers()
    if (headers['x-plan-refund']) {
      expect(route.request().postData()).toBeNull()
      refunds.push(headers)
      return route.fulfill({ json: { refunded: true } })
    }
    sent.push(headers)
    return route.fulfill({ headers: echo(route), json: reply(introduction, sent.length === 2 ? 'Pag-usapan ang sahod.' : 'Rest.') })
  })
  await send(page)
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
  const before = await stored(page)
  expect(before.plans).toHaveLength(1)
  expect(refunds).toEqual([])

  await page.evaluate(() => {
    new MutationObserver(() => {
      if (/Rejected introduction|sahod/.test(document.body.textContent ?? '')) document.body.dataset.rejected = 'shown'
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
  })
  introduction = 'Rejected introduction.'
  await send(page)
  const status = page.getByRole('status').filter({ hasText: 'passed the checks' })
  await expect(status).toBeVisible()
  await expect(status).toContainText('uncomfortable topics')
  expect(refunds).toHaveLength(1)
  expect(refunds[0]['x-plan-request']).toBe(sent[1]['x-plan-request'])
  expect(refunds[0]['x-plan-guest']).toBe(sent[1]['x-plan-guest'])
  await expect(page.getByText('A quiet walk.')).toBeVisible()
  await expect(page.locator('body')).not.toHaveAttribute('data-rejected', 'shown')
  expect(await stored(page)).toEqual(before)

  introduction = 'A better walk.'
  await page.getByRole('button', { name: /Make an AI plan/ }).click()
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeVisible()
  expect(sent).toHaveLength(2)
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.getByText('A better walk.')).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()
  await expect(page.getByText('A better walk.')).toBeVisible()
  await expect(page.getByText('A quiet walk.')).toHaveCount(0)
})

test('a used-up limit beside a saved plan ends its sentence before the AI notice', async ({ page }) => {
  await enable(page)
  await send(page)
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
  await page.route('**/api/plan', route => route.fulfill({ status: 429, json: { error: 'guest' } }))
  await send(page)
  await expect(page.getByRole('status').filter({ hasText: 'three plans' })).toHaveText(/Try again after .+\. Written by AI/)
})

test('delete all data clears plans, the setting and the anonymous ID, and a late refund restores nothing', async ({ page }) => {
  await enable(page)
  await send(page)
  await expect(page.getByRole('button', { name: /Delete plan/ })).toBeVisible()
  const before = await stored(page)
  expect(before.plans).toHaveLength(1)
  expect(before.settings).toEqual(expect.arrayContaining(['aiPlans', 'allowance']))

  const held = new Promise<Route>(resolve => {
    void page.route('**/api/plan', route => route.request().headers()['x-plan-refund']
      ? resolve(route)
      : route.fulfill({ headers: echo(route), json: reply('Rejected introduction.', 'Talk about salary.') }))
  })
  await send(page)
  const refund = await held
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Delete all data' }).click()
  await expect(page.getByRole('dialog', { name: /Mika/ })).toContainText('saved AI plans, the AI plans setting and random ID')
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page.getByText('All Kilala data deleted.')).toBeVisible()
  await refund.fulfill({ json: { refunded: true } })
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 200)))
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  expect(await stored(page)).toEqual({ plans: [], settings: [] })
})

test('the Taglish delete confirmation names the plans, the setting and the random ID', async ({ page }) => {
  await enable(page)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('radio', { name: 'Taglish' }).click()
  await page.getByRole('button', { name: 'Burahin ang lahat ng data' }).click()
  await expect(page.getByRole('dialog', { name: /Mika/ })).toContainText('mga naka-save na AI plan, setting at random ID ng AI plans')
})

for (const damaged of [false, true]) {
  test(`records from before AI plans and a new plan and ID ${damaged ? 'are left alone when the ID is damaged' : 'survive the next upgrades'}`, async ({ page }) => {
    await page.goto('/mark.svg')
    const result = await page.evaluate(async damaged => {
      const { openDatabase, upgrades, request } = await import('/src/store/database.ts')
      const { planHeaders } = await import('/src/plans/allowance.ts')
      const old = await openDatabase(upgrades.slice(0, 1))
      const names = [...old.objectStoreNames]
      const tx = old.transaction(names, 'readwrite')
      tx.objectStore('workspace').add({ id: 'old', createdAt: 1 })
      tx.objectStore('profiles').add({ id: 'partner', nickname: 'Mika', role: 'partner', pronouns: null })
      tx.objectStore('profiles').add({ id: 'partner:self', nickname: '', role: 'self', pronouns: null })
      tx.objectStore('askList').add({ profileId: 'partner', questionId: 'life.hobbies' })
      for (const setting of [
        { key: 'locale', value: 'fil' }, { key: 'resume', value: 'food.favorites' }, { key: 'cleared:partner:gift.wishes', value: 3 },
        { key: 'filters:partner', value: { budget: 'free', time: null } },
      ]) tx.objectStore('settings').add(setting)
      for (const profileId of ['partner', 'partner:self']) tx.objectStore('answers').add({
        profileId, questionId: 'life.hobbies', value: { type: 'list', entries: ['Walking'] },
        revision: 2, updatedAt: 2, note: '', source: profileId === 'partner' ? 'confirmed' : null,
      })
      const snapshot = async (database: IDBDatabase) => Object.fromEntries(await Promise.all([...database.objectStoreNames].map(async name =>
        [name, await request(database.transaction(name).objectStore(name).getAll())])))
      const before = await snapshot(old)
      old.close()
      const current = await openDatabase()
      const upgraded = await snapshot(current)
      current.close()

      await planHeaders('partner', null)
      const db = await openDatabase()
      const { dateIdeas } = await import('/src/recommend/catalog/dates.ts')
      await request(db.transaction('plans', 'readwrite').objectStore('plans').add({
        profileId: 'partner', ideaId: dateIdeas[0].id, id: 'plan', language: 'en', model: 'fake-one', promptVersion: 1, revisions: { 'life.hobbies': 2 },
        plan: { introduction: 'Walk.', steps: ['One.', 'Two.', 'Three.'].map(text => ({ text, minutes: 15 })), prepare: ['Shoes'], personalTouch: 'Shade.', backup: 'Rest.' },
      }))
      if (damaged) await request(db.transaction('settings', 'readwrite').objectStore('settings').put({ key: 'allowance', value: { day: 'today', id: 'x' } }))
      const saved = await snapshot(db)
      db.close()
      const next = await openDatabase([...upgrades, () => {}]).catch(() => null)
      next?.close()
      const last = await request(indexedDB.open('kilala'))
      const after = await snapshot(last)
      last.close()
      return { before, upgraded, saved, after, accepted: !!next }
    }, damaged)
    expect(result.before.answers).toHaveLength(2)
    expect(result.upgraded).toEqual({ ...result.before, plans: [] })
    expect(result.saved.settings).toHaveLength(5)
    expect(result.saved.plans).toHaveLength(1)
    expect(result.after).toEqual(result.saved)
    expect(result.accepted).toBe(!damaged)
  })
}
