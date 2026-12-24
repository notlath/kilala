import { Button } from '@ui-sdk/react/button'
import type { AnswerContent } from '../catalog/validate'
import type { Translate } from '../i18n'
import type { Answer } from '../store'
import AnswerSummary from './AnswerSummary'

type ConflictProps = {
  t: Translate
  current: Answer | null
  draft: AnswerContent & Pick<Answer, 'questionId'>
  keep: () => void
  replace: () => void
}

export default function Conflict({ t, current, draft, keep, replace }: ConflictProps) {
  return <section aria-label={t('recovery.compare')} className="comparison">
    <strong>{t('recovery.stored')}</strong>
    {current ? <AnswerSummary t={t} answer={current}/> : t('answer.unanswered')}
    {current?.note && <span>{current.note}</span>}
    <Button className="edit" onClick={keep}>{t('recovery.keep')}</Button>
    <strong>{t('recovery.draft')}</strong>
    <AnswerSummary t={t} answer={draft}/>
    {draft.note && <span>{draft.note}</span>}
    <Button className="primary" onClick={replace}>{t('recovery.replace')}</Button>
  </section>
}
