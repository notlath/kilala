import { evaluatePolicy, readAnswer } from './policy'
import type { CategoryRules, Recommendation } from './types'

const channelTips = {
  inPerson: { title: 'commRule.channel.inPerson.title', body: 'commRule.channel.inPerson.body' },
  call: { title: 'commRule.channel.call.title', body: 'commRule.channel.call.body' },
  text: { title: 'commRule.channel.text.title', body: 'commRule.channel.text.body' },
} as const

type ActionableChannel = keyof typeof channelTips

export const communication: CategoryRules = (profile, context) => {
  const { referenceDate } = context
  const results: Recommendation[] = []

  const talkTiming = readAnswer(profile, 'habit.talkTiming')
  const disagreement = readAnswer(profile, 'habit.disagreement')
  const timingNeedsSpace = talkTiming?.value.type === 'single'
    && (talkTiming.value.option === 'later' || talkTiming.value.option === 'planned')
  const disagreementNeedsSpace = disagreement?.value.type === 'single' && disagreement.value.option === 'needsTime'
  const timingEvidence = [
    ...(timingNeedsSpace ? [talkTiming] : []),
    ...(disagreementNeedsSpace ? [disagreement] : []),
  ]
  if (timingEvidence.length) {
    const decision = evaluatePolicy(timingEvidence, referenceDate, 'confirmFirst')
    results.push(decision.kind === 'ask'
      ? {
          id: 'comm.timing.ask',
          category: 'communication',
          kind: 'ask',
          title: 'commRule.timing.askTitle',
          prompt: decision.ask,
          because: decision.because,
          warnings: decision.warnings,
        }
      : {
          id: 'comm.timing',
          category: 'communication',
          kind: 'action',
          title: 'commRule.timing.title',
          body: 'commRule.timing.body',
          because: decision.because,
          warnings: decision.warnings,
        })
  }

  const myPart = readAnswer(profile, 'habit.myPart')
  const userPushes = myPart?.value.type === 'single' && myPart.value.option === 'discussNow'
  const userWithdraws = myPart?.value.type === 'single'
    && (myPart.value.option === 'quiet' || myPart.value.option === 'needsTime')

  if (userPushes) {
    const decision = evaluatePolicy([myPart], referenceDate)
    results.push({
      id: 'comm.gentleStart',
      category: 'communication',
      kind: 'action',
      title: 'commRule.gentleStart.title',
      body: 'commRule.gentleStart.body',
      because: decision.because,
      warnings: decision.warnings,
    })
  }

  const partnerPushes = disagreement?.value.type === 'single' && disagreement.value.option === 'discussNow'
  const partnerWithdraws = disagreement?.value.type === 'single'
    && (disagreement.value.option === 'quiet' || disagreement.value.option === 'needsTime')
  if (myPart && disagreement && ((userPushes && partnerWithdraws) || (userWithdraws && partnerPushes))) {
    const decision = evaluatePolicy([myPart, disagreement], referenceDate)
    results.push({
      id: 'comm.pattern',
      category: 'communication',
      kind: 'action',
      title: 'commRule.pattern.title',
      body: 'commRule.pattern.body',
      because: decision.because,
      warnings: decision.warnings,
    })
  }

  const channel = readAnswer(profile, 'comm.preferredChannel')
  const channelOption = channel?.value.type === 'single' ? channel.value.option : null
  if (channel && channelOption && channelOption in channelTips) {
    const selected = channelOption as ActionableChannel
    const decision = evaluatePolicy([channel], referenceDate)
    results.push(decision.kind === 'ask'
      ? {
          id: 'comm.channel.ask',
          category: 'communication',
          kind: 'ask',
          title: 'commRule.channel.askTitle',
          prompt: decision.ask,
          because: decision.because,
          warnings: decision.warnings,
        }
      : {
          id: `comm.channel.${selected}`,
          category: 'communication',
          kind: 'action',
          ...channelTips[selected],
          because: decision.because,
          warnings: decision.warnings,
        })
  }

  const directness = readAnswer(profile, 'comm.directness')
  if (directness?.value.type === 'single' && (directness.value.option === 'hints' || directness.value.option === 'waits')) {
    const decision = evaluatePolicy([directness], referenceDate)
    results.push({
      id: 'comm.hints',
      category: 'communication',
      kind: 'action',
      title: 'commRule.hints.title',
      body: 'commRule.hints.body',
      because: decision.because,
      warnings: decision.warnings,
    })
  }

  const goodNews = readAnswer(profile, 'comm.goodNews')
  if (goodNews?.value.type === 'list' && goodNews.value.entries.length) {
    const decision = evaluatePolicy([goodNews], referenceDate)
    for (const [index, entry] of goodNews.value.entries.entries()) {
      results.push({
        id: `comm.goodNews.${index}`,
        category: 'communication',
        kind: 'action',
        title: 'commRule.goodNews.title',
        body: 'commRule.goodNews.body',
        values: { item: entry },
        because: decision.because,
        warnings: decision.warnings,
      })
    }
  }

  return results
}
