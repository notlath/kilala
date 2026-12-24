import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field'
import { Textarea } from '@ui-sdk/react/textarea'

type WrittenFieldProps = {
  label: string
  hint: string
  error?: string
  rows?: number
  value: string
  onChange: (value: string) => void
}

// No maxLength: the browser would silently cut pasted text. Validation reports the limit instead.
export default function WrittenField({ label, hint, error, rows = 2, value, onChange }: WrittenFieldProps) {
  return <Field invalid={error ? true : undefined}>
    <FieldLabel>{label}</FieldLabel>
    <Textarea rows={rows} value={value} onValueChange={next => onChange(next)}/>
    <FieldDescription>{hint}</FieldDescription>
    {error && <FieldDescription className="field-problem">{error}</FieldDescription>}
  </Field>
}
