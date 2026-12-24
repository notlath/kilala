import { Button } from '@ui-sdk/react/button'
import type { AnswerContent } from '../catalog/validate'
import type { Locale, Translate } from '../i18n'
import type { Answer } from '../store'
import AnswerSummary from './AnswerSummary'

type ConflictProps = {
  t: Translate
  locale: Locale
  current: Answer | null
  // Null while the draft is incomplete.
  draft: AnswerContent & Pick<Answer, 'questionId'> | null
  clearing: boolean
  keep: () => void
  replace: () => void
}

export default function Conflict({ t, locale, current, draft, clearing, keep, replace }: ConflictProps) {
  return <section aria-label={t('recovery.compare')} className="comparison">
    <strong>{t('recovery.stored')}</strong>
    {current ? <AnswerSummary t={t} locale={locale} answer={current}/> : t('answer.unanswered')}
    {current?.note && <span>{current.note}</span>}
    <Button className="edit" onClick={keep}>{t('recovery.keep')}</Button>
    {!clearing && <>
      <strong>{t('recovery.draft')}</strong>
      {draft && <AnswerSummary t={t} locale={locale} answer={draft}/>}
      {draft?.note && <span>{draft.note}</span>}
    </>}
    <Button className="primary" onClick={replace}>{t(clearing ? 'recovery.clear' : 'recovery.replace')}</Button>
  </section>
}
