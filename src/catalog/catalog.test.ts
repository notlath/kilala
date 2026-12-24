import { expect, test } from 'vitest'
import { findQuestion, questions, sections } from '.'
import type { QuestionDefinition } from './types'
import { draftFrom, needsAsking, takesSource, validateDraft, type DraftValue } from './validate'

const underStress = findQuestion('need.underStress')
const draft = { value: { type: 'multi' as const, options: ['timeAlone'] }, source: 'confirmed' as const, note: '' }

test('question IDs are unique and no section exceeds eight questions', () => {
  expect(new Set(questions.map(question => question.id)).size).toBe(questions.length)
  expect(questions.filter(({ section }) => questions.filter(other => other.section === section).length > 8)).toEqual([])
})

test('sections have unique IDs and orders, and every one has questions', () => {
  expect(new Set(sections.map(section => section.id)).size).toBe(sections.length)
  expect(sections.map(section => section.order)).toEqual([...new Set(sections.map(section => section.order))].sort((a, b) => a - b))
  expect(sections.filter(({ id }) => !questions.some(question => question.section === id))).toEqual([])
})

test('option IDs are unique within each question', () => {
  const repeated = questions.filter(question => 'options' in question
    && new Set(question.options.map(option => option.id)).size !== question.options.length)
  expect(repeated).toEqual([])
})

test('need.underStress keeps the documented policy and six stable option IDs', () => {
  expect(underStress).toMatchObject({ type: 'multi', sourcePolicy: 'confirmFirst', factor: 3 })
  expect(underStress.options.map(option => option.id)).toEqual([
    'listen', 'practicalHelp', 'advice', 'timeAlone', 'comfort', 'distraction',
  ])
})

const caring = ['words', 'attention', 'help', 'touch', 'gifts', 'goals', 'hardTimes', 'activities']
const conflict = ['discussNow', 'needsTime', 'quiet', 'changesTopic']

test.each<[string, string, string, number | null, string[]?]>([
  ['basic.relationship', 'single', 'none', null, ['dating', 'engaged', 'married']],
  ['basic.duration', 'single', 'none', null, ['under6Months', 'months6To12', 'years1To3', 'years3To10', 'over10Years']],
  ['basic.distance', 'single', 'none', null, ['together', 'sameArea', 'longDistance']],
  ['basic.ageRange', 'single', 'none', null, ['age18To24', 'age25To34', 'age35To44', 'age45To54', 'age55Plus']],
  ['comm.social', 'single', 'act', 13, ['manyPeople', 'closePeople', 'alone', 'depends']],
  ['comm.plans', 'single', 'act', 11, ['planned', 'spontaneous', 'mix']],
  ['comm.directness', 'single', 'act', 8, ['direct', 'hints', 'waits', 'writes']],
  ['comm.preferredChannel', 'single', 'confirmFirst', 8, ['inPerson', 'call', 'text', 'noPreference']],
  ['comm.topics', 'list', 'act', 13],
  ['comm.uncomfortable', 'list', 'confirmFirst', 12],
  ['comm.goodNews', 'list', 'act', 7],
  ['need.asksForSupport', 'single', 'act', 3, ['direct', 'hints', 'quiet', 'doesNotAsk']],
  ['need.stressSigns', 'list', 'act', 4],
  ['need.currentLoad', 'multi', 'act', 4, ['work', 'family', 'money', 'change', 'nothingUnusual']],
  ['need.appreciated', 'list', 'confirmFirst', 5],
  ['need.caring', 'multi', 'confirmFirst', 9, caring],
  ['need.thanksFor', 'list', 'act', 6],
  ['habit.showsAffection', 'multi', 'act', 9, caring],
  ['habit.disagreement', 'single', 'act', 8, conflict],
  ['habit.myPart', 'single', 'none', 8, conflict],
  ['habit.afterConflict', 'single', 'confirmFirst', 12, ['closeness', 'spaceFirst', 'solution', 'notSure']],
  ['habit.talkTiming', 'single', 'confirmFirst', 8, ['immediately', 'later', 'planned', 'notSure']],
  ['habit.qualityTime', 'multi', 'confirmFirst', 9, ['conversation', 'activity', 'quiet', 'goingOut', 'withOthers']],
  ['habit.boundaries', 'list', 'confirmedOnly', null],
  ['habit.expectations', 'list', 'confirmedOnly', 2],
])('%s keeps its documented type, source policy, factor and options', (id, type, sourcePolicy, factor, optionIds) => {
  const question = questions.find(item => item.id === id)
  expect(question).toMatchObject({ type, sourcePolicy, factor })
  expect(question && 'options' in question ? question.options.map(option => option.id) : undefined).toEqual(optionIds)
})

