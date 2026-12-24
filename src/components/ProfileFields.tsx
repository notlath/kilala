import { Field, FieldDescription, FieldError, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { Radio, RadioGroup, RadioIndicator } from '@ui-sdk/react/radio'
import type { Translate } from '../i18n'
import { nicknameLimit, type ProfileDetails } from '../store'

const pronounChoices = ['she', 'he', 'they'] as const

type ProfileFieldsProps = {
  t: Translate
  details: ProfileDetails
  invalid: boolean
  autoFocus?: boolean
  onChange: (details: ProfileDetails) => void
}

export default function ProfileFields({ t, details, invalid, autoFocus, onChange }: ProfileFieldsProps) {
  return <>
    <Field invalid={invalid || undefined}>
      <FieldLabel>{t('welcome.nickname')}</FieldLabel>
      <Input autoFocus={autoFocus} autoComplete="off" required maxLength={nicknameLimit} value={details.nickname}
        onValueChange={nickname => onChange({ ...details, nickname })}/>
      <FieldDescription>{t('welcome.nicknameHint')}</FieldDescription>
      {invalid && <FieldError match role="alert">{t('welcome.nicknameRequired')}</FieldError>}
    </Field>
    <Field>
      <FieldLabel>{t('welcome.pronouns')}</FieldLabel>
      <FieldDescription>{t('welcome.pronounsHint')}</FieldDescription>
      <RadioGroup className="pronouns" value={details.pronouns} onValueChange={pronouns => onChange({ ...details, pronouns })}>
        {pronounChoices.map(choice => <label key={choice}>
          <Radio value={choice}><RadioIndicator/></Radio>{t(`pronouns.${choice}`)}
        </label>)}
      </RadioGroup>
    </Field>
  </>
}
