import { useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Checkbox, CheckboxGroup, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/react/radio'
import { Textarea } from '@ui-sdk/react/textarea'
import { sources, type Question, type Source } from '../catalog'
import { noteLimit, type DraftIssue } from '../catalog/validate'
import type { Translate } from '../i18n'
import { saveAnswer, type Answer, type Profile } from '../store'
import './AnswerForm.css'

type AnswerFormProps = {
  t: Translate
  subject: Profile
  question: Question
  answer?: Answer
  onSaved: (answer: Answer) => void
  onCancel: () => void
}

export default function AnswerForm({ t, subject, question, answer, onSaved, onCancel }: AnswerFormProps) {
  const [options, setOptions] = useState(answer?.value.options ?? [])
  const [source, setSource] = useState<Source | null>(answer?.source ?? null)
  const [note, setNote] = useState(answer?.note ?? '')
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<(DraftIssue | 'conflict' | 'storage-failure')[]>([])
  const invalid = (...issues: DraftIssue[]) => issues.some(issue => errors.includes(issue)) || undefined

  const save = async () => {
    setSaving(true)
    setErrors([])
    const value = { type: question.type, options }
    const result = await saveAnswer(subject, question, { value, source, note }, answer?.revision ?? 0)
    setSaving(false)
    if (result.status === 'committed') return onSaved(result.answer)
    setErrors(result.status === 'invalid' ? result.issues : [result.status])
  }

  return (
    <form
      className="answer-form"
      onSubmit={event => {
        event.preventDefault()
        if (!saving) save()
      }}
    >
      <Field invalid={invalid('value-required', 'value-unknown')}>
        <FieldLabel>{t('answer.choices')}</FieldLabel>
        <CheckboxGroup className="answer-choices" value={options} onValueChange={setOptions}>
          {question.options.map(option => (
            <label key={option.id}>
              <Checkbox value={option.id}>
                <CheckboxIndicator aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="m2 7 3 3 7-7" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </CheckboxIndicator>
              </Checkbox>
              {t(option.label)}
            </label>
          ))}
        </CheckboxGroup>
      </Field>
      <Field invalid={invalid('source-required', 'source-not-applicable')}>
        <FieldLabel>{t('answer.source')}</FieldLabel>
        <FieldDescription>{t('answer.sourceHint')}</FieldDescription>
        <RadioGroup className="answer-sources" value={source} onValueChange={setSource}>
          {sources.map(({ id, label }) => (
            <label key={id}>
              <Radio value={id}>
                <RadioIndicator />
              </Radio>
              {t(label)}
            </label>
          ))}
        </RadioGroup>
      </Field>
      <Field invalid={invalid('note-too-long')}>
        <FieldLabel>{t('answer.note')}</FieldLabel>
        <Textarea rows={2} maxLength={noteLimit} value={note} onValueChange={value => setNote(value)} />
        <FieldDescription>{t('answer.noteHint')}</FieldDescription>
      </Field>
      <div role="alert" className="answer-errors">
        {errors.map(error => <p key={error}>{t(`answer.error.${error}`)}</p>)}
      </div>
      <div className="answer-actions">
        <Button type="button" onClick={onCancel}>{t('answer.cancel')}</Button>
        <Button type="submit" disabled={saving} focusableWhenDisabled>{t('answer.save')}</Button>
      </div>
    </form>
  )
}