test('every choice question offers "Something else" except the age range', () => {
  expect(questions.filter(question => 'custom' in question && !question.custom).map(({ id }) => id)).toEqual(['basic.ageRange'])
})

test('sections follow QUESTIONNAIRE.md, and the guest’s own questions stay outside them', () => {
  expect([...sections].sort((a, b) => a.order - b.order).map(({ id }) => id)).toEqual([
    'basics', 'communication', 'food', 'entertainment', 'lifestyle', 'gifts', 'needs', 'habits', 'dates',
  ])
  expect(questions.filter(({ section }) => !sections.some(({ id }) => id === section)).map(({ id }) => id)).toEqual(['learn.questions'])
})

test('only facts, questions about the user and the guest’s own questions cannot be asked', () => {
  expect(questions.filter(question => !takesSource(question, 'partner')).map(({ id }) => id)).toEqual([
    'basic.relationship', 'basic.duration', 'basic.distance', 'basic.ageRange', 'habit.myPart',
    'date.birthday', 'date.anniversary', 'date.other', 'learn.questions',
  ])
  expect(questions.filter(question => takesSource(question, 'self'))).toEqual([])
})

test('an observed boundary still needs asking, and an observed preference does not', () => {
  const boundaries = findQuestion('habit.boundaries')
  expect((['confirmed', 'observed', 'guess'] as const).map(source => needsAsking(boundaries, source))).toEqual([false, true, true])
  expect((['confirmed', 'observed', 'guess'] as const).map(source => needsAsking(underStress, source))).toEqual([false, false, true])
})

test('the hard-day question stays first, and profile and astrology fields are not questions', () => {
  expect(questions[0].id).toBe('need.underStress')
  expect(questions.filter(({ id }) => ['basic.nickname', 'basic.pronoun', 'basic.zodiacOptIn'].includes(id))).toEqual([])
})

test('a complete draft is normalized to catalog order with a trimmed note', () => {
  expect(validateDraft(underStress, 'partner', {
    value: { type: 'multi', options: ['timeAlone', 'listen', 'timeAlone'] },
    source: 'observed',
    note: '  After exams ',
  })).toEqual({
    valid: true,
    content: { value: { type: 'multi', options: ['listen', 'timeAlone'] }, source: 'observed', note: 'After exams' },
  })
})

test.each([
  ['no value', { ...draft, value: null }, ['value-required']],
  ['no selected option', { ...draft, value: { type: 'multi' as const, options: [] } }, ['value-required']],
  ['display text instead of an ID', { ...draft, value: { type: 'multi' as const, options: ['Time alone first'] } }, ['value-unknown']],
  ['no source', { ...draft, source: null }, ['source-required']],
  ['a note over 280 characters', { ...draft, note: 'x'.repeat(281) }, ['note-too-long']],
  ['nothing filled in', { value: null, source: null, note: '' }, ['value-required', 'source-required']],
])('rejects a draft with %s', (_, invalid, issues) => {
  expect(validateDraft(underStress, 'partner', invalid)).toEqual({ valid: false, issues })
})

test('self-reports and factual questions take no partner source', () => {
  expect(validateDraft(underStress, 'self', { ...draft, source: null }).valid).toBe(true)
  expect(validateDraft(underStress, 'self', draft)).toEqual({ valid: false, issues: ['source-not-applicable'] })
  expect(validateDraft({ ...underStress, sourcePolicy: 'none' }, 'partner', draft))
    .toEqual({ valid: false, issues: ['source-not-applicable'] })
})

