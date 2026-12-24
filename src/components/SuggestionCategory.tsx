import { useState, type ReactNode } from 'react'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible'
import type { MessageKey, Translate } from '../i18n'
import type { InsightsMessageKey, Recommendation } from '../recommend'
import type { ScreenProps } from '../screens/ScreenProps'
import Icon from './Icon'
import SuggestionCard from './SuggestionCard'
import './collapsible.css'

type SuggestionCategoryProps = {
  t: Translate<MessageKey | InsightsMessageKey>
  screen: ScreenProps
  title: InsightsMessageKey
  lead?: ReactNode
  items: Recommendation[]
  // Shown after the suggestions, and never counted as one.
  children?: ReactNode
}

export default function SuggestionCategory({ t, screen, title, lead, items, children }: SuggestionCategoryProps) {
  // Kept here, so the rest stays open when an answer is edited.
  const [open, setOpen] = useState(false)
  const cards = items.map(item => <SuggestionCard key={item.id} t={t} screen={screen} item={item}/>)
  const rest = cards.slice(3)
  if (!cards.length && !lead && !children) return null
  return <section className="category">
    <h2>{t(title)}</h2>
    {lead}
    {cards.slice(0, 3)}
    {/* The control comes right before the items it shows, so they are next for the keyboard and a screen reader. */}
    {rest.length > 0 && <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger>
        <b className="summary">{t(open ? 'insights.showFewer' : 'insights.showMore', { count: rest.length, category: t(title) })}</b>
        <Icon name="right"/>
      </CollapsibleTrigger>
      <CollapsiblePanel>{rest}</CollapsiblePanel>
    </Collapsible>}
    {children}
  </section>
}
