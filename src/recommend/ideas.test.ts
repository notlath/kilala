import { expect, test } from 'vitest'
import type { AnswerValue, QuestionId, Source } from '../catalog'
import { plan } from '../i18n/plan'
import type { Answer } from '../store/records'
import { emptyPlan, giftOccasion, recommend, unknownGift, uninterpreted } from '.'
import type { RecommendationContext } from './types'

const now = new Date(2026, 0, 15, 23, 30).getTime()
type Row = [QuestionId, AnswerValue, Source | null]

const list = (...entries: string[]): AnswerValue => ({ type: 'list', entries })
const multi = (...options: string[]): AnswerValue => ({ type: 'multi', options })
const single = (option: string): AnswerValue => ({ type: 'single', option })

function profile(...rows: Row[]): { flags: QuestionId[]; answers: Partial<Record<QuestionId, Answer>> } {
  const answers = rows.map(([questionId, value, source]): [QuestionId, Answer] =>
    [questionId, { profileId: 'partner-1', questionId, value, source, note: '', revision: 1, updatedAt: now }])
  return { flags: [], answers: Object.fromEntries(answers) }
}

function pick(category: 'dates' | 'gifts', rows: Row[], context: Partial<RecommendationContext> = {}) {
  return recommend(profile(...rows), { referenceDate: now, ...context }).filter(item => item.category === category)
}
const ids = (...args: Parameters<typeof pick>) => pick(...args).map(item => item.id)

const thai: Row = ['food.cuisines', multi('thai'), 'confirmed']
const beach: Row = ['life.travel', multi('beach'), 'confirmed']
const horror: Row = ['ent.genres', multi('horror'), 'confirmed']

test('a date idea lists the answer that matched it and keeps the food check', () => {
  expect(pick('dates', [thai])).toEqual([{
    id: 'date.thaiSpiceDinner',
    category: 'dates',
    kind: 'action',
    title: 'dateIdea.thaiSpiceDinner.title',
    body: 'dateIdea.thaiSpiceDinner.body',
    because: [{ questionId: 'food.cuisines', value: multi('thai'), source: 'confirmed' }],
    warnings: ['plan.foodCheck'],
  }])
})

test('typed text matches a tag only when it is equal, ignoring case', () => {
  expect(ids('dates', [['life.hobbies', list('POTTERY'), 'confirmed']])).toEqual(['date.creativeWorkshop'])
  expect(ids('dates', [['life.hobbies', list('pottery at home'), 'confirmed']])).toEqual([])
})

test.each<[string, string[], Source, boolean]>([
  ['a known food', ['Shrimp'], 'confirmed', false],
  ['a known cuisine and food', ['Korean', 'BEEF'], 'confirmed', false],
  ['a known food that is only a guess', ['Shrimp'], 'guess', true],
  ['a known food that was only observed', ['Shrimp'], 'observed', true],
  ['a sentence about a food in the idea', ['Allergic to peanuts'], 'confirmed', true],
  ['another form of a food in the idea', ['peanut'], 'confirmed', true],
  ['a known and an unknown entry', ['Shrimp', 'Allergic to peanuts'], 'confirmed', true],
  ['a food in no idea', ['Okra'], 'confirmed', true],
  ['a catalog word that is not a food', ['Horror'], 'confirmed', true],
])('the food check stays until every restriction is confirmed and understood: %s', (_name, entries, source, checked) => {
  const [item] = pick('dates', [thai, ['food.restrictions', list(...entries), source]])
  expect(item.id).toBe('date.thaiSpiceDinner')
  expect(item.warnings).toEqual(checked ? ['plan.foodCheck'] : [])
})

test.each<[RecommendationContext['budget'], string[]]>([
  [undefined, ['date.thaiSpiceDinner']],
  ['free', []],
  ['upTo500', []],
  ['500To2000', ['date.thaiSpiceDinner']],
  ['over2000', ['date.thaiSpiceDinner']],
])('budget %s is a ceiling', (budget, expected) => {
  expect(ids('dates', [thai], { budget })).toEqual(expected)
})

