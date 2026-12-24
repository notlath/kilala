import type { entertainment } from '../../catalog/entertainment'
import type { food } from '../../catalog/food'
import type { gifts } from '../../catalog/gifts'
import type { lifestyle } from '../../catalog/lifestyle'
import type { dateIdeaMessages } from '../../i18n/dateIdeas'
import type { giftIdeaMessages } from '../../i18n/giftIdeas'

export const budgetBands = ['free', 'upTo500', '500To2000', 'over2000'] as const
export type BudgetBand = (typeof budgetBands)[number]

export const timeBands = ['oneHour', 'halfDay', 'fullDay'] as const
export type TimeBand = (typeof timeBands)[number]

export const settings = ['home', 'outside', 'remote'] as const
export type Setting = (typeof settings)[number]

export const efforts = ['low', 'medium', 'high'] as const
export type Effort = (typeof efforts)[number]

type ChoiceCatalog =
  | (typeof food)[number]
  | (typeof entertainment)[number]
  | (typeof lifestyle)[number]
  | (typeof gifts)[number]

type ChoiceQuestion = Extract<ChoiceCatalog, { options: readonly { id: string }[] }>

export type OptionTag = {
  [Question in ChoiceQuestion as Question['id']]: {
    questionId: Question['id']
    optionId: Question['options'][number]['id']
  }
}[ChoiceQuestion['id']]

// Lower-case plain tags match list answers case-insensitively.
export type PlainTag = { tag: Lowercase<string> }
export type CatalogTag = OptionTag | PlainTag

export type CuisineOptionId = Extract<(typeof food)[number], { id: 'food.cuisines' }>['options'][number]['id']

export type DateIdeaMessageKey = keyof typeof dateIdeaMessages.en
export type GiftIdeaMessageKey = keyof typeof giftIdeaMessages.en

type CatalogItemBase<Key extends string> = {
  id: string
  title: Key
  body: Key
  budget: BudgetBand
  tags: readonly CatalogTag[]
  foodRelated: boolean
  cuisines?: readonly CuisineOptionId[]
  foods?: readonly Lowercase<string>[]
  activities?: readonly Lowercase<string>[]
}

export type DateIdea = CatalogItemBase<DateIdeaMessageKey> & {
  time: TimeBand
  setting: Setting
  effort: Effort
  novel?: boolean
}

export type GiftIdea = CatalogItemBase<GiftIdeaMessageKey>
