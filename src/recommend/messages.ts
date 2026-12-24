import type { Locale } from '../i18n'
import { activitiesMessages } from '../i18n/activities'
import { communicationRules } from '../i18n/communicationRules'
import { dateIdeaMessages } from '../i18n/dateIdeas'
import { discoveryMessages } from '../i18n/discovery'
import { giftIdeaMessages } from '../i18n/giftIdeas'
import { insights } from '../i18n/insights'
import { plan } from '../i18n/plan'
import { starters } from '../i18n/starters'
import { support } from '../i18n/support'

const en = {
  ...activitiesMessages.en,
  ...communicationRules.en,
  ...discoveryMessages.en,
  ...insights.en,
  ...plan.en,
  ...starters.en,
  ...support.en,
  ...dateIdeaMessages.en,
  ...giftIdeaMessages.en,
}

export type InsightsMessageKey = keyof typeof en

export const insightsMessages: Record<Locale, Record<InsightsMessageKey, string>> = {
  en,
  fil: {
    ...activitiesMessages.fil,
    ...communicationRules.fil,
    ...discoveryMessages.fil,
    ...insights.fil,
    ...plan.fil,
    ...starters.fil,
    ...support.fil,
    ...dateIdeaMessages.fil,
    ...giftIdeaMessages.fil,
  },
}
