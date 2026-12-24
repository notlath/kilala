import { expect, test, type Page } from '@playwright/test'
import { answer, denyNextWrite, onboard, openInsights, type Row } from './journey'

const multi = (...options: string[]) => ({ type: 'multi' as const, options })
const single = (option: string) => ({ type: 'single' as const, option })
const list = (...entries: string[]) => ({ type: 'list' as const, entries })

const switchLanguage = async (page: Page, language: 'English' | 'Taglish') => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: language }).click()
  await page.keyboard.press('Escape')
}

const snapshotInsights = (page: Page) => page.evaluate(async () => {
  const { loadGuest } = await import('/src/store/index.ts')
  const loaded = await loadGuest()
  if (loaded.status !== 'loaded' || !loaded.guest) throw Error('Expected guest')
  const panel = document.querySelector('[role="tabpanel"]:not([hidden])')!
  const categories = [...panel.querySelectorAll('section.category')].map(section => ({
    articles: section.querySelectorAll('article.detail').length,
    expanded: section.querySelector('[aria-expanded]')?.getAttribute('aria-expanded') ?? null,
    sources: [...section.querySelectorAll('article.detail .source')].map(node =>
      ['confirmed', 'observed', 'guess'].find(kind => node.classList.contains(kind)) ?? null),
  }))
  const liveCount = panel.querySelector('[aria-live="polite"]')?.textContent?.match(/\d+/g) ?? []
  return {
    answerIds: Object.keys(loaded.guest.answers).sort(),
    answerSources: Object.fromEntries(Object.entries(loaded.guest.answers).map(([id, row]) => [id, row?.source ?? null])),
    flags: [...loaded.guest.flags].sort(),
    filters: loaded.guest.filters,
    categories,
    liveCount,
  }
})

test('language selection persists across reload, updates lang and title, and re-translates the post-delete notice', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page).toHaveTitle('Kilala — Get to know your partner')

  await page.getByRole('radio', { name: 'Taglish' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
  await expect(page).toHaveTitle('Kilala — Mas kilalanin ang partner mo')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
  await expect(page).toHaveTitle('Kilala — Mas kilalanin ang partner mo')
  await expect(page.getByRole('radio', { name: 'Taglish' })).toBeChecked()

  await page.getByRole('radio', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page).toHaveTitle('Kilala — Get to know your partner')

  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByLabel('Nickname').fill('Mika')
  await page.getByRole('button', { name: 'Continue' }).click()
  await answer(page, 'Time alone first', 'They told me')

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page.getByRole('status')).toHaveText('All Kilala data deleted.')

  await page.getByRole('radio', { name: 'Taglish' }).click()
  await expect(page.getByRole('status')).toHaveText('Nabura na ang lahat ng data sa Kilala.')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil')
  await expect(page).toHaveTitle('Kilala — Mas kilalanin ang partner mo')
})

test('switching language mid-section preserves unsaved drafts, open question, validation error, month select and typed text', async ({ page }) => {
  await onboard(page)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('tab', { name: 'Discover' }).click()
  await page.getByRole('button', { name: 'Start: Personality and communication' }).click()

  await page.getByRole('radio', { name: 'Something else' }).check()
  await page.getByLabel('Describe it in your own words').fill('{nickname} Café & Tea')
  await page.getByLabel('Note (optional)').fill('Keep {them} verbatim')
  await page.getByRole('button', { name: 'Save answer' }).click()
  await expect(page.getByRole('alert')).toContainText('Choose how you know this.')

  // Open Settings over the open section draft, type an unsaved nickname change, and switch language.
  await page.getByRole('button', { name: 'Settings' }).click()
  const settings = page.getByRole('dialog')
  await settings.getByLabel('Nickname').fill('Mikay')
  await settings.getByRole('radio', { name: 'Taglish' }).click()
  await expect(settings.getByLabel('Nickname')).toHaveValue('Mikay')
  await expect(settings.getByRole('button', { name: 'I-save ang detalye' })).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(page.getByRole('heading', { name: 'Pagkatapos ng mahabang linggo, ano ang karaniwang gusto ni Mika?' })).toBeVisible()
  await expect(page.getByLabel('Ilarawan sa sarili mong salita')).toHaveValue('{nickname} Café & Tea')
  await expect(page.getByLabel('Note (optional)')).toHaveValue('Keep {them} verbatim')
  await expect(page.getByRole('alert')).toContainText('Piliin kung paano mo ito nalaman.')

  // Also verify month select labels update immediately across language switch.
  await page.getByRole('button', { name: 'Lahat ng section' }).click()
  await page.getByRole('button', { name: 'Simulan: Mahahalagang petsa' }).click()
  await page.getByRole('combobox', { name: 'Buwan' }).click()
  await page.getByRole('option', { name: 'Pebrero' }).click()
  await expect(page.getByRole('combobox', { name: 'Buwan' })).toHaveText('Pebrero')

  await switchLanguage(page, 'English')
  await expect(page.getByRole('combobox', { name: 'Month' })).toHaveText('February')
})

