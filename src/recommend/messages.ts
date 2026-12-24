import type { Locale } from '../i18n'
import { communicationRules } from '../i18n/communicationRules'
import { dateIdeaMessages } from '../i18n/dateIdeas'
import { giftIdeaMessages } from '../i18n/giftIdeas'
import { insights } from '../i18n/insights'
import { starters } from '../i18n/starters'
import { support } from '../i18n/support'

const en = {
  ...communicationRules.en,
  ...insights.en,
  ...starters.en,
  ...support.en,
  ...dateIdeaMessages.en,
  ...giftIdeaMessages.en,
}

export type InsightsMessageKey = keyof typeof en

export const insightsMessages: Record<Locale, Record<InsightsMessageKey, string>> = {
  en,
  fil: {
    ...communicationRules.fil,
    ...insights.fil,
    ...starters.fil,
    ...support.fil,
    ...dateIdeaMessages.fil,
    ...giftIdeaMessages.fil,
  },
}
