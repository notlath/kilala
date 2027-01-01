import { planDates } from '../recommend/ideas'
import { planRequest } from '../plans/request'
import { readGuest } from './index'
import { request, writeForProfile } from './database'
import type { AiSetting, Guest, Profile, SavedPlan } from './records'

export function answerVersions(guest: Guest) {
  return JSON.stringify(Object.values(guest.answers).map(answer => [answer.questionId, answer.revision]).sort())
}

export async function savePlan(started: Guest, row: SavedPlan, signal: AbortSignal) {
  return writeForProfile(started.partner.id, ['workspace', 'answers', 'settings', 'askList', 'plans'], async transaction => {
    const partner: Profile = await request(transaction.objectStore('profiles').get(started.partner.id))
    const current = await readGuest(transaction, partner)
    const previous = (guest: Guest) => guest.plans?.find(plan => plan.ideaId === row.ideaId)?.id
    const item = planDates(current, { referenceDate: Date.now() }).items.find(item => item.id === row.ideaId)
    if (await request(transaction.objectStore('workspace').count()) !== 1
      || row.profileId !== partner.id || !current.aiToken || current.aiToken !== started.aiToken
      || current.deletedPlans?.[row.ideaId] !== started.deletedPlans?.[row.ideaId]
      || previous(current) !== previous(started) || partner.nickname !== started.partner.nickname
      || answerVersions(current) !== answerVersions(started)
      || !item || !planRequest(item, current, row.language) || signal.aborted) return { status: 'stale' as const }
    await request(transaction.objectStore('plans').put(row))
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
