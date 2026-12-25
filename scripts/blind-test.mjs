// Calls three real AI models with made-up profiles, for the AI plan blind test. Only a person starts this:
//   node scripts/blind-test.mjs
// Nothing else may run it. README.md explains the two environment variables and the files it writes.
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const account = process.env.CLOUDFLARE_ACCOUNT_ID ?? ''
const token = process.env.CLOUDFLARE_AUTH_TOKEN ?? ''
// Checked before any use, because fetch repeats a header it cannot send, and so the token, in its error.
const problems = [
  /^[0-9a-f]{32}$/i.test(account) ? null : 'CLOUDFLARE_ACCOUNT_ID must be set to the 32-character account ID.',
  /^[\x21-\x7e]+$/.test(token) ? null : 'CLOUDFLARE_AUTH_TOKEN must be set to a Workers AI token, without spaces or line breaks.',
].filter(Boolean)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
const { planMessages, readPlan } = await vite.ssrLoadModule('/src/plans/plan.ts')
const { firstRequest, profiles } = await vite.ssrLoadModule('/src/plans/blindTest/profiles.ts')
const { models, readReply, summarize } = await vite.ssrLoadModule('/src/plans/blindTest/run.ts')
const { buildSheets, toCsv } = await vite.ssrLoadModule('/src/plans/blindTest/sheet.ts')
await vite.close()

const startedAt = new Date().toISOString()
const folder = `blind-test-runs/${startedAt.replaceAll(':', '-')}`
const [share, secret] = [`${folder}/for-participants`, `${folder}/keep-private`]
await mkdir(secret, { recursive: true })
const calls = []
const requests = []
const results = []
for (const profile of profiles) {
  const request = firstRequest(profile)
  const plans = []
  requests.push(planMessages(request))
  // One at a time, so the calls do not slow each other down. A failed call is never repeated.
  for (const { id, settings } of models) {
    const { call, plan } = await ask(id, { messages: planMessages(request), ...settings })
    calls.push({ profile: profile.id, model: id, ...call })
    plans.push(plan)
    await saveRun()
    console.log(`${calls.length}/${profiles.length * models.length} ${(call.ms / 1000).toFixed(1)} s ${call.error ?? (plan ? 'ok' : 'not in the requested format')}`)
  }
  results.push({ profile, request, plans })
  if (calls.every(({ inFormat }) => !inFormat)) {
    console.error(`Stopped: no model returned the requested format for the first profile. The replies are in ${secret}/run.json.`)
    process.exit(1)
  }
}

const { sheets, key } = buildSheets(results, models.map(({ id }) => id), Math.random)
await mkdir(share)
await Promise.all([
  ...sheets.map((rows, index) => writeFile(`${share}/sheet-${index + 1}.csv`, toCsv(rows))),
  writeFile(`${secret}/answer-key.csv`, toCsv(key)),
])
console.table(summarize(calls))
console.log(`Share only ${share}. ${secret} says which side is AI.`)

// Saved after every reply, so stopping a run keeps them. Renamed into place, so the file is always complete.
async function saveRun() {
  const file = `${secret}/run.json`
  await writeFile(`${file}.part`, hide(JSON.stringify({ startedAt, summary: summarize(calls), calls, requests }, null, 2)))
  await rename(`${file}.part`, file)
}

function hide(text) {
  return text.replaceAll(token, '[token]').replaceAll(new RegExp(account, 'gi'), '[account]')
}

async function ask(model, body) {
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    })
    // An error page is not JSON, and its status says more than the failed read.
    const received = await (response.ok ? response.json() : response.json().catch(() => null))
    const ms = elapsed()
    const { reply, tokens } = readReply(received)
    if (!response.ok) {
      const reasons = (received?.errors ?? []).map(({ code, message }) => `${code} ${message}`).join('; ')
      return { call: { ms, inFormat: false, tokens, error: hide(`HTTP ${response.status} ${reasons}`), reply }, plan: null }
    }
    const plan = readPlan(reply)
    return { call: { ms, inFormat: plan !== null, tokens, error: null, reply }, plan }
  } catch (error) {
    // The name only, such as TimeoutError, so nothing from the request can end up in the record.
    return { call: { ms: elapsed(), inFormat: false, tokens: null, error: error.name, reply: null }, plan: null }
  }
}