test.each<[RecommendationContext['time'], string[]]>([
  [undefined, ['date.sunsetBeachPicnic', 'date.beachDayGetaway']],
  ['oneHour', []],
  ['halfDay', ['date.sunsetBeachPicnic']],
  ['fullDay', ['date.sunsetBeachPicnic', 'date.beachDayGetaway']],
])('time %s is the time available', (time, expected) => {
  expect(ids('dates', [beach], { time })).toEqual(expected)
})

test('long distance keeps only remote ideas', () => {
  const italian: Row = ['food.cuisines', multi('italian'), 'confirmed']
  expect(ids('dates', [italian])).toEqual(['date.remoteCookAlong', 'date.italianPastaEvening'])
  expect(ids('dates', [italian, ['basic.distance', single('longDistance'), null]])).toEqual(['date.remoteCookAlong'])
  expect(ids('dates', [italian, ['basic.distance', single('sameArea'), null]])).toHaveLength(2)
})

test.each<Row>([
  ['food.dislikes', list('PEANUTS'), 'guess'],
  ['food.restrictions', list('Shellfish'), 'confirmed'],
  ['comm.uncomfortable', list('Thai food'), 'observed'],
  ['habit.boundaries', list('thai'), 'guess'],
])('%s removes a matching idea whatever its source', (...limit) => {
  expect(ids('dates', [thai, limit])).toEqual([])
})

test('a score never brings back an excluded idea', () => {
  const liked: Row[] = [horror, ['ent.movies', list('horror', 'movies'), 'confirmed'], ['life.weekend', list('cinema'), 'confirmed']]
  expect(ids('dates', liked)[0]).toBe('date.homeMovieNight')
  const kept = ids('dates', [...liked, ['comm.uncomfortable', list('Horror'), 'guess']])
  expect(kept).not.toContain('date.homeMovieNight')
  expect(kept).not.toContain('date.cinemaAndMerienda')
})

test('someone who prefers knowing the plan gets no surprise idea', () => {
  const delivery: Row = ['food.dining', multi('delivery'), 'confirmed']
  expect(ids('dates', [delivery])).toContain('date.remoteSurpriseMeal')
  expect(ids('dates', [delivery, ['gift.surprises', single('knowPlan'), 'guess']])).not.toContain('date.remoteSurpriseMeal')
})

test('more matched answers rank higher and ties keep catalog order', () => {
  expect(ids('dates', [['food.cuisines', multi('thai'), 'confirmed'], ['food.dining', multi('casual'), 'confirmed']])).toEqual([
    'date.thaiSpiceDinner', 'date.casualJapaneseDinner', 'date.koreanGrillNight', 'date.chineseDimSumLunch',
    'date.mexicanTacoNight', 'date.americanDinerComfort', 'date.italianPastaEvening',
  ])
})

test('confirmed evidence comes before observed evidence', () => {
  const observed: Row = ['food.cuisines', multi('japanese'), 'observed']
  expect(ids('dates', [observed, beach])).toEqual([
    'date.sunsetBeachPicnic', 'date.beachDayGetaway', 'date.casualJapaneseDinner', 'date.remoteSurpriseMeal',
  ])
  expect(pick('dates', [observed])[0]).toMatchObject({ kind: 'action', warnings: ['recommendation.warning.observed', 'plan.foodCheck'] })
})

test('one guess behind many ideas becomes one question', () => {
  expect(pick('dates', [['food.dining', multi('casual'), 'guess']])).toEqual([{
    id: 'date.ask.food.dining',
    category: 'dates',
    kind: 'ask',
    title: 'plan.ask.title',
    prompt: 'food.dining.ask',
    because: [{ questionId: 'food.dining', value: multi('casual'), source: 'guess' }],
    warnings: ['recommendation.warning.guess'],
  }])
})

