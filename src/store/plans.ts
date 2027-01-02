import { planDates } from '../recommend/ideas'
import { planRequest } from '../plans/request'
import { settlePlans, withoutReason } from '../plans/settle'
import { readGuest } from './index'
import { request, transact, writeForProfile } from './database'
import type { Locale } from '../i18n'
import type { AiSetting, Guest, Profile, RemovedSetting, SavedPlan } from './records'

export function answerVersions(guest: Guest) {
  return JSON.stringify(Object.values(guest.answers).map(answer => [answer.questionId, answer.revision]).sort())
}

// What the stored data would send now. Null when anything the plan depends on has changed since started was read.
export function currentRequest(started: Guest, ideaId: string, language: Locale) {
  return transact(['workspace', 'profiles', 'answers', 'settings', 'askList', 'plans'], 'readonly', transaction =>
    readRequest(transaction, started, ideaId, language))
}

async function readRequest(transaction: IDBTransaction, started: Guest, ideaId: string, language: Locale) {
  const partner: Profile | undefined = await request(transaction.objectStore('profiles').get(started.partner.id))
  if (!partner || await request(transaction.objectStore('workspace').count()) !== 1) return null
  const current = await readGuest(transaction, partner)
  const previous = (guest: Guest) => guest.plans?.find(plan => plan.ideaId === ideaId)?.id
  const item = planDates(current, { referenceDate: Date.now() }).items.find(item => item.id === ideaId)
  if (!item || !current.aiToken || current.aiToken !== started.aiToken
    || current.deletedPlans?.[ideaId] !== started.deletedPlans?.[ideaId]
    || previous(current) !== previous(started) || partner.nickname !== started.partner.nickname
    || answerVersions(current) !== answerVersions(started)) return null
  return planRequest(item, current, language)
}

export async function savePlan(started: Guest, row: SavedPlan, signal: AbortSignal) {
  return writeForProfile(started.partner.id, ['workspace', 'answers', 'settings', 'askList', 'plans'], async transaction => {
    if (row.profileId !== started.partner.id || !await readRequest(transaction, started, row.ideaId, row.language)
      || signal.aborted) return { status: 'stale' as const }
    await request(transaction.objectStore('plans').put(row))
    const settings = transaction.objectStore('settings')
    const removed: RemovedSetting | undefined = await request(settings.get('removedPlans'))
    if (removed) await request(settings.put({ ...removed, value: withoutReason(removed.value, row.ideaId) }))
    return { status: 'committed' as const }
  })
}

export function deletePlan(row: SavedPlan) {
  return writeForProfile(row.profileId, ['plans', 'settings'], async transaction => {
    const plans = transaction.objectStore('plans')
    const key = [row.profileId, row.ideaId]
    const current: SavedPlan | undefined = await request(plans.get(key))
    if (current?.id !== row.id) return { status: 'stale' as const }
    await request(plans.delete(key))
    // A request started before the first save would otherwise see an empty slot again.
    const settings = transaction.objectStore('settings')
    const ai: AiSetting | undefined = await request(settings.get('aiPlans'))
    if (ai) await request(settings.put({ ...ai, deleted: { ...ai.deleted, [row.ideaId]: row.id } }))
    return { status: 'committed' as const }
  })
}

// Runs inside the transaction that changed the answer, so both are stored or neither is.
export async function storeSettledPlans(transaction: IDBTransaction, before: Guest, after: Guest) {
  const settled = settlePlans(before, after)
  const plans = transaction.objectStore('plans')
  for (const row of after.plans ?? []) {
    const kept = settled.plans?.find(plan => plan.ideaId === row.ideaId)
    if (kept) await request(plans.put(kept))
    if (!kept) await request(plans.delete([row.profileId, row.ideaId]))
  }
  if (settled.plans?.length === after.plans?.length) return
  await request(transaction.objectStore('settings').put({ key: 'removedPlans', value: settled.removedPlans! } satisfies RemovedSetting))
}

export function dismissRemovedPlans(profileId: string) {
  return writeForProfile(profileId, ['settings'], async transaction => {
    await request(transaction.objectStore('settings').delete('removedPlans'))
    return { status: 'committed' as const }
  })
}
