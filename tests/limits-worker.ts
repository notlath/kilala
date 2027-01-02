import worker, { PlanLimits as Limits } from '../src/plans/worker'
import { fakeEnvironment } from './plan-fixture'

type Storage = ConstructorParameters<typeof Limits>[0]['storage'] & {
  list(): Promise<Map<string, unknown>>
  getAlarm(): Promise<number | null>
}
// Adds a way to read the real storage and run the scheduled cleanup without waiting a day.
export class PlanLimits extends Limits {
  private stored: Storage
  constructor(state: { storage: Storage }) {
    super(state)
    this.stored = state.storage
  }
  async fetch(request: Request) {
    const { pathname } = new URL(request.url)
    if (pathname === '/') return super.fetch(request)
    if (pathname === '/cleanup') await this.alarm()
    return Response.json({ alarm: await this.stored.getAlarm(), rows: [...await this.stored.list()] })
  }
}

export default {
  fetch(request: Request, env: Parameters<typeof worker.fetch>[1], context: Parameters<typeof worker.fetch>[2]) {
    const mode = request.headers.get('mode')
    const { pathname } = new URL(request.url)
    if (pathname !== '/api/plan') {
      return env.LIMITS!.getByName(new Date().toISOString().slice(0, 10)).fetch('https://counter' + pathname, {})
    }
    const AI = { async run(...args: Parameters<typeof fakeEnvironment.AI.run>) {
      if (mode === 'hang') return new Promise<never>(() => {})
      if (mode === 'reject' || (mode === 'fallback' && args[0] === 'fake-one')) return { response: null }
      return fakeEnvironment.AI.run(...args)
    } }
    return worker.fetch(request, { ...env, ...fakeEnvironment, AI, PLAN_ENABLED: mode === 'off' ? '0' : '1', LIMITS: mode === 'down' ? undefined : env.LIMITS }, context)
  },
}
