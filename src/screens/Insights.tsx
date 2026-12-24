import { useState } from 'react'
import AnswerEditor from '../components/AnswerEditor'
import AnswerPrompt from '../components/AnswerPrompt'
import AnswerSummary from '../components/AnswerSummary'
import { findQuestion, questions } from '../catalog'
import { createTranslator } from '../i18n'
import { insightsMessages, recommend } from '../recommend'
import type { ScreenProps } from './ScreenProps'

export default function Insights(screen: ScreenProps) {
  const { locale, guest } = screen
  const t = createTranslator(locale, guest.partner, insightsMessages)
  const [referenceDate] = useState(() => Date.now())
  const suggestions = recommend({ answers: guest.answers, flags: guest.flags }, { referenceDate })
  const unmatched = suggestions.every(item => !item.because.length)
  return <>
    <h1>{t('insights.title')}</h1>
    <p>{t(unmatched ? 'insights.empty' : 'insights.intro')}</p>
    {suggestions.map(item => <section className="detail" key={item.id}>
      <h2>{t(item.title)}</h2>
      {item.kind === 'action' ? <p>{t(item.body)}</p> : <blockquote>“{t(item.prompt)}”</blockquote>}
      {item.warnings.map(warning => <p className="warning" key={warning}>{t(warning)}</p>)}
      {item.because.map(reason => {
        const question = findQuestion(reason.questionId)
        return <div className="because" key={reason.questionId}>
          <h3>{t('insights.because')}</h3>
          <p>{t(question.title)}</p>
          <AnswerSummary t={screen.t} locale={locale} answer={reason}/>
          <AnswerEditor {...screen} question={question} className="edit">{t('answer.edit')}</AnswerEditor>
          <AnswerPrompt t={screen.t} question={question} source={reason.source} asked={item.kind === 'ask'}/>
        </div>
      })}
    </section>)}
    {unmatched && !guest.answers[questions[0].id] && <AnswerEditor {...screen} question={questions[0]} className="primary">{t('answer.open')}</AnswerEditor>}
  </>
}
