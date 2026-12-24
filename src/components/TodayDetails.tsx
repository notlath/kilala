import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import { findQuestion, sources } from '../catalog'
import type { Dashboard } from '../catalog/dashboard'
import { createTranslator } from '../i18n'
import { formatDay, formatDaysAway } from '../i18n/format'
import { todayDetails } from '../i18n/todayDetails'
import type { ScreenProps } from '../screens/ScreenProps'
import AnswerEditor from './AnswerEditor'
import AnswerEntry from './AnswerEntry'
import Icon from './Icon'
import './collapsible.css'
import './TodayDetails.css'

export default function TodayDetails({ overview, ...screen }: ScreenProps & { overview: Dashboard }) {
  const { locale, guest } = screen
  const t = createTranslator(locale, guest.partner, todayDetails)
  const { dates, evidence } = overview
  // A saved date shows up in this list, so saving one stays here instead of opening Insights.
  const stay = { ...screen, onShowInsights: () => {} }
  return <>
    <section className="learned upcoming">
      <h2>{t('upcoming.title')}</h2>
      {dates.map(({ questionId, label, on, days }, index) => <AnswerEditor key={index} {...stay} question={findQuestion(questionId)} className="entry">
        <span className="summary">
          <b>{label ?? t(questionId === 'date.birthday' ? 'date.celebrations.birthday' : 'date.celebrations.anniversary')}</b>
          <span>{formatDay(locale, on.getTime())} · {formatDaysAway(locale, days)}</span>
        </span>
        <Icon name="right"/>
      </AnswerEditor>)}
      {!dates.length && <>
        <p>{t('upcoming.empty')}</p>
        <AnswerEditor {...stay} question={findQuestion('date.birthday')} className="edit">{t('upcoming.add')}</AnswerEditor>
      </>}
    </section>
    {!overview.answered && <p className="learned">{t('learned.empty')}</p>}
    {overview.answered > 0 && <section className="learned">
      <h2>{t('learned.title')}</h2>
      <p>{t('flow.answered', { answered: overview.answered, total: overview.total })}</p>
      <ul className="evidence">
        {sources.map(({ id, label }) => <li key={id} className={'source ' + id}>
          {t('learned.count', { label: t(label), count: evidence[id] })}
        </li>)}
        {(['facts', 'unsure'] as const).filter(kind => evidence[kind]).map(kind => <li key={kind} className="source plain">
          {t('learned.count', { label: t(`learned.${kind}`), count: evidence[kind] })}
        </li>)}
      </ul>
      <p className="hint">{t('learned.note')}</p>
      {overview.sections.map(section => {
        const { next } = section
        // Only the section with the next question starts open, so a full profile stays short.
        return <Collapsible key={section.id} defaultOpen={overview.next?.question.section === section.id}>
          <CollapsibleTrigger render={props => <h3><button {...props}/></h3>}>
            <span className="summary">
              <b>{t(section.title)}</b>
              <span>{t('flow.answered', { answered: section.answered.length, total: section.total })}</span>
            </span>
            <Icon name="right"/>
          </CollapsibleTrigger>
          <CollapsiblePanel>
            {section.answered.map(question => <AnswerEntry key={question.id} {...screen} question={question}/>)}
            {next && <AnswerEntry key={next.id} {...screen} question={next}/>}
          </CollapsiblePanel>
        </Collapsible>
      })}
    </section>}
  </>
}
