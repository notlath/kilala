// Run after npm run build. Local synthetic profiles only.
import http from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname } from 'node:path'
import { loadavg } from 'node:os'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const port = Number(process.env.PORT ?? 5209)
const locale = process.argv[2] ?? 'en'
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
const { questions } = await vite.ssrLoadModule('/src/catalog/index.ts')
const { messages } = await vite.ssrLoadModule('/src/i18n/index.ts')
await vite.close()
const t = messages[locale]
const files = new Map()
for (const item of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!item.isFile()) continue
  const path = item.parentPath + '/' + item.name
  files.set(path.slice(4), gzipSync(await readFile(path)))
}
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' }
const server = http.createServer((request, response) => {
  const path = request.url === '/' ? '/index.html' : request.url
  const bytes = files.get(path)
  if (!bytes) return response.writeHead(404).end()
  response.writeHead(200, { 'Content-Encoding': 'gzip', 'Content-Length': bytes.length,
    'Content-Type': types[extname(path)] ?? 'application/octet-stream' })
  response.end(bytes)
})
const browser = await chromium.launch()
server.listen(port, '127.0.0.1')
const cold = []
const saves = []
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
const date = { month: 2, day: 12, year: null }
function sample(question) {
  const { type } = question
  if (type === 'single') return { type, option: question.options[0].id }
  if (type === 'multi') return { type, options: [question.options[0].id] }
  if (type === 'date') return { type, ...date }
  if (type === 'dates') return { type, entries: [{ label: 'Fixture', ...date }] }
  return type === 'text' ? { type, text: 'Fixture' } : { type, entries: ['Fixture'] }
}
try {
  console.log(browser.version(), locale, loadavg())
  for (let i = 0; i < 20; i++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    const client = await context.newCDPSession(page)
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await client.send('Network.enable')
    await client.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: 500000, uploadThroughput: 500000,
    })
    const downloads = []
    context.on('response', response => {
      if (response.fromServiceWorker()) return
      const path = new URL(response.url()).pathname
      downloads.push({ path, worker: Boolean(response.request().serviceWorker()), bytes: Number(response.headers()['content-length']) })
    })
    const button = name => page.getByRole('button', { name, exact: true })
    await page.goto('http://127.0.0.1:' + port, { waitUntil: 'commit' })
    if (locale === 'fil') await page.getByRole('radio', { name: 'Taglish' }).click()
    await button(t['welcome.start']).click()
    await page.getByLabel(t['welcome.nickname']).fill('Fixture')
    await button(t['welcome.continue']).click()
    await page.getByRole('checkbox', { name: t['need.underStress.listen'] }).check({ trial: true })
    cold.push(Math.round(await page.evaluate(() => performance.now())))
    await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active))
    const size = list => list.reduce((sum, item) => sum + item.bytes, 0)
    console.log(JSON.stringify({ run: i + 1, ms: cold.at(-1), load: loadavg()[0],
      startupJS: size(downloads.filter(item => !item.worker && item.path.startsWith('/assets/') && item.path.endsWith('.js'))),
      worker: size(downloads.filter(item => item.worker)), downloads: i === 0 ? downloads : undefined }))
    if (i < 19) {
      await context.close()
      continue
    }
    await button(t['answer.cancel']).click()
    const rows = questions.map(question => ({ questionId: question.id, value: sample(question),
      source: question.sourcePolicy === 'none' ? null : 'confirmed', note: 'Fixture', revision: 1, updatedAt: Date.now() }))
    await page.evaluate(rows => new Promise((resolve, reject) => {
      const open = indexedDB.open('kilala')
      open.onsuccess = () => {
        const tx = open.result.transaction(['answers', 'profiles'], 'readwrite')
        const profile = tx.objectStore('profiles').index('role').getKey('partner')
        profile.onsuccess = () => {
          for (const row of rows) tx.objectStore('answers').add({ ...row, profileId: profile.result })
        }
        tx.oncomplete = () => { open.result.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    }), rows)
    await page.reload()
    for (let edit = 0; edit < 100; edit++) {
      await page.getByRole('button', { name: t['section.needs'] }).click()
      await page.getByRole('button', { name: /^(When Fixture has a hard day|Kapag mahirap ang araw ni Fixture)/ }).click()
      await page.getByLabel(t['answer.note']).fill('Fixture ' + edit)
      const save = button(t['answer.save'])
      await save.evaluate((node, saved) => {
        window.elapsed = new Promise(resolve => node.addEventListener('click', () => {
          const start = performance.now()
          const observer = new MutationObserver(() => {
            if (document.querySelector('[role=status]')?.textContent !== saved) return
            observer.disconnect()
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - start)))
          })
          observer.observe(document.body, { childList: true, subtree: true, characterData: true })
        }, { once: true }))
      }, t['answer.saved'])
      await save.click()
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      saves.push(Math.round(await page.evaluate(() => window.elapsed)))
      await page.getByRole('tab', { name: 'Today' }).click()
    }
    console.log(JSON.stringify({ rows: rows.length, cold, p75: percentile(cold, .75), saves, p95: percentile(saves, .95), load: loadavg() }))
  }
} finally {
  await browser.close()
  server.close()
}
