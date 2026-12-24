import { answer } from './answer'
import { ask } from './ask'
import { basics } from './basics'
import { communication } from './communication'
import { dates } from './dates'
import { discover } from './discover'
import { entertainment } from './entertainment'
import { flow } from './flow'
import { food } from './food'
import { gifts } from './gifts'
import { habits } from './habits'
import { lifestyle } from './lifestyle'
import { needs } from './needs'
import { privacy } from './privacy'
import { recovery } from './recovery'
import { settings } from './settings'
import { shell } from './shell'
import { today } from './today'
import { welcome } from './welcome'

const en = {
  ...answer.en,
  ...ask.en,
  ...basics.en,
  ...communication.en,
  ...dates.en,
  ...discover.en,
  ...entertainment.en,
  ...flow.en,
  ...food.en,
  ...gifts.en,
  ...habits.en,
  ...lifestyle.en,
  ...needs.en,
  ...privacy.en,
  ...recovery.en,
  ...settings.en,
  ...shell.en,
  ...today.en,
  ...welcome.en,
}

export type MessageKey = keyof typeof en
export type Locale = 'en' | 'fil'
export type Pronouns = 'she' | 'he' | 'they'
export type Translate<Key extends string = MessageKey> = (key: Key, values?: Record<string, string | number>) => string

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en,
  fil: {
    ...answer.fil,
    ...ask.fil,
    ...basics.fil,
    ...communication.fil,
    ...dates.fil,
    ...discover.fil,
    ...entertainment.fil,
    ...flow.fil,
    ...food.fil,
    ...gifts.fil,
    ...habits.fil,
    ...lifestyle.fil,
    ...needs.fil,
    ...privacy.fil,
    ...recovery.fil,
    ...settings.fil,
    ...shell.fil,
    ...today.fil,
    ...welcome.fil,
  },
}

// Messages may use {nickname}, {them} and any named value the caller passes.
// All are filled in one pass, so placeholders inside inserted user text stay as typed.
export function createTranslator<Extra extends string = never>(
  locale: Locale,
  partner?: { nickname: string; pronouns: Pronouns | null },
  extra?: Record<Locale, Record<Extra, string>>,
): Translate<MessageKey | Extra> {
  const core = messages[locale]
  const added = extra?.[locale]
  const partnerValues: Record<string, string> = partner
    ? { nickname: partner.nickname, them: core[`pronouns.${partner.pronouns ?? 'they'}.object`] }
    : {}
  return (key, values) => {
    const known: Record<string, string | number> = { ...partnerValues, ...values }
    const template = added && key in added ? added[key as Extra] : core[key as MessageKey]
    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => String(known[name] ?? placeholder))
  }
}
