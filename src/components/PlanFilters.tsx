import type { RefObject } from 'react'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/react/field'
import { Select, SelectContent, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import type { MessageKey, Translate } from '../i18n'
import type { InsightsMessageKey } from '../recommend'
import { budgetBands, timeBands } from '../recommend/catalog/types'
import type { ScreenProps } from '../screens/ScreenProps'
import type { PlanFilters as Filters } from '../store'
import Recovery from './Recovery'

// Marks the unset state in a list. It is never stored.
const any = 'any'

type PlanFiltersProps = {
  t: Translate<MessageKey | InsightsMessageKey>
  screen: ScreenProps
  triggers: Record<'budget' | 'time', RefObject<HTMLButtonElement | null>>
  counts: { dates: number; gifts: number }
  failed: boolean
  onSave: (next: Filters, temporary?: boolean) => void
}

export default function PlanFilters({ t, screen, triggers, counts, failed, onSave }: PlanFiltersProps) {
  const { filters } = screen.guest
  const field = (name: 'budget' | 'time', items: { value: string; label: string }[], change: (value: string) => Filters) =>
    <Field>
      <FieldLabel>{t(`plan.${name}`)}</FieldLabel>
      <Select items={[{ value: any, label: t(`plan.${name}.any`) }, ...items]} value={filters[name] ?? any}
        onValueChange={value => { if (value) onSave(change(value)) }}>
        <SelectTrigger ref={triggers[name]}><SelectValue/></SelectTrigger>
        <SelectContent sideOffset={4}/>
      </Select>
      <FieldDescription>{t(`plan.${name}Hint`)}</FieldDescription>
    </Field>
  return <section className="category">
    <h2>{t('plan.title')}</h2>
    <div className="plan-filters">
      {field('budget', budgetBands.map(band => ({ value: band, label: t(`plan.budget.${band}`) })),
        value => ({ ...filters, budget: budgetBands.find(band => band === value) ?? null }))}
      {field('time', timeBands.map(band => ({ value: band, label: t(`plan.time.${band}`) })),
        value => ({ ...filters, time: timeBands.find(band => band === value) ?? null }))}
    </div>
    {failed && <>
      <p role="alert" className="failure">{t('plan.saveFailed')}</p>
      <Recovery t={screen.t} retry={() => onSave(filters)} resume={() => onSave(filters, true)}/>
    </>}
    <p className="saved" aria-live="polite">{t('plan.count', counts)}</p>
  </section>
}
