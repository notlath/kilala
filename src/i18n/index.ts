import { answer } from './answer'
import { basics } from './basics'
import { communication } from './communication'
import { dates } from './dates'
import { discover } from './discover'
import { entertainment } from './entertainment'
import { flow } from './flow'
import { food } from './food'
import { gifts } from './gifts'
import { habits } from './habits'
import { insights } from './insights'
import { lifestyle } from './lifestyle'
import { needs } from './needs'
import { privacy } from './privacy'
import { recovery } from './recovery'
import { settings } from './settings'
import { shell } from './shell'
import { starters } from './starters'
import { support } from './support'
import { today } from './today'
import { welcome } from './welcome'

const en = {
  ...answer.en,
  ...basics.en,
  ...communication.en,
  ...dates.en,
  ...discover.en,
  ...entertainment.en,
  ...flow.en,
  ...food.en,
  ...gifts.en,
  ...habits.en,
  ...insights.en,
  ...lifestyle.en,
  ...needs.en,
  ...privacy.en,
  ...recovery.en,
  ...settings.en,
  ...shell.en,
  ...starters.en,
  ...support.en,
  ...today.en,
  ...welcome.en,
}

export type MessageKey = keyof typeof en
export type Locale = 'en' | 'fil'
export type Pronouns = 'she' | 'he' | 'they'
export type Translate = (key: MessageKey, values?: Record<string, string | number>) => string

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en,
  fil: {
    ...answer.fil,
    ...basics.fil,
    ...communication.fil,
    ...dates.fil,
    ...discover.fil,
    ...entertainment.fil,
    ...flow.fil,
    ...food.fil,
    ...gifts.fil,
    ...habits.fil,
    ...insights.fil,
    ...lifestyle.fil,
    ...needs.fil,
    ...privacy.fil,
    ...recovery.fil,
    ...settings.fil,
    ...shell.fil,
    ...starters.fil,
    ...support.fil,
    ...today.fil,
    ...welcome.fil,
  },
}

// Messages may use {nickname}, {them} and any named value the caller passes.
// All are filled in one pass, so placeholders inside inserted user text stay as typed.
export function createTranslator(
  locale: Locale,
  partner?: { nickname: string; pronouns: Pronouns | null },
): Translate {
  const text = messages[locale]
  const partnerValues: Record<string, string> = partner
    ? { nickname: partner.nickname, them: text[`pronouns.${partner.pronouns ?? 'they'}.object`] }
    : {}
  return (key, values) => {
    const known: Record<string, string | number> = { ...partnerValues, ...values }
    return text[key].replace(/\{(\w+)\}/g, (placeholder, name: string) => String(known[name] ?? placeholder))
  }
}