const base = { id: 'fixture', section: 'needs', sourcePolicy: 'none', factor: null, title: 'section.needs', ask: 'section.needs' } as const
const options = [{ id: 'a', label: 'section.needs' }, { id: 'b', label: 'section.needs' }] as const
const single: QuestionDefinition = { ...base, type: 'single', options, custom: true }
const multi: QuestionDefinition = { ...base, type: 'multi', options, custom: true }
const text: QuestionDefinition = { ...base, type: 'text' }
const list: QuestionDefinition = { ...base, type: 'list' }
const date: QuestionDefinition = { ...base, type: 'date' }
const check = (question: QuestionDefinition, value: DraftValue) => {
  const result = validateDraft(question, 'partner', { value, source: null, note: '' })
  return result.valid ? result.content.value : result.issues
}
const dates: QuestionDefinition = { ...base, type: 'dates' }
const named = (label: string, month: string, dayOfMonth: string, year = '') => ({ label, month, day: dayOfMonth, year })
const day = (month: string, dayOfMonth: string, year = ''): DraftValue => ({ type: 'date', month, day: dayOfMonth, year })

test.each<[string, QuestionDefinition, DraftValue, unknown]>([
  ['one option', single, { type: 'single', option: 'b' }, { type: 'single', option: 'b' }],
  ['a custom choice kept apart from option IDs', single, { type: 'single', option: null, custom: ' {nickname} a ' }, { type: 'single', option: null, custom: '{nickname} a' }],
  ['options with custom entries', multi, { type: 'multi', options: ['b', 'a'], custom: ['Karaoke', '', 'a'] }, { type: 'multi', options: ['a', 'b'], custom: ['Karaoke', 'a'] }],
  ['custom entries alone', multi, { type: 'multi', options: [], custom: ['Karaoke'] }, { type: 'multi', options: [], custom: ['Karaoke'] }],
  ['280 characters of text', text, { type: 'text', text: 'x'.repeat(280) }, { type: 'text', text: 'x'.repeat(280) }],
  ['20 entries of 60 characters', list, { type: 'list', entries: Array.from({ length: 20 }, (_, index) => String(index).padStart(60, 'x')) }, { type: 'list', entries: Array.from({ length: 20 }, (_, index) => String(index).padStart(60, 'x')) }],
  ['a list without blank or repeated entries', list, { type: 'list', entries: [' Tea ', '', 'Tea', 'tea'] }, { type: 'list', entries: ['Tea', 'tea'] }],
  ['a date without a year', date, day('12', '5'), { type: 'date', month: 12, day: 5, year: null }],
  ['a leap day without a year', date, day('2', '29'), { type: 'date', month: 2, day: 29, year: null }],
  ['a leap day in a leap year', date, day('2', '29', '2000'), { type: 'date', month: 2, day: 29, year: 2000 }],
  ['named dates without the blank rows', dates, { type: 'dates', entries: [named(' First trip ', '2', '29'), named('', '', '')] }, { type: 'dates', entries: [{ label: 'First trip', month: 2, day: 29, year: null }] }],
  ['10 named dates', dates, { type: 'dates', entries: Array.from({ length: 10 }, () => named('Trip', '2', '29', '2024')) }, { type: 'dates', entries: Array.from({ length: 10 }, () => ({ label: 'Trip', month: 2, day: 29, year: 2024 })) }],
])('accepts %s', (_, question, value, expected) => {
  expect(check(question, value)).toEqual(expected)
})

