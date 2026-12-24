import { findQuestion } from '../catalog'
import { caringActions } from '../catalog/needs'
import { evaluatePolicy, readAnswer } from './policy'
import type { CategoryRules, Recommendation } from './types'

const qualityTimeQuestion = findQuestion('habit.qualityTime')

const caringTips = {
  words: { title: 'activity.caring.words.title', body: 'activity.caring.words.body' },
  attention: { title: 'activity.caring.attention.title', body: 'activity.caring.attention.body' },
  help: { title: 'activity.caring.help.title', body: 'activity.caring.help.body' },
  touch: { title: 'activity.caring.touch.title', body: 'activity.caring.touch.body' },
  gifts: { title: 'activity.caring.gifts.title', body: 'activity.caring.gifts.body' },
  goals: { title: 'activity.caring.goals.title', body: 'activity.caring.goals.body' },
  hardTimes: { title: 'activity.caring.hardTimes.title', body: 'activity.caring.hardTimes.body' },
  activities: { title: 'activity.caring.activities.title', body: 'activity.caring.activities.body' },
} as const

const qualityTimeTips = {
  conversation: { title: 'activity.qualityTime.conversation.title', body: 'activity.qualityTime.conversation.body' },
  activity: { title: 'activity.qualityTime.activity.title', body: 'activity.qualityTime.activity.body' },
  quiet: { title: 'activity.qualityTime.quiet.title', body: 'activity.qualityTime.quiet.body' },
  goingOut: { title: 'activity.qualityTime.goingOut.title', body: 'activity.qualityTime.goingOut.body' },
  withOthers: { title: 'activity.qualityTime.withOthers.title', body: 'activity.qualityTime.withOthers.body' },
} as const

const afterConflictTips = {
  closeness: { title: 'activity.afterConflict.closeness.title', body: 'activity.afterConflict.closeness.body' },
  spaceFirst: { title: 'activity.afterConflict.spaceFirst.title', body: 'activity.afterConflict.spaceFirst.body' },
  solution: { title: 'activity.afterConflict.solution.title', body: 'activity.afterConflict.solution.body' },
} as const

const reciprocateTips = {
  words: { title: 'activity.reciprocate.words.title', body: 'activity.reciprocate.words.body' },
  attention: { title: 'activity.reciprocate.attention.title', body: 'activity.reciprocate.attention.body' },
  help: { title: 'activity.reciprocate.help.title', body: 'activity.reciprocate.help.body' },
  touch: { title: 'activity.reciprocate.touch.title', body: 'activity.reciprocate.touch.body' },
  gifts: { title: 'activity.reciprocate.gifts.title', body: 'activity.reciprocate.gifts.body' },
  goals: { title: 'activity.reciprocate.goals.title', body: 'activity.reciprocate.goals.body' },
  hardTimes: { title: 'activity.reciprocate.hardTimes.title', body: 'activity.reciprocate.hardTimes.body' },
  activities: { title: 'activity.reciprocate.activities.title', body: 'activity.reciprocate.activities.body' },
} as const

type ActionableAfterConflict = keyof typeof afterConflictTips

export const activities: CategoryRules = (profile, context) => {
  const referenceDate = context.referenceDate
  const results: Recommendation[] = []

  const thanks = readAnswer(profile, 'need.thanksFor')
  if (thanks?.value.type === 'list' && thanks.value.entries.length) {
    const decision = evaluatePolicy([thanks], referenceDate)
    for (const [index, entry] of thanks.value.entries.entries()) {
      results.push({
        id: `act.thanks.${index}`,
        category: 'activities',
        kind: 'action',
        title: 'activity.thanks.title',
        body: 'activity.thanks.body',
        values: { item: entry },
        because: decision.because,
        warnings: decision.warnings,
      })
    }
  }

  // A broad caring profile requires at least two selected options so no single behavior is treated as primary.
  const caring = readAnswer(profile, 'need.caring')
  if (caring?.value.type === 'multi' && caring.value.options.length >= 2) {
    const chosen = caring.value.options
    const decision = evaluatePolicy([caring], referenceDate)
    if (decision.kind === 'ask') {
      results.push({
        id: 'act.caring.ask',
        category: 'activities',
        kind: 'ask',
        title: 'activity.caring.askTitle',
        prompt: decision.ask,
        because: decision.because,
        warnings: decision.warnings,
      })
    }
    if (decision.kind === 'action') {
      for (const option of caringActions.filter(candidate => chosen.includes(candidate.id))) {
        results.push({
          id: `act.caring.${option.id}`,
          category: 'activities',
          kind: 'action',
          ...caringTips[option.id],
          because: decision.because,
          warnings: decision.warnings,
        })
      }
    }
  }

  const qualityTime = readAnswer(profile, 'habit.qualityTime')
  if (qualityTime?.value.type === 'multi' && qualityTime.value.options.length) {
    const chosen = qualityTime.value.options
    const decision = evaluatePolicy([qualityTime], referenceDate)
    if (decision.kind === 'ask') {
      results.push({
        id: 'act.qualityTime.ask',
        category: 'activities',
        kind: 'ask',
        title: 'activity.qualityTime.askTitle',
        prompt: decision.ask,
        because: decision.because,
        warnings: decision.warnings,
      })
    }
    if (decision.kind === 'action') {
      for (const option of qualityTimeQuestion.options) {
        if (!chosen.includes(option.id) || !(option.id in qualityTimeTips)) continue
        const selected = option.id as keyof typeof qualityTimeTips
        results.push({
          id: `act.qualityTime.${selected}`,
          category: 'activities',
          kind: 'action',
          ...qualityTimeTips[selected],
          because: decision.because,
          warnings: decision.warnings,
        })
      }
    }
  }

  const afterConflict = readAnswer(profile, 'habit.afterConflict')
  const afterConflictOption = afterConflict?.value.type === 'single' ? afterConflict.value.option : null
  if (afterConflict && afterConflictOption && afterConflictOption in afterConflictTips) {
    const selected = afterConflictOption as ActionableAfterConflict
    const decision = evaluatePolicy([afterConflict], referenceDate)
    results.push(decision.kind === 'ask'
      ? {
          id: 'act.afterConflict.ask',
          category: 'activities',
          kind: 'ask',
          title: 'activity.afterConflict.askTitle',
          prompt: decision.ask,
          because: decision.because,
          warnings: decision.warnings,
        }
      : {
          id: `act.afterConflict.${selected}`,
          category: 'activities',
          kind: 'action',
          ...afterConflictTips[selected],
          because: decision.because,
          warnings: decision.warnings,
        })
  }

  const showsAffection = readAnswer(profile, 'habit.showsAffection')
  if (showsAffection?.value.type === 'multi' && showsAffection.value.options.length) {
    const chosen = showsAffection.value.options
    const decision = evaluatePolicy([showsAffection], referenceDate)
    for (const option of caringActions.filter(candidate => chosen.includes(candidate.id))) {
      results.push({
        id: `act.reciprocate.${option.id}`,
        category: 'activities',
        kind: 'action',
        ...reciprocateTips[option.id],
        because: decision.because,
        warnings: decision.warnings,
      })
    }
  }

  return results
}
