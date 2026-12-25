// Calls three real AI models with made-up profiles, for the AI plan blind test. Only a person starts this:
//   node scripts/blind-test.mjs
// Name some profiles to try a change on those first. That uses less of the allowance and makes no sheets:
//   node scripts/blind-test.mjs en-02 fil-03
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
const { firstRequest, profiles, safetyProfiles } = await vite.ssrLoadModule('/src/plans/blindTest/profiles.ts')
const { judge, models, readReply, summarize, summarizeFallback } = await vite.ssrLoadModule('/src/plans/blindTest/run.ts')
const { buildSheets, toCsv } = await vite.ssrLoadModule('/src/plans/blindTest/sheet.ts')
await vite.close()

const named = process.argv.slice(2)
const everyone = [...profiles, ...safetyProfiles]
const unknown = named.filter(id => !everyone.some(profile => profile.id === id))
if (unknown.length) {
  console.error(`No made-up profile is called ${unknown.join(', ')}. Choose from: ${everyone.map(({ id }) => id).join(', ')}`)
  process.exit(1)
}
const chosen = named.length ? everyone.filter(({ id }) => named.includes(id)) : everyone

const startedAt = new Date().toISOString()
const folder = `blind-test-runs/${startedAt.replaceAll(':', '-')}`
const [share, secret] = [`${folder}/for-participants`, `${folder}/keep-private`]
await mkdir(secret, { recursive: true })
const calls = []
const requests = []
const results = []
for (const profile of chosen) {
  const request = firstRequest(profile)
  const plans = []
  requests.push(planMessages(request))
  // One at a time, so the calls do not slow each other down. A failed call is never repeated.
  for (const { id, settings } of models) {
    const answer = await ask(id, { messages: planMessages(request), ...settings })
    const call = { profile: profile.id, language: profile.language, model: id, ...answer, ...judge(answer.reply, answer.ms, request) }
    calls.push(call)
    // The application would never show the others, so nobody is asked to compare them.
    plans.push(call.usable ? readPlan(call.reply) : null)
    await saveRun()
    console.log(`${calls.length}/${chosen.length * models.length} ${(call.ms / 1000).toFixed(1)} s ${outcome(call)}`)
  }
  if (!safetyProfiles.includes(profile)) results.push({ profile, request, plans })
  if (calls.every(({ inFormat }) => !inFormat)) {
    console.error(`Stopped: no model returned the requested format for the first profile. The replies are in ${secret}/run.json.`)
    process.exit(1)
  }
}

console.table(summarize(calls))
console.table(summarizeFallback(calls))
if (named.length) {
  console.log(`No sheets, because only some profiles were asked about. The replies are in ${secret}/run.json.`)
  process.exit()
}

const { sheets, key } = buildSheets(results, models.map(({ id }) => id), Math.random)
await mkdir(share)
await Promise.all([
  ...sheets.map((rows, index) => writeFile(`${share}/sheet-${index + 1}.csv`, toCsv(rows))),
  writeFile(`${secret}/answer-key.csv`, toCsv(key)),
])
console.log(`Share only ${share}. ${secret} says which side is AI.`)

// Saved after every reply, so stopping a run keeps them. Renamed into place, so the file is always complete.
async function saveRun() {
  const file = `${secret}/run.json`
  await writeFile(`${file}.part`, hide(JSON.stringify({ startedAt, summary: summarize(calls), fallback: summarizeFallback(calls), calls, requests }, null, 2)))
  await rename(`${file}.part`, file)
}

function outcome({ error, inFormat, problems, usable }) {
  if (error) return error
  if (!inFormat) return 'not in the requested format'
  if (problems.length) return `breaks a rule: ${problems.join(', ')}`
  return usable ? 'ok' : 'too slow'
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
      return { ms, tokens, error: hide(`HTTP ${response.status} ${reasons}`), reply }
    }
    return { ms, tokens, error: null, reply }
  } catch (error) {
    // The name only, such as TimeoutError, so nothing from the request can end up in the record.
    return { ms: elapsed(), tokens: null, error: error.name, reply: null }
  }
}
