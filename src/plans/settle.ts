import type { QuestionId } from '../catalog'
import { planDates } from '../recommend/ideas'
import type { Guest, RemovedPlans, SavedPlan } from '../store/records'
import { planExclusions } from './device'
import { planRequest } from './request'

// What a changed answer does to the saved plans. Budget and time filters are left out on purpose: they only hide a plan.
export function settlePlans(before: Guest, after: Guest): Guest {
  const limitsChanged = limitsOf(before) !== limitsOf(after)
  const { items } = planDates(after, { referenceDate: Date.now() })
  const fits = (row: SavedPlan) => items.some(item => item.id === row.ideaId && planRequest(item, after, row.language))
  const plans = after.plans ?? []
  const kept = limitsChanged ? [] : plans.filter(fits)
  const removed: RemovedPlans = Object.fromEntries(plans.filter(row => !kept.includes(row))
    .map(row => [row.ideaId, limitsChanged ? 'limits' : 'unsuitable']))
  return {
    ...after,
    plans: kept.map(row => ({ ...row, revisions: Object.fromEntries(Object.entries(row.revisions).map(([id, revision]) =>
      [id, sameForPlan(id as QuestionId, revision) ? after.answers[id as QuestionId]!.revision : revision])) })),
    removedPlans: { ...after.removedPlans, ...removed },
  }

  // A note is never sent, so editing only the note does not make a plan out of date.
  function sameForPlan(id: QuestionId, revision: number) {
    const [old, next] = [before.answers[id], after.answers[id]]
    return old?.revision === revision && next?.source === old.source && JSON.stringify(next.value) === JSON.stringify(old.value)
  }
}

// The checks ignore order and capitals, so a change in those is not a change of limits.
function limitsOf({ answers }: Guest) {
  return JSON.stringify(Object.values(planExclusions(answers)).map(entries => entries.map(entry => entry.toLowerCase()).sort()))
}

// A new plan for an idea makes the explanation of its deleted one misleading.
export function withoutReason(removed: RemovedPlans | undefined, ideaId: string): RemovedPlans {
  return Object.fromEntries(Object.entries(removed ?? {}).filter(([id]) => id !== ideaId))
}

export function isOutdated(row: SavedPlan, answers: Guest['answers']) {
  return Object.entries(row.revisions).some(([id, revision]) => answers[id as QuestionId]?.revision !== revision)
}
