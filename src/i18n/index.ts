import { answer } from './answer'
import { discover } from './discover'
import { insights } from './insights'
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
  ...discover.en,
  ...insights.en,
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
export type Translate = (key: MessageKey) => string

export const messages: Record<Locale, Record<MessageKey, string>> = {
  en,
  fil: {
    ...answer.fil,
    ...discover.fil,
    ...insights.fil,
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

// Messages may use {nickname} and {them}. The nickname is inserted as typed and never translated.
export function createTranslator(
  locale: Locale,
  partner?: { nickname: string; pronouns: Pronouns | null },
): Translate {
  const text = messages[locale]
  const values: Record<string, string> = partner
    ? { nickname: partner.nickname, them: text[`pronouns.${partner.pronouns ?? 'they'}.object`] }
    : {}
  return key => text[key].replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder)
}
