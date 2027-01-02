const actions = ['start', 'fallback', 'success', 'failed', 'refund'] as const
export type Action = typeof actions[number]
const dailyAttempts = 100
// The Worker's deadline. A pending plan stops holding its place after this.
const waitLimit = 15_000

type Entry = {
  guest: string
  id: string
  started: number
  status: 'pending' | 'success' | 'failed' | 'refunded'
}
type Day = { attempts: number; entries: Entry[] }
type Transaction = {
  get(key: string): Promise<Day | undefined>
  put(key: string, value: Day): Promise<void>
  setAlarm(time: number): Promise<void>
}
type Storage = {
  transaction<T>(run: (tx: Transaction) => Promise<T>): Promise<T>
  deleteAll(): Promise<void>
}

export class PlanLimits {
  private storage: Storage
  constructor(state: { storage: Storage }) {
    this.storage = state.storage
  }

  async fetch(request: Request) {
    const input: unknown = await request.json()
    if (!input || typeof input !== 'object' || !('guest' in input) || typeof input.guest !== 'string'
      || !('id' in input) || typeof input.id !== 'string' || !('action' in input)) return new Response('invalid')
    const { guest, id } = input
    const action = actions.find(known => known === input.action)
    if (!action) return new Response('invalid')
    const result = await this.storage.transaction(async tx => {
      const now = Date.now()
      const stored = await tx.get('day')
      const day = stored ?? { attempts: 0, entries: [] }
      const outcome = record(day, { guest, id, action }, now)
      if (outcome !== 'ok') return outcome
      if (!stored) await tx.setAlarm(now + 86_400_000)
      await tx.put('day', day)
      return outcome
    })
    return new Response(result)
  }

  alarm() {
    return this.storage.deleteAll()
  }
}

// Changes the day only when the action is allowed.
function record(day: Day, { guest, id, action }: { guest: string; id: string; action: Action }, now: number) {
  const mine = day.entries.filter(row => row.guest === guest)
  const entry = mine.find(row => row.id === id)
  const recent = (row: Entry) => now - row.started < waitLimit
  if (action === 'start') {
    if (day.entries.some(row => row.id === id)) return 'rapid'
    if (day.attempts >= dailyAttempts) return 'limit'
    if (mine.filter(row => row.status === 'success').length >= 3) return 'guest'
    // A pending plan may still fail, so ask for a pause instead of ending the guest's day.
    if (mine.filter(row => row.status === 'success' || (row.status === 'pending' && recent(row))).length >= 3
      || mine.filter(recent).length >= 3) return 'rapid'
    day.entries.push({ guest, id, started: now, status: 'pending' })
    day.attempts++
    return 'ok'
  }
  if (action === 'refund') {
    if (entry?.status !== 'success' || mine.some(row => row.status === 'refunded')) return 'invalid'
    entry.status = 'refunded'
    return 'ok'
  }
  if (action === 'failed' && entry) {
    // The Worker can lose the success acknowledgement before it delivers the plan.
    entry.status = 'failed'
    return 'ok'
  }
  if (!entry || entry.status !== 'pending' || !recent(entry)) return 'failed'
  if (action === 'success') {
    entry.status = 'success'
    return 'ok'
  }
  if (day.attempts >= dailyAttempts) return 'limit'
  day.attempts++
  return 'ok'
}
