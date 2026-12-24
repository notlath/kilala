import { useContext } from 'react'
import { Session } from '../session'
import Recovery from './Recovery'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'
import type { Locale, Translate } from '../i18n'

export type LanguageProps = { t: Translate; locale: Locale; onLocaleChange: (locale: Locale) => void }

const languages: { id: Locale; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'fil', name: 'Taglish' },
]

export default function LanguageControl({ t, locale, onLocaleChange }: LanguageProps) {
  const session = useContext(Session)
  return <Field className="language">
    <FieldLabel>{t('language.label')}</FieldLabel>
    <SegmentedControl value={locale} onValueChange={value => value && onLocaleChange(value)}>
      {languages.map(language =>
        <SegmentedControlItem key={language.id} value={language.id}>{language.name}</SegmentedControlItem>)}
    </SegmentedControl>
    {session.localeFailed && <>
      <p role="alert" className="failure">{t('shell.localeFailed')}</p>
      <Recovery t={t} retry={() => onLocaleChange(locale)}/>
    </>}
  </Field>
}