test.each<Source>(['confirmed', 'observed'])('a guess beside a match that is %s adds a reason and a caution, and removes nothing', source => {
  const [item] = pick('dates', [['food.cuisines', multi('thai'), source], ['food.dining', multi('casual'), 'guess']])
  expect(item).toMatchObject({
    id: 'date.thaiSpiceDinner',
    kind: 'action',
    because: [{ questionId: 'food.cuisines', source }, { questionId: 'food.dining', source: 'guess' }],
    warnings: ['recommendation.warning.guess', 'plan.foodCheck'],
  })
})

test('the strongest matched source ranks first, then the score', () => {
  // The picnic scores 4 from two observed answers and the dinner 3 from one confirmed answer.
  const seen: Row[] = [['life.travel', multi('beach'), 'observed'], ['life.weekend', list('beach', 'picnic'), 'observed']]
  expect(ids('dates', [...seen, thai])).toEqual(['date.thaiSpiceDinner', 'date.sunsetBeachPicnic', 'date.beachDayGetaway'])
  // Korean comes first in the catalog. A guess that also matches lifts Thai above it.
  const cuisines: Row = ['food.cuisines', multi('korean', 'thai'), 'confirmed']
  expect(ids('dates', [cuisines]).slice(0, 2)).toEqual(['date.koreanGrillNight', 'date.thaiSpiceDinner'])
  expect(ids('dates', [cuisines, ['food.favorites', list('Pad Thai'), 'guess']]).slice(0, 2)).toEqual(['date.thaiSpiceDinner', 'date.koreanGrillNight'])
})

test('no idea appears without a matched answer', () => {
  expect(ids('dates', [['food.favorites', list('Kare-kare'), 'confirmed'], ['comm.plans', single('planned'), 'confirmed']])).toEqual([])
})

test.each<Row>([
  ['comm.plans', single('planned'), 'guess'],
  ['gift.surprises', single('knowPlan'), 'confirmed'],
])('%s adds the plan reminder and its evidence to each date idea', (...row) => {
  const items = pick('dates', [beach, row])
  expect(items).toHaveLength(2)
  for (const item of items) {
    expect(item.kind).toBe('action')
    expect(item.warnings).toContain('plan.tellPlan')
    expect(item.because.map(reason => reason.questionId)).toEqual(['life.travel', row[0]])
  }
})

test('the source of a reminder is stated after the reminder, not after the matched answer', () => {
  expect(pick('dates', [thai, ['comm.plans', single('planned'), 'observed']])[0].warnings)
    .toEqual(['plan.foodCheck', 'plan.tellPlan', 'recommendation.warning.observed'])
})

test('a demanding period puts low-effort ideas first and explains why', () => {
  const cook: Row = ['food.dining', multi('homeCooked'), 'confirmed']
  const streetFood: Row = ['life.travel', multi('foodTrips'), 'observed']
  expect(ids('dates', [cook, streetFood])[0]).toBe('date.marketToKitchen')
  const [first, second] = pick('dates', [cook, streetFood, ['need.currentLoad', multi('work'), 'observed']])
  expect(first).toMatchObject({ id: 'date.streetFoodCrawl', kind: 'action' })
  expect(first.warnings).toContain('plan.lowEnergy')
  expect(first.because.map(reason => reason.questionId)).toEqual(['life.travel', 'need.currentLoad'])
  expect(second.id).toBe('date.thaiSpiceDinner')
  expect(ids('dates', [cook, streetFood, ['need.currentLoad', multi('nothingUnusual'), 'confirmed']])[0]).toBe('date.marketToKitchen')
})

