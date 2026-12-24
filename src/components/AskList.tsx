import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { findQuestion, questions, type Question } from '../catalog'
import { starters } from '../recommend/discovery'
import type { ScreenProps } from '../screens/ScreenProps'
import { isResolved } from '../store'
import AnswerEditor from './AnswerEditor'
import AnswerSummary from './AnswerSummary'
import AskControl from './AskControl'
import Icon from './Icon'

export default function AskList(screen: ScreenProps) {
  const { t, locale, guest } = screen
  const flagged = questions.filter(({ id }) => guest.flags.includes(id))
  const guesses = questions
    .filter(({ id }) => guest.answers[id]?.source === 'guess' && !guest.flags.includes(id))
    .sort((a, b) => (a.factor ?? 99) - (b.factor ?? 99))
  const own = findQuestion('learn.questions')
  const written = guest.answers[own.id]?.value
  const item = (question: Question) => {
    const answer = guest.answers[question.id]
    return <AnswerEditor {...screen} question={question} className="entry" stay>
      <span className="summary">
        <b>{t(question.title)}</b>
        <span>“{t(question.ask)}”</span>
        {answer && <AnswerSummary t={t} locale={locale} answer={answer}/>}
      </span>
      <Icon name="right"/>
    </AnswerEditor>
  }
  return <Dialog>
    <DialogTrigger className="edit">{t('ask.open', { count: flagged.length })}</DialogTrigger>
    <DialogBackdrop className="shade"/>
    <DialogContent className="sheet ask-list" initialFocus="content">
      <DialogTitle>{t('section.learn')}</DialogTitle>
      <DialogClose className="close" aria-label={t('ask.close')}><Icon name="close"/></DialogClose>
      {!flagged.length && <p>{t('ask.empty')}</p>}
      {flagged.map(question => <div key={question.id}>
        {item(question)}
        {isResolved(guest.answers[question.id]) && <p>{t('ask.answered')}</p>}
        <AskControl {...screen} question={question} remove/>
      </div>)}
      {guesses.length > 0 && <h3>{t('ask.guesses')}</h3>}
      {guesses.map(question => <div key={question.id}>{item(question)}</div>)}
      <h3>{t('ask.own')}</h3>
      {written?.type === 'list' && <ul>{written.entries.map(entry => <li key={entry}>{entry}</li>)}</ul>}
      <AnswerEditor {...screen} question={own} className="edit" stay>{t('ask.write')}</AnswerEditor>
      <h3>{t('ask.starters')}</h3>
      <ul>{starters.map(starter => <li key={starter.id}>{t(starter.prompt)}</li>)}</ul>
    </DialogContent>
  </Dialog>
}
