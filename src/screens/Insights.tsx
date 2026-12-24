import { useState } from 'react'
import AnswerEditor from '../components/AnswerEditor'
import AnswerSummary from '../components/AnswerSummary'
import { findQuestion, questions } from '../catalog'
import { recommend } from '../recommend'
import type { ScreenProps } from './ScreenProps'

export default function Insights(screen: ScreenProps) {
  const { t, guest } = screen
  const [referenceDate] = useState(() => Date.now())
  const empty = !Object.keys(guest.answers).length
  return <>
    <h1>{t('insights.title')}</h1>
    <p>{t(empty ? 'insights.empty' : 'insights.intro')}</p>
    {recommend({ answers: guest.answers }, { referenceDate }).map(item => <section className="detail" key={item.id}>
      <h2>{t(item.title)}</h2>
      {item.kind === 'action' ? <p>{t(item.body)}</p> : <blockquote>“{t(item.prompt)}”</blockquote>}
      {item.warnings.map(warning => <p className="warning" key={warning}>{t(warning)}</p>)}
      {item.because.map(reason => {
        const question = findQuestion(reason.questionId)
        return <div className="because" key={reason.questionId}>
          <h3>{t('insights.because')}</h3>
          <p>{t(question.title)}</p>
          <AnswerSummary t={t} answer={reason}/>
          <AnswerEditor {...screen} question={question} className="edit">{t('answer.edit')}</AnswerEditor>
        </div>
      })}
    </section>)}
    {empty && <AnswerEditor {...screen} question={questions[0]} className="primary">{t('answer.open')}</AnswerEditor>}
  </>
}