test('something to try becomes a plan in the partner’s own words, or a question when guessed', () => {
  const want = (source: Source): Row => ['life.wantToTry', list('Freediving'), source]
  expect(pick('dates', [want('confirmed')])).toMatchObject([
    { id: 'date.novel.0', kind: 'action', title: 'plan.novel.title', values: { item: 'Freediving' } },
  ])
  expect(ids('dates', [want('guess')])).toEqual(['date.ask.life.wantToTry'])
  expect(ids('dates', [want('confirmed'), ['habit.boundaries', list('freediving'), 'confirmed']])).toEqual([])
  expect(ids('dates', [want('confirmed'), ['basic.distance', single('longDistance'), null]])).toEqual([])
})

const books: Row = ['gift.types', multi('books'), 'confirmed']
const anime: Row = ['ent.genres', multi('anime'), 'confirmed']
const wishes = (source: Source): Row => ['gift.wishes', list('Film camera', 'Rain boots'), source]
const noGifts = (source: Source): Row => ['gift.types', multi('books', 'noGifts'), source]
const birthday = (month: number, day: number): Row => ['date.birthday', { type: 'date', month, day, year: 1998 }, null]

test('a gift idea joins a kind of gift with an interest', () => {
  expect(pick('gifts', [books, anime])).toMatchObject([{
    id: 'gift.hardcoverCollectorBook',
    kind: 'action',
    because: [{ questionId: 'gift.types' }, { questionId: 'ent.genres' }],
    warnings: [],
  }])
  expect(ids('gifts', [books])).toEqual([])
  expect(ids('gifts', [anime])).toEqual([])
  expect(ids('gifts', [books, anime], { budget: '500To2000' })).toEqual([])
  expect(ids('gifts', [books, anime], { time: 'oneHour' })).toEqual(['gift.hardcoverCollectorBook'])
})

test.each<[string, Source, Source, 'action' | 'ask', string | null]>([
  ['a known type and interest', 'confirmed', 'observed', 'action', null],
  ['a guessed type', 'guess', 'confirmed', 'ask', 'gift.types.ask'],
  ['a guessed interest', 'confirmed', 'guess', 'ask', 'ent.genres.ask'],
])('a gift needs a type and an interest that are more than guesses: %s', (_name, type, interest, kind, prompt) => {
  const items = recommend(profile(['gift.types', multi('books'), type], ['ent.genres', multi('anime'), interest]), { referenceDate: now })
  expect(items.some(item => item.id === 'gift.hardcoverCollectorBook')).toBe(kind === 'action')
  if (prompt) expect(items.filter(item => item.kind === 'ask' && item.prompt === prompt)).toHaveLength(1)
})

test('a guessed interest beside a known one leaves the gift as an action with a caution', () => {
  const items = pick('gifts', [books, anime, ['life.hobbies', list('collecting'), 'guess']])
  expect(items[0]).toMatchObject({
    id: 'gift.hardcoverCollectorBook', kind: 'action', warnings: ['recommendation.warning.guess'],
  })
  expect(items.some(item => item.kind === 'ask')).toBe(false)
})

test('food gifts carry the food check and respect exclusions', () => {
  const treats: Row[] = [['gift.types', multi('foodTreats'), 'confirmed'], ['food.dining', multi('cafe'), 'confirmed']]
  const items = pick('gifts', treats)
  expect(items.map(item => item.id)).toEqual(['gift.localCoffeeBeans', 'gift.artisanPastryBox'])
  for (const item of items) expect(item.warnings).toEqual(['plan.foodCheck'])
  expect(ids('gifts', [...treats, ['food.restrictions', list('Nuts'), 'confirmed']])).toEqual(['gift.localCoffeeBeans'])
})

test('confirmed wishes come first', () => {
  const items = pick('gifts', [books, anime, wishes('confirmed')])
  expect(items.map(item => item.id)).toEqual(['gift.wish.0', 'gift.wish.1', 'gift.hardcoverCollectorBook'])
  expect(items[0]).toMatchObject({ kind: 'action', title: 'plan.wish.title', values: { item: 'Film camera' } })
})

