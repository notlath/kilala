import { sources } from './sources'
import { useId, useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Checkbox, CheckboxGroup, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/react/radio'
import './AnswerForm.css'

export type Answer = {
  values: string[]
  source: 'confirmed' | 'observed' | 'guess'
}

type AnswerFormProps = {
  options?: string[]
  initial?: Answer | null
  onSave: (answer: Answer) => void
  onCancel: () => void
}

const choices = [
  'Someone who listens',
  'Practical help',
  'Advice, if asked for',
  'Time alone first',
  'Physical comfort',
  'Distraction or fun',
]

export default function AnswerForm({ options, initial, onSave, onCancel }: AnswerFormProps) {
  const choicesId = useId()
  const sourceId = useId()
  const [values, setValues] = useState(initial?.values ?? [])
  const [source, setSource] = useState<Answer['source'] | null>(initial?.source ?? null)

  return (
    <form
      className="answer-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (values.length && source) onSave({ values, source })
      }}
    >
      <div>
        {options ? <>
          <div id={choicesId}>Choose one answer.</div>
          <RadioGroup className="answer-choices" aria-labelledby={choicesId} name="choice"
            value={values[0] ?? null} onValueChange={value => setValues(value ? [value] : [])}>
            {options.map(option => <label key={option}>
              <Radio value={option}><RadioIndicator /></Radio>{option}
            </label>)}
          </RadioGroup>
        </> : <>
        <div id={choicesId}>Choose all that apply.</div>
        <CheckboxGroup
          className="answer-choices"
          aria-labelledby={choicesId}
          name="support"
          value={values}
          onValueChange={setValues}
          required
        >
          {choices.map((choice) => (
            <label key={choice}>
              <Checkbox value={choice}>
                <CheckboxIndicator aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="m2 7 3 3 7-7" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </CheckboxIndicator>
              </Checkbox>
              {choice}
            </label>
          ))}
        </CheckboxGroup>
        </>}
      </div>
      <div>
        <strong id={sourceId}>How do you know?</strong>
        <RadioGroup
          className="answer-sources"
          aria-labelledby={sourceId}
          name="source"
          value={source}
          onValueChange={setSource}
          required
        >
          {sources.map(([value, label]) => (
            <label key={value}>
              <Radio value={value}>
                <RadioIndicator />
              </Radio>
              {label}
            </label>
          ))}
        </RadioGroup>
      </div>
      <div className="answer-actions">
        <Button type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!values.length || !source}>Save answer</Button>
      </div>
    </form>
  )
}
