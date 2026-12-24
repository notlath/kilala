import { expect, test } from 'vitest'
import type { QuestionId } from '.'
import { compare } from './compare'
import type { AnswerValue, Source } from './types'

const single = (option: string): AnswerValue => ({ type: 'single', option })
const written = (custom: string): AnswerValue => ({ type: 'single', option: null, custom })
const multi = (options: string[], custom?: string[]): AnswerValue => ({ type: 'multi', options, custom })
const list = (...entries: string[]): AnswerValue => ({ type: 'list', entries })

const match = { status: 'match' }
const difference = { status: 'difference' }
const sideBySide = { status: 'sideBySide' }

const cases: [string, QuestionId, AnswerValue | null, Source, AnswerValue | null, object][] = [
  ['the same choice', 'comm.plans', single('mix'), 'confirmed', single('mix'), match],
  ['another choice', 'comm.plans', single('mix'), 'confirmed', single('planned'), difference],
  ['a noticed answer is compared', 'comm.plans', single('mix'), 'observed', single('mix'), match],
  ['the same words in another case', 'comm.plans', written('Only ON weekends'), 'confirmed', written('only on Weekends'), match],
  ['nearly the same words', 'comm.plans', written('Weekends'), 'confirmed', written('Weekend'), difference],
  ['words that repeat an option ID', 'comm.plans', written('mix'), 'confirmed', single('mix'), difference],
  ['the same choices in another order', 'food.cuisines', multi(['thai', 'korean']), 'confirmed', multi(['korean', 'thai']), match],
  ['some shared choices and entries', 'food.cuisines', multi(['thai', 'korean'], ['Ilocano', 'Greek']), 'confirmed',
    multi(['korean'], ['ILOCANO']), { status: 'overlap', shared: multi(['korean'], ['Ilocano']) }],
  ['no shared choice', 'food.cuisines', multi(['thai']), 'confirmed', multi(['korean'], ['thai']), difference],
  ['the same list in another case', 'ent.music', list('Ben&Ben', 'SB19'), 'confirmed', list('sb19', 'ben&ben'), match],
  ['one list entry repeated in another case', 'ent.music', list('SB19', 'sb19'), 'confirmed', list('SB19'), match],
  ['a partly shared list', 'ent.music', list('SB19', 'Up Dharma Down'), 'observed', list('sb19'), { status: 'overlap', shared: list('SB19') }],
  ['separate lists', 'ent.music', list('SB19'), 'confirmed', list('SB 19'), difference],
  ['a guess that would match', 'comm.plans', single('mix'), 'guess', single('mix'), { status: 'guess' }],
  ['a guess that would differ', 'comm.plans', single('mix'), 'guess', single('planned'), { status: 'guess' }],
  ['no partner answer', 'comm.plans', null, 'confirmed', single('mix'), { status: 'missing', side: 'partner' }],
  ['no self-report', 'comm.plans', single('mix'), 'confirmed', null, { status: 'missing', side: 'self' }],
  ['a guess without a self-report', 'comm.plans', single('mix'), 'guess', null, { status: 'missing', side: 'self' }],
  ['neither answer', 'comm.plans', null, 'confirmed', null, { status: 'empty' }],
  ['a partner who is not sure', 'habit.talkTiming', single('notSure'), 'confirmed', single('later'), { status: 'missing', side: 'partner' }],
  ['a user who is not sure', 'habit.talkTiming', single('later'), 'confirmed', single('notSure'), { status: 'missing', side: 'self' }],
  ['two people who are not sure', 'gift.surprises', single('notSure'), 'confirmed', single('notSure'), { status: 'empty' }],
  ['equal boundaries', 'habit.boundaries', list('Phones'), 'confirmed', list('Phones'), sideBySide],
  ['guessed boundaries', 'habit.boundaries', list('Phones'), 'guess', list('Phones'), sideBySide],
  ['other expectations', 'habit.expectations', list('Honesty'), 'confirmed', list('Time'), sideBySide],
  ['equal loads', 'need.currentLoad', multi(['work']), 'confirmed', multi(['work']), sideBySide],
  ['other foods to avoid', 'food.restrictions', list('Peanuts'), 'confirmed', list('Shrimp'), sideBySide],
  ['a sensitive question with one answer', 'habit.boundaries', null, 'confirmed', list('Phones'), { status: 'missing', side: 'partner' }],
]

test.each(cases)('%s', (_, id, partner, source, self, expected) => {
  expect(compare(id, partner ? { value: partner, source } : undefined, self ? { value: self, source: null } : undefined))
    .toEqual(expected)
})
