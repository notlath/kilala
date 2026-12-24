import { findQuestion, questions, type Question } from '../catalog'
import { needsAsking } from '../catalog/validate'
import { createTranslator } from '../i18n'
import { insightsMessages } from '../recommend'
import { starters } from '../recommend/discovery'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerPrompt from './AnswerPrompt'
import AnswerSummary from './AnswerSummary'
import AskControl from './AskControl'
import Icon from './Icon'

export default function AskItems(screen: ScreenProps) {
  const { locale, guest } = screen
  const t = createTranslator(locale, guest.partner, insightsMessages)
  const flagged = questions.filter(({ id }) => guest.flags.includes(id))
  const guesses = questions
    .filter(({ id }) => guest.answers[id]?.source === 'guess' && !guest.flags.includes(id))
    .sort((a, b) => (a.factor ?? 99) - (b.factor ?? 99))
  const own = findQuestion('learn.questions')
  const written = guest.answers[own.id]?.value
  const item = (question: Question) => {
    const answer = guest.answers[question.id]
    const asking = answer && needsAsking(question, answer.source)
    return <>
      <AnswerEditor {...screen} question={question} className="entry" stay>
        <span className="summary">
          <b>{t(question.title)}</b>
          {!asking && <span>“{t(question.ask)}”</span>}
          {answer && <AnswerSummary t={screen.t} locale={locale} answer={answer}/>}
        </span>
        <Icon name="right"/>
      </AnswerEditor>
      {asking && <AnswerPrompt t={screen.t} question={question} source={answer.source}/>}
      {answer && !asking && <p>{t('ask.answered')}</p>}
    </>
  }
  return <>
    {!flagged.length && <p>{t('ask.empty')}</p>}
    {flagged.map(question => <div key={question.id}>
      {item(question)}
      <AskControl {...screen} question={question} remove/>
    </div>)}
    {guesses.length > 0 && <h3>{t('ask.guesses')}</h3>}
    {guesses.map(question => <div key={question.id}>{item(question)}</div>)}
    <h3>{t('ask.own')}</h3>
    {written?.type === 'list' && <ul>{written.entries.map(entry => <li key={entry}>{entry}</li>)}</ul>}
    <AnswerEditor {...screen} question={own} className="edit" stay>{t('ask.write')}</AnswerEditor>
    <h3>{t('ask.starters')}</h3>
    <ul>{starters.map(starter => <li key={starter.id}>{t(starter.prompt)}</li>)}</ul>
  </>
}
