import { useContext, useState } from 'react'
import { Session } from '../session'
import { dateIdeas } from '../recommend/catalog'
import { createLazyScreen } from './LazyScreen'
import { findQuestion } from '../catalog'
import type { Translate, MessageKey } from '../i18n'
import type { InsightsMessageKey, Recommendation } from '../recommend'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerPrompt from './AnswerPrompt'
import AnswerSummary from './AnswerSummary'

type SuggestionCardProps = {
  t: Translate<MessageKey | InsightsMessageKey>
  screen: ScreenProps
  item: Recommendation
}

const PlanAction = createLazyScreen<SuggestionCardProps>(() => import('./PlanAction'))

export default function SuggestionCard({ t, screen, item }: SuggestionCardProps) {
  const { aiPlans } = useContext(Session)
  const eligible = (aiPlans || screen.guest.plans?.some(row => row.ideaId === item.id))
    && item.kind === 'action' && dateIdeas.some(idea => idea.id === item.id && !idea.foodRelated)
  // Stays once shown, so turning AI plans off can still say that a request was cancelled.
  const [offered, setOffered] = useState(eligible)
  if (eligible && !offered) setOffered(true)
  const unanswered = !item.because.length && item.kind === 'ask' && item.questionId ? findQuestion(item.questionId) : null
  return <article className="detail">
    <h3>{t(item.title, item.values)}</h3>
    {item.kind === 'action' ? <p>{t(item.body, item.values)}</p> : <blockquote>“{t(item.prompt)}”</blockquote>}
    {item.warnings.map(warning => <p className="warning" key={warning}>{t(warning)}</p>)}
    {item.because.map(reason => {
      const question = findQuestion(reason.questionId)
      return <div className="because" key={reason.questionId}>
        <h4>{t('insights.because')}</h4>
        {item.title !== question.title && <p>{t(question.title)}</p>}
        <AnswerSummary t={screen.t} locale={screen.locale} answer={reason}/>
        <AnswerEditor {...screen} question={question} className="edit">{t('answer.edit')}</AnswerEditor>
        {reason.stale && <p className="warning">{t('recommendation.stale')}</p>}
        <AnswerPrompt t={screen.t} question={question} source={reason.source} asked={item.kind === 'ask'}/>
      </div>
    })}
    {unanswered && <>
      <p>{t('answer.unanswered')}</p>
      <AnswerEditor {...screen} question={unanswered} className="edit" ariaLabel={`${t('answer.open')}: ${t(unanswered.title)}`}>
        {t('answer.open')}
      </AnswerEditor>
    </>}
    {offered && <PlanAction t={t} screen={screen} item={item}/>}
  </article>
}