test.each<[string, QuestionDefinition, DraftValue, string[]]>([
  ['an unselected single choice', single, { type: 'single', option: null }, ['value-required']],
  ['a blank custom choice', single, { type: 'single', option: null, custom: '  ' }, ['value-required']],
  ['an unknown single option', single, { type: 'single', option: 'Something' }, ['value-unknown']],
  ['a long custom choice', single, { type: 'single', option: null, custom: 'x'.repeat(281) }, ['text-too-long']],
  ['a custom choice the question does not offer', { ...single, custom: false }, { type: 'single', option: null, custom: 'x' }, ['value-unknown']],
  ['custom entries the question does not offer', { ...multi, custom: false }, { type: 'multi', options: ['a'], custom: ['x'] }, ['value-unknown']],
  ['a long custom entry', multi, { type: 'multi', options: ['a'], custom: ['x'.repeat(61)] }, ['entry-too-long']],
  ['a value of another type', text, { type: 'list', entries: ['x'] }, ['value-unknown']],
  ['blank text', text, { type: 'text', text: ' ' }, ['value-required']],
  ['281 characters of text', text, { type: 'text', text: 'x'.repeat(281) }, ['text-too-long']],
  ['a blank list', list, { type: 'list', entries: ['', ' '] }, ['value-required']],
  ['21 entries', list, { type: 'list', entries: Array.from({ length: 21 }, (_, index) => String(index)) }, ['too-many-entries']],
  ['an entry of 61 characters', list, { type: 'list', entries: ['x'.repeat(61)] }, ['entry-too-long']],
  ['no date', date, day('', ''), ['value-required']],
  ['a month without a day', date, day('2', ''), ['date-invalid']],
  ['February 30', date, day('2', '30'), ['date-invalid']],
  ['April 31', date, day('4', '31'), ['date-invalid']],
  ['month 13', date, day('13', '1'), ['date-invalid']],
  ['a day that is not a number', date, day('1', '1e1'), ['date-invalid']],
  ['a leap day in a common year', date, day('2', '29', '2023'), ['date-invalid']],
  ['a leap day in 1900', date, day('2', '29', '1900'), ['date-invalid']],
  ['a two-digit year', date, day('2', '28', '99'), ['year-invalid']],
  ['only blank named dates', dates, { type: 'dates', entries: [named(' ', '', '')] }, ['value-required']],
  ['a date without a name', dates, { type: 'dates', entries: [named('', '2', '28')] }, ['label-required']],
  ['a name without a date', dates, { type: 'dates', entries: [named('Trip', '', '')] }, ['date-invalid']],
  ['a named leap day in a common year', dates, { type: 'dates', entries: [named('Trip', '2', '29', '2023')] }, ['date-invalid']],
  ['a date name of 61 characters', dates, { type: 'dates', entries: [named('x'.repeat(61), '2', '28')] }, ['entry-too-long']],
  ['11 named dates', dates, { type: 'dates', entries: Array.from({ length: 11 }, () => named('Trip', '2', '28')) }, ['too-many-entries']],
])('rejects %s', (_, question, value, issues) => {
  expect(check(question, value)).toEqual(issues)
})

test('a question can limit which sources it accepts', () => {
  const wishes = findQuestion('gift.wishes')
  const save = (source: 'confirmed' | 'guess') =>
    validateDraft(wishes, 'partner', { value: { type: 'list', entries: ['Film camera'] }, source, note: '' })
  expect(save('confirmed').valid).toBe(true)
  expect(save('guess')).toEqual({ valid: false, issues: ['source-not-accepted'] })
})

test('named dates survive a round trip through the form', () => {
  const content = { value: { type: 'dates' as const, entries: [{ label: 'Trip', month: 2, day: 29, year: null }] }, source: null, note: '' }
  expect(validateDraft(dates, 'partner', draftFrom(content))).toEqual({ valid: true, content })
})

test('single, multi, list and date each have a real question', () => {
  expect(questions.map(question => question.type)).toEqual(expect.arrayContaining(['single', 'multi', 'list', 'date', 'dates']))
})

test('need.underStress stays the first question in the catalog', () => {
  expect(questions[0].id).toBe('need.underStress')
})

