import { Checkbox, CheckboxGroup, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/react/radio'
import { Select, SelectContent, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import type { Question } from '../catalog'
import type { DraftValue, ValueIssue } from '../catalog/validate'
import type { Locale, Translate } from '../i18n'
import { monthNames } from '../i18n/format'
import WrittenField from './WrittenField'

// Marks "Something else" inside the radio group. It is never stored.
const customChoice = '#custom'

type AnswerFieldProps = {
  t: Translate
  locale: Locale
  question: Question
  value: DraftValue | null
  issue?: ValueIssue
  error?: string
  onChange: (value: DraftValue) => void
}

export default function AnswerField({ t, locale, question, value, issue, error, onChange }: AnswerFieldProps) {
  if (question.type === 'single') {
    const draft = value?.type === 'single' ? value : null
    const writing = draft?.custom !== undefined
    return <>
      <Field invalid={error && !writing ? true : undefined}>
        <FieldLabel>{t('answer.choice')}</FieldLabel>
        <RadioGroup className="answer-choices" value={writing ? customChoice : draft?.option ?? null}
          onValueChange={choice => choice && onChange(choice === customChoice
            ? { type: 'single', option: null, custom: '' }
            : { type: 'single', option: choice })}>
          {question.options.map(option => <label key={option.id}>
            <Radio value={option.id}><RadioIndicator/></Radio>{t(option.label)}
          </label>)}
          {question.custom && <label><Radio value={customChoice}><RadioIndicator/></Radio>{t('answer.custom')}</label>}
        </RadioGroup>
        {error && !writing && <FieldDescription className="field-problem">{error}</FieldDescription>}
      </Field>
      {writing && <WrittenField label={t('answer.customText')} hint={t('answer.textHint')} error={error}
        value={draft.custom ?? ''} onChange={custom => onChange({ type: 'single', option: null, custom })}/>}
    </>
  }

  if (question.type === 'multi') {
    const draft = value?.type === 'multi' ? value : null
    const options = draft?.options ?? []
    const custom = draft?.custom ?? []
    const customIssue = issue === 'entry-too-long' || issue === 'too-many-entries'
    return <>
      <Field invalid={error && !customIssue ? true : undefined}>
        <FieldLabel>{t('answer.choices')}</FieldLabel>
        <CheckboxGroup className="answer-choices" value={options}
          onValueChange={next => onChange({ type: 'multi', options: next, custom: draft?.custom })}>
          {question.options.map(option => <label key={option.id}>
            <Checkbox value={option.id}>
              <CheckboxIndicator aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="m2 7 3 3 7-7" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </CheckboxIndicator>
            </Checkbox>
            {t(option.label)}
          </label>)}
        </CheckboxGroup>
        {error && !customIssue && <FieldDescription className="field-problem">{error}</FieldDescription>}
      </Field>
      {question.custom && <WrittenField label={t('answer.customEntries')} hint={t('answer.entriesHint')}
        error={customIssue ? error : undefined} value={custom.join('\n')}
        onChange={typed => onChange({ type: 'multi', options, custom: typed ? typed.split('\n') : undefined })}/>}
    </>
  }

  if (question.type === 'text') return <WrittenField label={t('answer.text')} hint={t('answer.textHint')} rows={4}
    error={error} value={value?.type === 'text' ? value.text : ''}
    onChange={text => onChange({ type: 'text', text })}/>

  if (question.type === 'list') {
    const entries = value?.type === 'list' ? value.entries : []
    return <WrittenField label={t('answer.entries')} hint={t('answer.entriesHint')} rows={5}
      error={error} value={entries.join('\n')}
      onChange={typed => onChange({ type: 'list', entries: typed.split('\n') })}/>
  }

  const date = value?.type === 'date' ? value : { type: 'date' as const, month: '', day: '', year: '' }
  const yearError = issue === 'year-invalid' ? error : undefined
  const dayError = yearError ? undefined : error
  return <FieldSet className="answer-date">
    <FieldLegend>{t('answer.date')}</FieldLegend>
    <Field invalid={dayError && !date.month ? true : undefined}>
      <FieldLabel>{t('answer.month')}</FieldLabel>
      <Select items={monthNames(locale).map((label, index) => ({ value: String(index + 1), label }))}
        placeholder={t('answer.monthPlaceholder')} value={date.month || null}
        onValueChange={month => month && onChange({ ...date, month })}>
        <SelectTrigger><SelectValue/></SelectTrigger>
        <SelectContent sideOffset={4}/>
      </Select>
    </Field>
    <Field invalid={dayError ? true : undefined}>
      <FieldLabel>{t('answer.day')}</FieldLabel>
      <Input inputMode="numeric" autoComplete="off" value={date.day} onValueChange={day => onChange({ ...date, day })}/>
      {dayError && <FieldDescription className="field-problem">{dayError}</FieldDescription>}
    </Field>
    <Field invalid={yearError ? true : undefined}>
      <FieldLabel>{t('answer.year')}</FieldLabel>
      <Input inputMode="numeric" autoComplete="off" value={date.year} onValueChange={year => onChange({ ...date, year })}/>
      {yearError && <FieldDescription className="field-problem">{yearError}</FieldDescription>}
    </Field>
  </FieldSet>
}
