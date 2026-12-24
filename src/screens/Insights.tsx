import { Fragment, useContext, useEffect, useRef, useState } from 'react'
import AnswerEditor from '../components/AnswerEditor'
import AnswerSummary from '../components/AnswerSummary'
import PlanBlockers from '../components/PlanBlockers'
import PlanFilters from '../components/PlanFilters'
import SuggestionCategory from '../components/SuggestionCategory'
import { findQuestion, questions } from '../catalog'
import { createTranslator } from '../i18n'
import { formatDay, formatDaysAway } from '../i18n/format'
import {
  categoryOrder, emptyPlan, giftOccasion, insightsMessages, recommend, supportDefault, supportReferral, uninterpreted,
} from '../recommend'
import { Session } from '../session'
import { saveFilters, type PlanFilters as Filters } from '../store'
import type { ScreenProps } from './ScreenProps'

export default function Insights(screen: ScreenProps) {
  const { locale, guest } = screen
  const { answers, filters } = guest
  const t = createTranslator(locale, guest.partner, insightsMessages)
  const session = useContext(Session)
  const [referenceDate] = useState(() => Date.now())
  // Flagging a question moves its card, which would close the editor open on it and lose the draft.
  // So new flags count from the next read of the answers, which follows when the editor closes.
  const [seen, setSeen] = useState({ answers, flags: guest.flags })
  if (seen.answers !== answers) setSeen({ answers, flags: guest.flags })
  const [failed, setFailed] = useState(false)
  const triggers = { budget: useRef<HTMLButtonElement>(null), time: useRef<HTMLButtonElement>(null) }

  // A card can move or go away after its editor returned focus to it.
  const visited = useRef(false)
  useEffect(() => {
    if (visited.current && document.activeElement === document.body) document.querySelector('main')?.focus({ preventScroll: true })
  }, [seen])

  const save = async (next: Filters, temporary = session.temporary) => {
    screen.onFiltered(next)
    const result = await saveFilters(next, guest.partner.id, temporary)
    // A refresh that read storage before this write can have put the old selection back on screen.
    screen.onFiltered(next)
    setFailed(result.status === 'storage-failure')
  }

  const profile = { answers, flags: seen.flags }
  const context = { referenceDate, ...filters }
  const suggestions = recommend(profile, context)
  const starting = suggestions.every(item => !item.because.length && (item.kind !== 'ask' || !item.questionId))

  const genericSupport = supportDefault(profile)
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

  if (starting) return <>
    <h1>{t('insights.title')}</h1>
    <p>{t('insights.empty')}</p>
    <SuggestionCategory t={t} screen={screen} title="insights.category.starters" items={suggestions}>
      {!answers[questions[0].id] && <AnswerEditor {...screen} question={questions[0]} className="primary">{t('answer.open')}</AnswerEditor>}
    </SuggestionCategory>
    <SuggestionCategory t={t} screen={screen} title="insights.category.support" items={[]}>{supportNotices}</SuggestionCategory>
  </>

  const removed = emptyPlan(profile, context)
  const explain = (category: 'dates' | 'gifts') => removed[category].length > 0
    && <PlanBlockers t={t} screen={screen} blockers={removed[category]} onAny={filter => {
      save({ ...filters, [filter]: null })
      triggers[filter].current?.focus()
    }}/>
  const notes = { support: supportNotices, dates: explain('dates'), gifts: explain('gifts') }

  const occasion = giftOccasion(profile, referenceDate)
  const occasionLine = occasion && <p className="occasion">
    {t(occasion.label ? 'plan.occasion.other' : occasion.questionId === 'date.birthday' ? 'plan.occasion.birthday' : 'plan.occasion.anniversary', {
      label: occasion.label ?? '',
      when: formatDaysAway(locale, occasion.days),
      date: formatDay(locale, occasion.on.getTime()),
    })}
  </p>

  const ideas = suggestions.filter(item => (item.category === 'dates' || item.category === 'gifts') && item.because.length)
  const count = (category: 'dates' | 'gifts') => ideas.filter(item => item.category === category && item.kind === 'action').length
  // A filter that is set stays within reach, also when every idea became a question elsewhere.
  const filterable = [ideas, removed.dates, removed.gifts].some(entries => entries.length) || filters.budget !== null || filters.time !== null
  const unread = filterable ? uninterpreted(profile) : []

  const order = categoryOrder(profile, referenceDate)
  const firstPlanned = order.find(category => category === 'dates' || category === 'gifts')
  return <div onFocus={() => { visited.current = true }}>
    <h1>{t('insights.title')}</h1>
    <p>{t('insights.intro')}</p>
    {order.map(category => <Fragment key={category}>
      {category === firstPlanned && filterable && <PlanFilters t={t} screen={screen} triggers={triggers} failed={failed} onSave={save}
        counts={{ dates: count('dates'), gifts: count('gifts') }}/>}
      {category === 'discovery' && unread.length > 0 && <section className="category">
        <h2>{t('plan.uninterpreted.title')}</h2>
        <p>{t('plan.uninterpreted.body')}</p>
        {unread.map(({ questionId, entries }) => <div className="because" key={questionId}>
          <h3>{t(findQuestion(questionId).title)}</h3>
          <AnswerSummary t={screen.t} locale={locale}
            answer={{ questionId, value: { type: 'list', entries }, source: answers[questionId]?.source ?? null }}/>
        </div>)}
      </section>}
      <SuggestionCategory t={t} screen={screen} title={`insights.category.${category}`} lead={category === 'gifts' && occasionLine}
        items={suggestions.filter(item => item.category === category)}>
        {category in notes && notes[category as keyof typeof notes]}
      </SuggestionCategory>
    </Fragment>)}
  </div>
}