test.each<Source>(['observed', 'guess'])('a wish with the source %s only asks and never says they told you', source => {
  const items = pick('gifts', [wishes(source)])
  expect(items.map(item => item.id)).toEqual(['gift.ask.gift.wishes'])
  expect(items[0]).toMatchObject({ kind: 'ask', title: 'plan.ask.title', prompt: 'gift.wishes.ask' })
})

test.each<Source>(['confirmed', 'observed'])('no gifts, %s, removes every other gift rule', source => {
  const items = pick('gifts', [noGifts(source), anime, wishes('confirmed'), ['gift.flowers', list('Tulips'), 'confirmed'], birthday(1, 20)])
  expect(items.map(item => item.id)).toEqual(['gift.noGifts'])
  expect(items[0].kind).toBe('action')
})

test('guessed no gifts asks first and pushes no gift', () => {
  const items = pick('gifts', [noGifts('guess'), anime, wishes('confirmed'), birthday(1, 20)])
  expect(items.map(item => item.id)).toEqual(['gift.ask.gift.types'])
  expect(items[0]).toMatchObject({ kind: 'ask', prompt: 'gift.types.ask' })
})

test('favorite flowers need more than a guess and respect a limit on flowers', () => {
  const flowers = (source: Source): Row => ['gift.flowers', list('Tulips', 'Sampaguita'), source]
  expect(ids('gifts', [flowers('observed')])).toEqual(['gift.flowers.0', 'gift.flowers.1'])
  expect(ids('gifts', [flowers('guess')])).toEqual(['gift.ask.gift.flowers'])
  expect(ids('gifts', [flowers('confirmed'), ['food.dislikes', list('tulips'), 'guess']])).toEqual(['gift.flowers.1'])
  expect(ids('gifts', [flowers('confirmed'), ['habit.boundaries', list('Flowers'), 'confirmed']])).toEqual([])
})

test('a guess shared by dates and gifts is asked once', () => {
  const items = recommend(profile(books, ['ent.genres', multi('anime'), 'guess']), { referenceDate: now })
  expect(items.filter(item => item.category !== 'discovery').map(item => item.id)).toEqual(['date.ask.ent.genres'])
})

test.each<[string, QuestionId[], string[]]>([
  ['without flags, ideas ask', [], ['date.ask.food.dining', 'date.ask.life.wantToTry', 'gift.ask.gift.flowers', 'gift.ask.gift.wishes']],
  ['with flags, the ask-list asks', ['food.dining', 'gift.wishes'],
    ['ask.flagged.food.dining', 'ask.flagged.gift.wishes', 'date.ask.life.wantToTry', 'gift.ask.gift.flowers']],
])('ideas and discovery never ask the same question twice: %s', (_name, flags, expected) => {
  const items = recommend({
    ...profile(
      ['food.dining', multi('casual'), 'guess'], ['life.wantToTry', list('Freediving'), 'guess'],
      wishes('guess'), ['gift.flowers', list('Tulips'), 'guess'],
    ),
    flags,
  }, { referenceDate: now })
  const asks = items.filter(item => item.kind === 'ask')
  expect(asks.filter(item => item.because.length).map(item => item.id).sort()).toEqual(expected)
  expect(new Set(asks.map(item => item.prompt)).size).toBe(asks.length)
})

test('without gift answers there is one general question and no invented reason', () => {
  expect(unknownGift(profile(anime))).toEqual({ id: 'gift.unknown', title: 'plan.unknown.title', prompt: 'plan.unknown.prompt' })
  expect(unknownGift(profile(['gift.colors', list('Green'), 'guess']))).toBeNull()
  expect(ids('gifts', [anime])).toEqual([])
})

test.each<[string, Row, number | null]>([
  ['today', birthday(1, 15), 0],
  ['yesterday', birthday(1, 14), null],
  ['day 30', birthday(2, 14), 30],
  ['day 31', birthday(2, 15), null],
  ['29 February in a normal year', birthday(2, 29), null],
  ['the anniversary', ['date.anniversary', { type: 'date', month: 1, day: 16, year: 2020 }, null], 1],
])('an occasion counts from today to 30 days ahead: %s', (_name, row, days) => {
  expect(giftOccasion(profile(row), now)?.days ?? null).toBe(days)
})

