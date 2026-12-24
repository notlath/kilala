import { useContext, useRef, useState, type ReactNode } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field'
import { Select, SelectContent, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { findQuestion } from '../catalog'
import { createTranslator } from '../i18n'
import { formatDay, formatDaysAway } from '../i18n/format'
import {
  emptyPlan, insightsMessages, planGifts, uninterpreted, unknownGift, type Blocker, type Occasion, type Recommendation,
} from '../recommend'
import { budgetBands, timeBands } from '../recommend/catalog/types'
import type { ScreenProps } from '../screens/ScreenProps'
import { Session } from '../session'
import { saveFilters, type PlanFilters } from '../store'
import AnswerEditor from './AnswerEditor'
import AnswerSummary from './AnswerSummary'
import Recovery from './Recovery'

// Marks the unset state in a list. It is never stored.
const any = 'any'

type PlanIdeasProps = ScreenProps & {
  referenceDate: number
  suggestions: Recommendation[]
  occasion: Occasion | null
  renderCard: (item: Recommendation) => ReactNode
}

export default function PlanIdeas({ referenceDate, suggestions, occasion, renderCard, ...screen }: PlanIdeasProps) {
  const { locale, guest, onFiltered } = screen
  const { filters } = guest
  const t = createTranslator(locale, guest.partner, insightsMessages)
  const session = useContext(Session)
  const [failed, setFailed] = useState(false)
  const triggers = { budget: useRef<HTMLButtonElement>(null), time: useRef<HTMLButtonElement>(null) }

  const profile = { answers: guest.answers, flags: guest.flags }
  const context = { referenceDate, ...filters }
  const empty = emptyPlan(profile, context)
  const unknown = unknownGift(profile)
  const unread = uninterpreted(profile)
  const dates = suggestions.filter(item => item.category === 'dates')
  const gifts = suggestions.filter(item => item.category === 'gifts')
  const personalized = suggestions.some(item => item.because.length)
  const ideas = (items: Recommendation[]) => items.filter(item => item.kind === 'action').length

  const save = async (next: PlanFilters, temporary = session.temporary) => {
    onFiltered(next)
    const result = await saveFilters(next, guest.partner.id, temporary)
    // A refresh that read storage before this write can have put the old selection back on screen.
    onFiltered(next)
    setFailed(result.status === 'storage-failure')
  }

  const field = (name: 'budget' | 'time', items: { value: string; label: string }[], change: (value: string) => PlanFilters) =>
    <Field>
      <FieldLabel>{t(`plan.${name}`)}</FieldLabel>
      <Select items={[{ value: any, label: t(`plan.${name}.any`) }, ...items]} value={filters[name] ?? any}
        onValueChange={value => { if (value) save(change(value)) }}>
        <SelectTrigger ref={triggers[name]}><SelectValue/></SelectTrigger>
        <SelectContent sideOffset={4}/>
      </Select>
      <FieldDescription>{t(`plan.${name}Hint`)}</FieldDescription>
    </Field>

  const explain = (blockers: Blocker[]) => blockers.length > 0 && <div className="detail">
    <p>{t('plan.empty')}</p>
    {blockers.map(blocker => {
      if (blocker === 'budget' || blocker === 'time') return <div className="because" key={blocker}>
        <p>{t(`plan.${blocker}`)}</p>
        <Button className="edit" onClick={() => {
          save({ ...filters, [blocker]: null })
          triggers[blocker].current?.focus()
        }}>{t(blocker === 'budget' ? 'plan.empty.anyBudget' : 'plan.empty.anyTime')}</Button>
      </div>
      const question = findQuestion(blocker)
      const answer = guest.answers[blocker]
      return <div className="because" key={blocker}>
        <p>{t(question.title)}</p>
        {answer && <AnswerSummary t={screen.t} locale={locale} answer={answer}/>}
        <AnswerEditor {...screen} question={question} className="edit">{t('answer.edit')}</AnswerEditor>
      </div>
    })}
  </div>

  const dateSection = (dates.length > 0 || empty.dates.length > 0) && <section className="category" key="dates">
    <h2>{t('insights.category.dates')}</h2>
    {dates.map(renderCard)}
    {explain(empty.dates)}
  </section>

  // The only gift question can be asked under Dates or Questions to ask instead.
  const askedElsewhere = !gifts.length && planGifts(profile, context).items.length > 0
  const nothingFits = !unknown && !gifts.length && !empty.gifts.length && !askedElsewhere
  const giftSection = (occasion || (!askedElsewhere && (!unknown || personalized))) && <section className="category" key="gifts">
    <h2>{t('insights.category.gifts')}</h2>
    {occasion && <p className="occasion">
      {t(occasion.label ? 'plan.occasion.other' : occasion.questionId === 'date.birthday' ? 'plan.occasion.birthday' : 'plan.occasion.anniversary', {
        label: occasion.label ?? '',
        when: formatDaysAway(locale, occasion.days),
        date: formatDay(locale, occasion.on.getTime()),
      })}
    </p>}
    {gifts.map(renderCard)}
    {explain(empty.gifts)}
    {unknown && <article className="detail">
      <h3>{t(unknown.title)}</h3>
      <blockquote>“{t(unknown.prompt)}”</blockquote>
      <AnswerEditor {...screen} question={findQuestion('gift.wishes')} className="edit">{t('answer.open')}</AnswerEditor>
    </article>}
    {nothingFits && <div className="detail">
      <p>{t('plan.empty.gifts')}</p>
      <AnswerEditor {...screen} question={findQuestion('gift.types')} className="edit">
        {t(guest.answers['gift.types'] ? 'answer.edit' : 'answer.open')}
      </AnswerEditor>
    </div>}
  </section>

  // A filter that is set stays within reach, also when every idea became a question elsewhere.
  const filterable = [dates, gifts, empty.dates, empty.gifts].some(items => items.length) || filters.budget !== null || filters.time !== null
  return <>
    {filterable && <section className="category">
      <h2>{t('plan.title')}</h2>
      <div className="plan-filters">
        {field('budget', budgetBands.map(band => ({ value: band, label: t(`plan.budget.${band}`) })),
          value => ({ ...filters, budget: budgetBands.find(band => band === value) ?? null }))}
        {field('time', timeBands.map(band => ({ value: band, label: t(`plan.time.${band}`) })),
          value => ({ ...filters, time: timeBands.find(band => band === value) ?? null }))}
      </div>
      {failed && <>
        <p role="alert" className="failure">{t('plan.saveFailed')}</p>
        <Recovery t={screen.t} retry={() => save(filters)} resume={() => save(filters, true)}/>
      </>}
      <p className="saved" aria-live="polite">{t('plan.count', { dates: ideas(dates), gifts: ideas(gifts) })}</p>
    </section>}
    {occasion ? [giftSection, dateSection] : [dateSection, giftSection]}
    {filterable && unread.length > 0 && <section className="category">
      <h2>{t('plan.uninterpreted.title')}</h2>
      <p>{t('plan.uninterpreted.body')}</p>
      {unread.map(({ questionId, entries }) => <div className="because" key={questionId}>
        <h3>{t(findQuestion(questionId).title)}</h3>
        <AnswerSummary t={screen.t} locale={locale}
          answer={{ questionId, value: { type: 'list', entries }, source: guest.answers[questionId]?.source ?? null }}/>
      </div>)}
    </section>}
  </>
}