test.each<[string, string, string, string, number, boolean, readonly string[] | undefined, readonly string[] | undefined]>([
  ['food.favorites', 'food', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['food.cuisines', 'food', 'multi', 'confirmFirst', 10, true, undefined, ['filipino', 'japanese', 'korean', 'chinese', 'italian', 'american', 'thai', 'mexican']],
  ['food.restaurants', 'food', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['food.dislikes', 'food', 'list', 'confirmFirst', 10, false, undefined, undefined],
  ['food.restrictions', 'food', 'list', 'confirmedOnly', 10, false, ['confirmed'], undefined],
  ['food.dining', 'food', 'multi', 'confirmFirst', 10, true, undefined, ['homeCooked', 'casual', 'fineDining', 'streetFood', 'cafe', 'delivery']],
  ['ent.movies', 'entertainment', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['ent.genres', 'entertainment', 'multi', 'confirmFirst', 10, true, undefined, ['comedy', 'romance', 'drama', 'action', 'thriller', 'scifiFantasy', 'documentary', 'anime', 'horror']],
  ['ent.music', 'entertainment', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['ent.books', 'entertainment', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['ent.games', 'entertainment', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['life.hobbies', 'lifestyle', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['life.weekend', 'lifestyle', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['life.social', 'lifestyle', 'multi', 'confirmFirst', 10, true, undefined, ['oneOnOne', 'smallGroup', 'largeGathering', 'familyEvents', 'onlineFriends']],
  ['life.travel', 'lifestyle', 'multi', 'confirmFirst', 10, true, undefined, ['beach', 'mountainsNature', 'cityTrips', 'foodTrips', 'dayTrips', 'stayHome']],
  ['life.places', 'lifestyle', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['life.wantToTry', 'lifestyle', 'list', 'confirmFirst', 11, true, undefined, undefined],
  ['gift.wishes', 'gifts', 'list', 'confirmedOnly', 2, false, ['confirmed'], undefined],
  ['gift.types', 'gifts', 'multi', 'confirmFirst', 10, true, undefined, ['practical', 'experiences', 'handmade', 'foodTreats', 'flowersPlants', 'books', 'sentimental', 'noGifts']],
  ['gift.flowers', 'gifts', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['gift.colors', 'gifts', 'list', 'confirmFirst', 10, true, undefined, undefined],
  ['gift.surprises', 'gifts', 'single', 'confirmFirst', 10, false, undefined, ['likesSurprises', 'smallOnly', 'knowPlan', 'notSure']],
])('defines %s with documented section, type, policy, factor and options', (id, section, type, sourcePolicy, factor, projectionCheck, acceptedSources, optionIds) => {
  const question = questions.find(item => item.id === id)
  expect(question).toBeDefined()
  expect(question).toMatchObject({ section, type, sourcePolicy, factor })
  expect(Boolean(question?.projectionCheck)).toBe(projectionCheck)
  expect(question?.sources).toEqual(acceptedSources)
  if (optionIds) {
    expect(question && 'options' in question ? question.options.map(option => option.id) : []).toEqual(optionIds)
    expect(question && 'custom' in question ? question.custom : false).toBe(true)
  }
})

test('food.restrictions accepts only confirmed answers and uses a restriction-specific note hint', () => {
  const restrictions = questions.find(item => item.id === 'food.restrictions')!
  expect(restrictions.noteHint).toBe('food.restrictions.noteHint')
  const checkSource = (source: 'confirmed' | 'observed' | 'guess') =>
    validateDraft(restrictions, 'partner', { value: { type: 'list', entries: ['Peanuts'] }, source, note: '' })
  expect(checkSource('confirmed').valid).toBe(true)
  expect(checkSource('observed')).toEqual({ valid: false, issues: ['source-not-accepted'] })
  expect(checkSource('guess')).toEqual({ valid: false, issues: ['source-not-accepted'] })
})

test('gift.types keeps structured option IDs separate from verbatim custom text', () => {
  const giftTypes = questions.find(item => item.id === 'gift.types')!
  expect(validateDraft(giftTypes, 'partner', {
    value: { type: 'multi', options: ['noGifts', 'books'], custom: ['Prefers no gifts', 'Vinyl records'] },
    source: 'confirmed',
    note: '',
  })).toEqual({
    valid: true,
    content: {
      value: { type: 'multi', options: ['books', 'noGifts'], custom: ['Prefers no gifts', 'Vinyl records'] },
      source: 'confirmed',
      note: '',
    },
  })
  expect(validateDraft(giftTypes, 'partner', {
    value: { type: 'multi', options: ['Prefers no gifts'] },
    source: 'confirmed',
    note: '',
  })).toEqual({ valid: false, issues: ['value-unknown'] })
})