test('an occasion is found across a year end and on 28 February for a leap day', () => {
  expect(giftOccasion(profile(birthday(1, 5)), new Date(2026, 11, 24).getTime())?.days).toBe(12)
  expect(giftOccasion(profile(birthday(2, 29)), new Date(2027, 1, 1).getTime())).toMatchObject({ on: new Date(2027, 1, 28), days: 27 })
})

test('the nearest occasion is named, and it orders gifts first without choosing any', () => {
  const trip: Row = ['date.other', { type: 'dates', entries: [
    { label: 'Graduation', month: 6, day: 1, year: null }, { label: 'First trip', month: 1, day: 18, year: null },
  ] }, null]
  expect(giftOccasion(profile(birthday(2, 1), trip), now)).toEqual({
    questionId: 'date.other', label: 'First trip', on: new Date(2026, 0, 18), days: 3,
  })
  const order = (...rows: Row[]) => [...new Set(recommend(profile(books, anime, ['comm.directness', single('hints'), 'confirmed'], ...rows), { referenceDate: now })
    .map(item => item.category))]
  expect(order()).toEqual(['communication', 'dates', 'gifts', 'discovery'])
  expect(order(trip)).toEqual(['gifts', 'communication', 'dates', 'discovery'])
  expect(pick('gifts', [books, anime, trip])).toEqual(pick('gifts', [books, anime]))
  expect(giftOccasion(profile(trip, noGifts('guess')), now)).toBeNull()
})

test('an empty plan names every filter and answer that removed a match', () => {
  const collecting: Row = ['life.hobbies', list('collecting'), 'confirmed']
  const rows: Row[] = [thai, books, collecting, ['basic.distance', single('longDistance'), null], ['food.dislikes', list('Peanuts'), 'guess']]
  expect(emptyPlan(profile(...rows), { referenceDate: now, budget: 'free' })).toEqual({
    dates: ['budget', 'basic.distance', 'food.dislikes'], gifts: ['budget'],
  })
  expect(emptyPlan(profile(thai), { referenceDate: now })).toEqual({ dates: [], gifts: [] })
  expect(emptyPlan(profile(), { referenceDate: now, budget: 'free' })).toEqual({ dates: [], gifts: [] })
})

test('typed text that matches nothing is listed, and matched text is not', () => {
  expect(uninterpreted(profile(
    ['food.dislikes', list('Okra', 'PORK'), 'guess'],
    ['habit.boundaries', list('No surprise visits'), 'confirmed'],
    ['life.hobbies', list('Pottery', 'Birdwatching'), 'confirmed'],
    ['food.cuisines', { type: 'multi', options: ['thai'], custom: ['Lebanese'] }, 'confirmed'],
    ['life.wantToTry', list('Freediving'), 'confirmed'],
  ))).toEqual([
    { questionId: 'food.dislikes', entries: ['Okra'] },
    { questionId: 'habit.boundaries', entries: ['No surprise visits'] },
    { questionId: 'food.cuisines', entries: ['Lebanese'] },
    { questionId: 'life.hobbies', entries: ['Birdwatching'] },
  ])
})

test('the same input gives the same output', () => {
  const rows: Row[] = [thai, beach, horror, ['food.dining', multi('casual'), 'guess']]
  expect(pick('dates', rows)).toEqual(pick('dates', rows))
})

test('plan texts avoid forbidden claim words in both languages', () => {
  const forbidden = /\b(will|guarantee|always|never|type|style|sigurado|garantiya|palagi|laging|hinding-hindi)\b/i
  for (const text of [...Object.values(plan.en), ...Object.values(plan.fil)]) expect(text).not.toMatch(forbidden)
})
