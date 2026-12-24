import { expect, test } from '@playwright/test'
import { answer, onboard } from './journey'

test('no request carries profile data', async ({ page, baseURL }) => {
  const requests: { url: string; method: string; body: string | null }[] = []
  page.on('request', request =>
    requests.push({ url: request.url(), method: request.method(), body: request.postData() }))
  const frames: string[] = []
  page.on('websocket', socket => socket.on('framesent', frame => frames.push(String(frame.payload))))

  await onboard(page, 'Zyxwv')
  await page.getByLabel('Note').fill('Qponm')
  await answer(page, 'Time alone first', 'They told me')
  await expect(page.getByRole('status')).toHaveText('Saved on this device')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Zyxwv & me' })).toBeVisible()

  expect(requests.length).toBeGreaterThan(0)
  expect(requests.filter(({ url, method, body }) =>
    new URL(url).origin !== baseURL || method !== 'GET' || body !== null)).toEqual([])
  expect(JSON.stringify([requests, frames, page.url()])).not.toMatch(/Zyxwv|Qponm|timeAlone|confirmed/)
})
