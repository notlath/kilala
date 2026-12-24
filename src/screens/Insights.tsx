import { Fragment, useState } from 'react'
import AnswerEditor from '../components/AnswerEditor'
import AnswerPrompt from '../components/AnswerPrompt'
import AnswerSummary from '../components/AnswerSummary'
import PlanIdeas from '../components/PlanIdeas'
import { findQuestion, questions } from '../catalog'
import { createTranslator } from '../i18n'
import { giftOccasion, insightsMessages, recommend, supportDefault, supportReferral, type Recommendation } from '../recommend'
import type { ScreenProps } from './ScreenProps'

const matchedCategories = ['communication', 'support', 'activities', 'discovery'] as const

export default function Insights(screen: ScreenProps) {
  const { locale, guest } = screen
  const t = createTranslator(locale, guest.partner, insightsMessages)
  const [referenceDate] = useState(() => Date.now())
  const profile = { answers: guest.answers, flags: guest.flags }
  const suggestions = recommend(profile, { referenceDate, ...guest.filters })
  const empty = suggestions.every(item => !item.because.length && (item.kind !== 'ask' || !item.questionId))
  const genericSupport = supportDefault(profile)

  const renderCard = (item: Recommendation) => {
    const unanswered = !item.because.length && item.kind === 'ask' && item.questionId ? findQuestion(item.questionId) : null
    return <article className="detail" key={item.id}>
      <h3>{t(item.title, item.values)}</h3>
      {item.kind === 'action' ? <p>{t(item.body, item.values)}</p> : <blockquote>“{t(item.prompt)}”</blockquote>}
      {item.warnings.map(warning => <p className="warning" key={warning}>{t(warning)}</p>)}
      {item.because.map(reason => {
        const question = findQuestion(reason.questionId)
        return <div className="because" key={reason.questionId}>
          <h4>{t('insights.because')}</h4>
          {item.title !== question.title && <p>{t(question.title)}</p>}
          <AnswerSummary t={screen.t} locale={locale} answer={reason}/>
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
    </article>
  }

  const supportNotices = <div className="support-notes">
    {genericSupport && <div className="support-guide">
      <h3>{t(genericSupport.title)}</h3>
      <p>{t(genericSupport.body)}</p>
    </div>}
    <footer className="support-footer">
      <h3>{t(supportReferral.title)}</h3>
      <p>{t(supportReferral.body)}</p>
    </footer>
  </div>

  const occasion = giftOccasion(profile, referenceDate)
  const plan = <PlanIdeas {...screen} referenceDate={referenceDate} suggestions={suggestions} occasion={occasion} renderCard={renderCard}/>

  return <>
    <h1>{t('insights.title')}</h1>
    <p>{t(empty ? 'insights.empty' : 'insights.intro')}</p>
    {occasion && plan}
    {empty ? <>
      <section className="category">
        <h2>{t('insights.category.starters')}</h2>
        {suggestions.map(renderCard)}
        {!guest.answers[questions[0].id] && <AnswerEditor {...screen} question={questions[0]} className="primary">{t('answer.open')}</AnswerEditor>}
      </section>
      <section className="category">
        <h2>{t('insights.category.support')}</h2>
        {supportNotices}
      </section>
    </> : <>
      {matchedCategories.map(category => {
        const items = suggestions.filter(item => item.category === category)
        return <Fragment key={category}>
          {category === 'discovery' && !occasion && plan}
          {(items.length > 0 || category === 'support') && <section className="category">
            <h2>{t(`insights.category.${category}`)}</h2>
            {items.map(renderCard)}
            {category === 'support' && supportNotices}
          </section>}
        </Fragment>
      })}
    </>}
    {empty && !occasion && plan}
  </>
}
