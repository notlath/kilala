import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { Select, SelectContent, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { blankDate, namedDateLimit, readNamedDate, type DateDraft, type NamedDateDraft, type ValueIssue } from '../catalog/validate'
import type { Locale, Translate } from '../i18n'
import { monthNames } from '../i18n/format'

type DateFieldProps = {
  t: Translate
  locale: Locale
  legend: string
  date: DateDraft
  issue?: ValueIssue
  error?: string
  onChange: (date: DateDraft) => void
  children?: ReactNode
}

export function DateField({ t, locale, legend, date: { month, day, year }, issue, error, onChange, children }: DateFieldProps) {
  const date = { month, day, year }
  const yearError = issue === 'year-invalid' ? error : undefined
  const dayError = yearError ? undefined : error
  return <FieldSet className="answer-date">
    <FieldLegend>{legend}</FieldLegend>
    {children}
    <Field invalid={dayError && !month ? true : undefined}>
      <FieldLabel>{t('answer.month')}</FieldLabel>
      <Select items={monthNames(locale).map((label, index) => ({ value: String(index + 1), label }))}
        placeholder={t('answer.monthPlaceholder')} value={month || null}
        onValueChange={next => next && onChange({ ...date, month: next })}>
        <SelectTrigger><SelectValue/></SelectTrigger>
        <SelectContent sideOffset={4}/>
      </Select>
    </Field>
    <Field invalid={dayError ? true : undefined}>
      <FieldLabel>{t('answer.day')}</FieldLabel>
      <Input inputMode="numeric" autoComplete="off" value={day} onValueChange={next => onChange({ ...date, day: next })}/>
      {dayError && <FieldDescription className="field-problem">{dayError}</FieldDescription>}
    </Field>
    <Field invalid={yearError ? true : undefined}>
      <FieldLabel>{t('answer.year')}</FieldLabel>
      <Input inputMode="numeric" autoComplete="off" value={year} onValueChange={next => onChange({ ...date, year: next })}/>
      {yearError && <FieldDescription className="field-problem">{yearError}</FieldDescription>}
    </Field>
  </FieldSet>
}

type NamedDatesFieldProps = Pick<DateFieldProps, 't' | 'locale' | 'issue' | 'error'> & {
  entries: NamedDateDraft[]
  onChange: (entries: NamedDateDraft[]) => void
}

export function NamedDatesField({ t, locale, entries, issue, error, onChange }: NamedDatesFieldProps) {
  const [added, setAdded] = useState(false)
  const add = useRef<HTMLButtonElement>(null)
  const rows = entries.length ? entries : [{ label: '', ...blankDate }]
  return <>
    {rows.map((row, index) => {
      const read = issue && readNamedDate(row)
      const problem = typeof read === 'string' ? read : undefined
      const message = problem && t(`answer.error.${problem}`, { line: index + 1 })
      const nameProblem = problem === 'label-required' || problem === 'entry-too-long'
      const nameError = nameProblem ? message : issue === 'value-required' && index === 0 ? error : undefined
      const change = (next: Partial<NamedDateDraft>) => onChange(rows.with(index, { ...row, ...next }))
      return <div className="named-date" key={index}>
        <DateField t={t} locale={locale} legend={t('date.row', { number: index + 1 })} date={row}
          issue={problem} error={nameProblem ? undefined : message} onChange={change}>
          <Field invalid={nameError ? true : undefined}>
            <FieldLabel>{t('date.name')}</FieldLabel>
            <Input autoComplete="off" autoFocus={added && index === rows.length - 1} value={row.label}
              onValueChange={label => change({ label })}/>
            <FieldDescription>{t('date.nameHint')}</FieldDescription>
            {nameError && <FieldDescription className="field-problem">{nameError}</FieldDescription>}
          </Field>
        </DateField>
        {entries.length > 0 && <Button className="edit" onClick={() => {
          onChange(rows.toSpliced(index, 1))
          add.current?.focus()
        }}>{t('date.remove', { number: index + 1 })}</Button>}
      </div>
    })}
    <Button className="edit" ref={add} disabled={rows.length >= namedDateLimit} focusableWhenDisabled onClick={() => {
      setAdded(true)
      onChange([...rows, { label: '', ...blankDate }])
    }}>{t('date.add')}</Button>
  </>
}