test('switching language on Insights in both directions preserves filters, expanded categories, typed text, IDs, sources and order', async ({ page }) => {
  const rows: Row[] = [
    ['comm.directness', single('hints'), 'confirmed'],
    ['need.underStress', multi('timeAlone'), 'confirmed'],
    ['need.thanksFor', list('Morning coffee {nickname}'), 'observed'],
    ['food.cuisines', multi('filipino', 'thai', 'korean', 'japanese'), 'confirmed'],
    ['food.dining', multi('casual', 'homeCooked', 'streetFood'), 'confirmed'],
    ['life.travel', multi('beach', 'foodTrips'), 'confirmed'],
    ['life.hobbies', list('Ube halaya {nickname}'), 'guess'],
    ['gift.wishes', list('Film camera'), 'confirmed'],
  ]
  await openInsights(page, rows)
  // Flag an unanswered question so flags stay tracked across language switches.
  await page.evaluate(async () => {
    const { loadGuest, saveFlag } = await import('/src/store/index.ts')
    const loaded = await loadGuest()
    if (loaded.status !== 'loaded' || !loaded.guest) throw Error('Expected guest')
    await saveFlag(loaded.guest.partner, 'habit.afterConflict', true)
  })
  await page.reload()
  await page.getByRole('tab', { name: 'Insights' }).click()

  const panel = page.getByRole('tabpanel', { name: 'Insights' })
  await page.getByRole('combobox', { name: 'Budget for this plan' }).click()
  await page.getByRole('option', { name: '₱500 to ₱2,000', exact: true }).click()
  await page.getByRole('combobox', { name: 'Time you have' }).click()
  await page.getByRole('option', { name: 'Half a day', exact: true }).click()

  const dateCategory = panel.locator('section.category', { has: page.getByRole('heading', { level: 2, name: 'Date ideas', exact: true }) })
  await dateCategory.getByRole('button', { name: /^Show \d+ more: Date ideas$/ }).click()
  await expect(dateCategory.getByRole('button', { name: 'Show fewer: Date ideas' })).toHaveAttribute('aria-expanded', 'true')

  const inEnglish = await snapshotInsights(page)
  expect(inEnglish.flags).toEqual(['habit.afterConflict'])
  expect(inEnglish.filters).toEqual({ budget: '500To2000', time: 'halfDay' })

  await switchLanguage(page, 'Taglish')
  await expect(page.getByRole('combobox', { name: 'Budget para sa planong ito' })).toHaveText('₱500 hanggang ₱2,000')
  await expect(page.getByRole('combobox', { name: 'Oras na mayroon ka' })).toHaveText('Kalahating araw')
  await expect(panel.getByRole('button', { name: 'Magpakita ng mas kaunti: Mga date idea' })).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toContainText('Morning coffee {nickname}')
  await expect(panel).toContainText('Ube halaya {nickname}')

  const inTaglish = await snapshotInsights(page)
  expect(inTaglish).toEqual(inEnglish)

  await switchLanguage(page, 'English')
  await expect(page.getByRole('combobox', { name: 'Budget for this plan' })).toHaveText('₱500 to ₱2,000')
  await expect(page.getByRole('combobox', { name: 'Time you have' })).toHaveText('Half a day')
  await expect(dateCategory.getByRole('button', { name: 'Show fewer: Date ideas' })).toHaveAttribute('aria-expanded', 'true')
  expect(await snapshotInsights(page)).toEqual(inEnglish)
})

test('switching language keeps a temporary session and its in-memory answer', async ({ page }) => {
  await onboard(page)
  await page.evaluate(denyNextWrite)
  await answer(page, 'Time alone first', 'They told me')
  await page.getByRole('button', { name: 'Use temporary session' }).click()
  await expect(page.getByRole('status')).toContainText('Temporary session.')
  await expect(page.getByRole('heading', { name: 'Give Mika a little room' })).toBeVisible()

  await switchLanguage(page, 'Taglish')
  await expect(page.getByRole('status')).toContainText('Temporary session ito.')
  await expect(page.getByRole('heading', { name: 'Bigyan muna ng space si Mika' })).toBeVisible()
})

test('the UI SDK agent operates Kilala in Taglish with named controls', async ({ page }) => {
  await page.goto('/tests/design-agent.html?taglish')
  await expect(page.locator('#result')).not.toHaveText('Testing…')
  await expect(page.locator('#result')).toHaveText('PASS')
})
