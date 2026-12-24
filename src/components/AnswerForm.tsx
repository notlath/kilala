import { useState, type ReactNode } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/react/radio'
import { sources, type Question } from '../catalog'
import { draftFrom, isEntryTooLong, takesSource, validateDraft, type AnswerDraft, type DraftIssue, type ValueIssue } from '../catalog/validate'
import type { Locale, Translate } from '../i18n'
import { formatDay } from '../i18n/format'
import { useDraftSession } from '../session'
import { clearAnswer, saveAnswer, type Answer, type Profile } from '../store'
import AnswerField from './AnswerField'
import AnswerPrompt from './AnswerPrompt'
import Conflict from './Conflict'
import Recovery, { StorageNotice } from './Recovery'
import WrittenField from './WrittenField'
import './AnswerForm.css'

type Failure = { action: 'save' | 'clear' } & (
  | { status: 'conflict'; current: Answer | null }
  | { status: 'storage-failure' }
)

type AnswerFormProps = {
  t: Translate
  locale: Locale
  subject: Profile
  question: Question
  answer?: Answer
  // An unsaved draft to restore. Without one, the form starts from the committed answer.
  unsaved?: AnswerDraft
  onSaved: (answer: Answer) => void
  onCleared: () => void
  // The guest kept the version another tab stored.
  onKeep: (current: Answer | null) => void
  onBusyChange?: (busy: boolean) => void
  onCancel?: () => void
  onBack?: (unsaved: AnswerDraft | undefined) => void
  // Moves on without saving, so the committed answer stays as it was.
  onNext?: () => void
  last?: boolean
  // The ask-list control. It saves on its own and never touches the draft.
  ask?: ReactNode
}

