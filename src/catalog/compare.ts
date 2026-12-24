import type { QuestionId } from '.'
import type { AnswerValue, Role, Source } from './types'

type Compared = { value: AnswerValue; source: Source | null }

export type Comparison =
  | { status: 'match' | 'difference' }
  | { status: 'overlap'; shared: AnswerValue }
  | { status: 'missing'; side: Role }
  | { status: 'empty' }
  // The partner answer is a guess, so it says nothing about agreement until it is confirmed.
  | { status: 'guess' }
  // Too sensitive to judge. Agreeing here could be read as permission.
  | { status: 'sideBySide' }

const sensitive: readonly QuestionId[] =
  ['habit.boundaries', 'habit.expectations', 'need.currentLoad', 'food.restrictions']

// Compares option IDs, and the user's own words only when they are equal apart from case.
export function compare(questionId: QuestionId, partner?: Compared, self?: Compared): Comparison {
  const theirs = partner && !isUnsure(partner.value) ? partner : null
  const own = self && !isUnsure(self.value) ? self : null
  if (!theirs && !own) return { status: 'empty' }
  if (!theirs) return { status: 'missing', side: 'partner' }
  if (!own) return { status: 'missing', side: 'self' }
  if (sensitive.includes(questionId)) return { status: 'sideBySide' }
  if (theirs.source === 'guess') return { status: 'guess' }

  const [left, right] = [parts(theirs.value), parts(own.value)]
  const options = left.options.filter(id => right.options.includes(id))
  const written = left.written.filter(text => includesText(right.written, text))
  if (!options.length && !written.length) return { status: 'difference' }
  const same = [left, right].every(side => side.options.every(id => options.includes(id))
    && side.written.every(text => includesText(written, text)))
  if (same) return { status: 'match' }
  return {
    status: 'overlap',
    shared: theirs.value.type === 'list'
      ? { type: 'list', entries: written }
      : { type: 'multi', options, ...(written.length ? { custom: written } : {}) },
  }
}

function isUnsure(value: AnswerValue) {
  return value.type === 'single' && value.option === 'notSure'
}

export function parts(value: AnswerValue): { options: string[]; written: string[] } {
  if (value.type === 'multi') return { options: value.options, written: value.custom ?? [] }
  if (value.type === 'list') return { options: [], written: value.entries }
  if (value.type === 'text') return { options: [], written: [value.text] }
  // Me asks for no dates, so none is ever paired.
  if (value.type === 'date' || value.type === 'dates') return { options: [], written: [] }
  return { options: value.option ? [value.option] : [], written: value.custom ? [value.custom] : [] }
}

function includesText(texts: string[], text: string) {
  return texts.some(other => other.toLowerCase() === text.toLowerCase())
}
