import { Button } from '@ui-sdk/react/button'
import { findQuestion, sections, type Question } from '../catalog'
import { compare } from '../catalog/compare'
import { selfQuestionIds } from '../catalog/self'
import { createTranslator } from '../i18n'
import { us } from '../i18n/us'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerPrompt from './AnswerPrompt'
import AnswerSummary from './AnswerSummary'
import Icon from './Icon'

type UsProps = {
  partner: ScreenProps
  self: ScreenProps
  selfTitle: (question: Question) => string
  onAnswerSelf: () => void
}

export default function Us({ partner, self, selfTitle, onAnswerSelf }: UsProps) {
  const { locale, guest } = partner
  const t = createTranslator(locale, guest.partner, us)
  const pairs = selfQuestionIds.map(id => ({ id, outcome: compare(id, guest.answers[id], guest.self[id]) }))
  const shown = pairs.filter(({ outcome }) => outcome.status !== 'empty')
  // Pairs with both answers come before open questions.
  const ordered = [
    ...shown.filter(({ outcome }) => outcome.status !== 'missing'),
    ...shown.filter(({ outcome }) => outcome.status === 'missing'),
  ]
  return <>
    <p>{t('us.intro')}</p>
    {sections.map(section => {
      const inSection = ordered.filter(({ id }) => findQuestion(id).section === section.id)
      return inSection.length > 0 && <section className="detail" key={section.id}>
        <h2>{t(section.title)}</h2>
        {inSection.map(({ id, outcome }) => {
          const question: Question = findQuestion(id)
          const missing = outcome.status === 'missing' ? outcome.side : null
          const own = missing === 'self' ? undefined : guest.self[id]
          const theirs = missing === 'partner' ? undefined : guest.answers[id]
          return <article className="pair" key={id} aria-labelledby={`us-${id}`}>
            <h3 id={`us-${id}`}>{t(`us.topic.${id}`)}</h3>
            {outcome.status !== 'missing' && outcome.status !== 'empty' && <p>
              {t(`us.${outcome.status}`)}
              {outcome.status === 'overlap' && <> <AnswerSummary t={partner.t} locale={locale}
                answer={{ questionId: id, value: outcome.shared, source: null }}/></>}
            </p>}
            <div className="sides">
              <AnswerEditor {...self} question={question} title={selfTitle(question)} className="entry" returnFocus>
                <span className="summary">
                  <b>{t(own ? 'us.self' : 'us.open.self')}</b>
                  {own ? <AnswerSummary t={partner.t} locale={locale} answer={own}/> : <span>{selfTitle(question)}</span>}
                </span>
                <Icon name="right"/>
              </AnswerEditor>
              {/* Saving here stays in Us instead of opening Insights. The heading above each answer names its source. */}
              <AnswerEditor {...partner} onShowInsights={() => {}} question={question} className="entry" returnFocus>
                <span className="summary">
                  <b>{t(theirs ? `us.source.${theirs.source ?? 'guess'}` : 'us.open.partner')}</b>
                  {theirs
                    ? <AnswerSummary t={partner.t} locale={locale} answer={{ ...theirs, source: null }}/>
                    : <span>“{t(question.ask)}”</span>}
                </span>
                <Icon name="right"/>
              </AnswerEditor>
            </div>
            <AnswerPrompt t={partner.t} question={question} source={theirs?.source ?? null}/>
          </article>
        })}
      </section>
    })}
    {shown.length < pairs.length && <section className="detail">
      <p>{t('us.invite')}</p>
      <Button className="primary" onClick={onAnswerSelf}>{t('us.start')}</Button>
    </section>}
  </>
}