export default function AnswerForm({
  t, locale, subject, question, answer, unsaved, onSaved, onCleared, onKeep, onBusyChange, onCancel, onBack, onNext, last, ask,
}: AnswerFormProps) {
  const [draft, setDraft] = useState(unsaved ?? draftFrom(answer))
  const [attempted, setAttempted] = useState(false)
  const [busy, setPending] = useState(false)
  const setBusy = (next: boolean) => {
    setPending(next)
    onBusyChange?.(next)
  }
  const [failure, setFailure] = useState<Failure | null>(null)
  const session = useDraftSession()
  // The revision this draft started from, so a refresh cannot make a stale draft look current.
  const [revision, setRevision] = useState(answer?.revision ?? 0)
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFrom(answer))
  const validation = validateDraft(question, subject.role, draft)
  const issues = attempted && !validation.valid ? validation.issues : []
  // SDK error parts announce themselves on a second status region, so the one alert below announces instead.
  const describe = (issue?: DraftIssue) => issue && t(`answer.error.${issue}`, { line: longLine(draft) })
  const valueIssue = issues.find(isValueIssue)
  const sourceIssue = issues.find(issue => issue.startsWith('source-'))
  const noteIssue = issues.find(issue => issue === 'note-too-long')
  const accepted = sources.filter(({ id }) => !question.sources || question.sources.includes(id))

  const settle = (next: Answer | undefined) => {
    setAttempted(false)
    setRevision(next?.revision ?? 0)
    setDraft(draftFrom(next))
  }

  const save = async (expected = revision, temporary = session.temporary) => {
    setBusy(true)
    setAttempted(true)
    setFailure(null)
    const result = await saveAnswer(subject, question, draft, expected, temporary)
    setBusy(false)
    if (result.status === 'invalid') return
    if (result.status === 'conflict' || result.status === 'storage-failure') return setFailure({ action: 'save', ...result })
    settle(result.answer)
    onSaved(result.answer)
  }

  const clear = async (expected = revision, temporary = session.temporary) => {
    setBusy(true)
    setFailure(null)
    const result = await clearAnswer(subject, question, expected, temporary)
    setBusy(false)
    if (result.status === 'conflict' || result.status === 'storage-failure') return setFailure({ action: 'clear', ...result })
    settle(undefined)
    onCleared()
  }

  const keep = (current: Answer | null) => {
    setFailure(null)
    settle(current ?? undefined)
    onKeep(current)
  }
  const attempt = failure?.action === 'clear' ? clear : save

  return (
    <form
      className="answer-form"
      noValidate
      onSubmit={event => {
        event.preventDefault()
        if (!busy && failure?.status !== 'conflict') save()
      }}
    >
      <div className="answer-inputs" inert={busy}>
        <AnswerField t={t} locale={locale} question={question} value={draft.value} issue={valueIssue} error={describe(valueIssue)}
          onChange={value => setDraft({ ...draft, value })}/>
        {takesSource(question, subject.role) && <Field invalid={sourceIssue ? true : undefined}>
          <FieldLabel>{t('answer.source')}</FieldLabel>
          <FieldDescription>{t('answer.sourceHint')}</FieldDescription>
          <RadioGroup className="answer-sources" value={draft.source} onValueChange={source => setDraft({ ...draft, source })}>
            {accepted.map(({ id, label }) => (
              <label key={id}>
                <Radio value={id}>
                  <RadioIndicator />
                </Radio>
                {t(label)}
              </label>
            ))}
          </RadioGroup>
          {sourceIssue && <FieldDescription className="field-problem">{describe(sourceIssue)}</FieldDescription>}
        </Field>}
        <AnswerPrompt t={t} question={question} source={draft.source}/>
        <WrittenField label={t('answer.note')} hint={t(question.noteHint ?? 'answer.noteHint')} error={describe(noteIssue)}
          value={draft.note} onChange={note => setDraft({ ...draft, note })}/>
      </div>
      {ask}
      {(dirty || answer) && <p className="answer-state">
        {dirty ? t('answer.unsaved') : answer && t('answer.updated', { date: formatDay(locale, answer.updatedAt) })}
      </p>}
      <div role="alert" className="answer-errors">
        {!busy && failure && <p>{t(failure.action === 'clear' ? `answer.error.clear-${failure.status}` : `answer.error.${failure.status}`)}</p>}
        {!busy && issues.map(issue => <p key={issue}>{describe(issue)}</p>)}
      </div>
      <StorageNotice t={t}/>
      {session.temporary && <p>{t('recovery.active')}</p>}
      {failure?.status === 'storage-failure' && <Recovery t={t} retry={() => attempt()} resume={() => attempt(revision, true)}/>}
      {failure?.status === 'conflict' && <Conflict t={t} locale={locale} current={failure.current}
        clearing={failure.action === 'clear'} draft={validation.valid ? { ...validation.content, questionId: question.id } : null}
        keep={() => keep(failure.current)} replace={() => attempt(failure.current?.revision ?? 0)}/>}
      {!failure && <div className="answer-actions">
        {onCancel && <Button type="button" disabled={busy} focusableWhenDisabled onClick={onCancel}>{t('answer.cancel')}</Button>}
        {onBack && <Button type="button" disabled={busy} focusableWhenDisabled onClick={() => onBack(dirty ? draft : undefined)}>{t('flow.back')}</Button>}
        {answer && <Button type="button" disabled={busy} focusableWhenDisabled onClick={() => clear()}>{t('answer.clear')}</Button>}
        <Button type="submit" disabled={busy} focusableWhenDisabled>{t(session.temporary ? 'recovery.use' : 'answer.save')}</Button>
        {onNext && <Button type="button" disabled={busy} focusableWhenDisabled onClick={onNext}>
          {t(dirty || !answer ? 'flow.skip' : last ? 'flow.finish' : 'flow.next')}
        </Button>}
      </div>}
    </form>
  )
}

// The line the user sees, counting blank lines.
function longLine({ value }: AnswerDraft) {
  const entries = value?.type === 'list' ? value.entries : value?.type === 'multi' ? value.custom ?? []
    : value?.type === 'dates' ? value.entries.map(entry => entry.label) : []
  return entries.findIndex(isEntryTooLong) + 1
}

function isValueIssue(issue: DraftIssue): issue is ValueIssue {
  return !issue.startsWith('source-') && issue !== 'note-too-long'
}
