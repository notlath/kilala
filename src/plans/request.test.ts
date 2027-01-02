import { expect, test } from 'vitest'
import type { AnswerValue, QuestionId, Source } from '../catalog'
import type { Locale, Pronouns } from '../i18n'
import { recommend } from '../recommend'
import type { Answer } from '../store/records'
import { planRequest } from './request'

const now = Date.UTC(2026, 0, 15)
type Row = [QuestionId, AnswerValue, Source | null, note?: string]

const list = (...entries: string[]): AnswerValue => ({ type: 'list', entries })
const multi = (options: string[], ...custom: string[]): AnswerValue => ({ type: 'multi', options, custom })
const single = (option: string): AnswerValue => ({ type: 'single', option })

function guest(rows: Row[], nickname = 'Zephyrine', pronouns: Pronouns = 'she') {
  const answers = rows.map(([questionId, value, source, note = '']): [QuestionId, Answer] =>
    [questionId, { profileId: 'partner-1', questionId, value, source, note, revision: 1, updatedAt: now }])
  return {
    partner: { id: 'partner-1', role: 'partner' as const, nickname, pronouns },
    answers: Object.fromEntries(answers) as Partial<Record<QuestionId, Answer>>,
    flags: [],
  }
}

// Asks for a plan the way a caller does: from a suggestion the rules returned.
function request(id: string, rows: Row[], { language = 'en', nickname, pronouns }:
  { language?: Locale; nickname?: string; pronouns?: Pronouns } = {}) {
  const person = guest(rows, nickname, pronouns)
  const item = recommend(person, { referenceDate: now }).find(candidate => candidate.id === id)
  if (!item) throw new Error(`The rules did not return ${id}`)
  return planRequest(item, person, language)
}

const thai: Row = ['food.cuisines', multi(['thai']), 'confirmed']
const pottery: Row = ['life.hobbies', list('Pottery'), 'confirmed']
const beefFree: Row = ['food.restrictions', list('Beef'), 'confirmed']

test('a food idea sends the idea, the language, the matched answer, restrictions and confirmed dislikes', () => {
  expect(request('date.thaiSpiceDinner', [thai, beefFree, ['food.dislikes', list('Okra'), 'confirmed']])).toEqual({
    language: 'en',
    idea: {
      title: 'Try a Thai dinner spot together',
      body: 'Share a noodle dish, curry, or fresh salad at a local Thai restaurant. Check spice preferences before ordering.',
      budget: '500To2000',
      time: 'oneHour',
      setting: 'outside',
    },
    answers: [
      { questionId: 'food.cuisines', entries: ['Thai'] },
      { questionId: 'food.restrictions', entries: ['Beef'] },
      { questionId: 'food.dislikes', entries: ['Okra'] },
    ],
  })
})

test('a Taglish request carries the Taglish idea and labels', () => {
  const sent = request('date.thaiSpiceDinner', [['food.dining', multi(['casual']), 'confirmed']], { language: 'fil' })
  expect(sent).toMatchObject({
    language: 'fil',
    idea: { title: 'Sumubok ng Thai restaurant nang magkasama' },
    answers: [{ questionId: 'food.dining', entries: ['Casual na restaurant'] }],
  })
})

test('an idea that is not food related sends no food answer, even one that matched', () => {
  const rows: Row[] = [['life.hobbies', list('Crafts'), 'confirmed'], ['food.favorites', list('Cooking'), 'confirmed'], beefFree, ['food.dislikes', list('Okra'), 'confirmed']]
  expect(request('date.remoteOnlineClass', rows)?.answers).toEqual([{ questionId: 'life.hobbies', entries: ['Crafts'] }])
})

// Every private kind of detail at once. An exact match means nothing else can slip in unnoticed.
const secrets: Row[] = [
  ['habit.boundaries', list('SECRET-boundary'), 'confirmed'],
  ['comm.uncomfortable', list('SECRET-topic'), 'confirmed'],
  ['need.underStress', multi(['timeAlone'], 'SECRET-stress'), 'confirmed'],
  ['need.stressSigns', list('SECRET-sign'), 'confirmed'],
  // These two reach the reasons of a date idea without matching it.
  ['need.currentLoad', multi(['work'], 'SECRET-load'), 'confirmed'],
  ['comm.plans', single('planned'), 'confirmed'],
  // Both match the idea, but the partner did not say them.
  ['life.travel', multi(['foodTrips'], 'SECRET-guess'), 'guess'],
  ['food.dining', multi(['casual'], 'SECRET-observation'), 'observed'],
  ['food.dislikes', list('SECRET-dislike'), 'observed'],
]

test('private details stay out of the request, although the rules used some of them', () => {
  const rows: Row[] = [[thai[0], thai[1], thai[2], 'SECRET-note'], ...secrets]
  const person = guest(rows)
  const item = recommend(person, { referenceDate: now }).find(({ id }) => id === 'date.thaiSpiceDinner')
  expect(item?.because.map(({ questionId }) => questionId))
    .toEqual(['food.cuisines', 'food.dining', 'life.travel', 'comm.plans', 'need.currentLoad'])
  const sent = request('date.thaiSpiceDinner', rows)
  expect(sent?.answers).toEqual([{ questionId: 'food.cuisines', entries: ['Thai'] }])
  expect(JSON.stringify(sent)).not.toMatch(/SECRET|Zephyrine/i)
})

test('private details stay out of a request that is not about food', () => {
  const sent = request('date.creativeWorkshop', [pottery, ...secrets])
  expect(sent?.answers).toEqual([{ questionId: 'life.hobbies', entries: ['Pottery'] }])
  expect(JSON.stringify(sent)).not.toMatch(/SECRET|Zephyrine/i)
})

test.each<[Source, string[]]>([
  ['confirmed', ['Thai', 'Casual restaurant']],
  ['observed', ['Thai']],
  ['guess', ['Thai']],
])('a second matched answer that is %s sends only what the partner said', (source, expected) => {
  const sent = request('date.thaiSpiceDinner', [thai, ['food.dining', multi(['casual']), source]])
  expect(sent?.answers.flatMap(({ entries }) => entries)).toEqual(expected)
})

test('an idea that rests only on observations still gives a request, without them', () => {
  expect(request('date.creativeWorkshop', [['life.hobbies', list('Pottery'), 'observed']])?.answers).toEqual([])
})

test.each(['en', 'fil'] as const)('the nickname and pronouns are not in the request in %s, even where the idea names the partner', language => {
  const rows: Row[] = [['ent.genres', multi(['horror']), 'confirmed']]
  const sent = (['she', 'he', 'they'] as const).map(pronouns => request('date.homeMovieNight', rows, { language, pronouns }))
  expect(sent[0]?.idea.body).toContain(language === 'en' ? 'let your partner pick' : 'hayaan si partner mo na pumili')
  expect(JSON.stringify(sent)).not.toContain('Zephyrine')
  expect(sent[1]).toEqual(sent[0])
  expect(sent[2]).toEqual(sent[0])
})

test('a typed entry that contains the nickname is held back, in any case', () => {
  const rows: Row[] = [
    ['food.cuisines', multi(['thai'], 'ZEPHYRINE’s curry'), 'confirmed'],
    ['food.favorites', list('Pad thai', 'Soup by zephyrine'), 'confirmed'],
    ['food.dislikes', list('Zephyrine salad'), 'confirmed'],
  ]
  expect(request('date.thaiSpiceDinner', rows)?.answers).toEqual([
    { questionId: 'food.favorites', entries: ['Pad thai'] },
    { questionId: 'food.cuisines', entries: ['Thai'] },
  ])
})

// The same letter can be one character or a plain letter and a separate accent, depending on the keyboard.
test.each([
  ['José', 'JOSE\u0301 mug'],
  ['Jose\u0301', 'Jos\u00e9 mug'],
  ['Ni\u00f1o', 'Mug ni Nin\u0303o'],
  ['Nin\u0303o', 'Mug ni NI\u00d1O'],
  ['Jose', 'Jose\u0301 mug'],
  ['José', 'Mug by Jose'], ['Niño', 'Nino mug'], ['Ann-Marie', 'Ann Marie mug'],
  ['Mary Jane', 'MaryJane mug'], ["O'Neil", 'O’Neil mug'], ['Dangelo', 'D’Angelo mug'],
  ['J.R.', 'JR mug'], ['JR', 'J.R. mug'],
  ['---', 'Mug by ---'],
])('the nickname %s is recognized in %s, despite accents or separators', (nickname, entry) => {
  const rows: Row[] = [['life.hobbies', list('Pottery', entry), 'confirmed']]
  expect(request('date.creativeWorkshop', rows, { nickname })?.answers).toEqual([{ questionId: 'life.hobbies', entries: ['Pottery'] }])
})

test('a food idea gives no request when a restriction would be held back', () => {
  const restricted: Row = ['food.restrictions', list('Beef', 'Zephyrine’s allergy'), 'confirmed']
  expect(request('date.thaiSpiceDinner', [thai, restricted])).toBeNull()
  expect(request('date.creativeWorkshop', [pottery, restricted])).not.toBeNull()
})

test.each<[string, Row[]]>([
  ['date.ask.food.cuisines', [['food.cuisines', multi(['thai']), 'guess']]],
  ['date.novel.0', [['life.wantToTry', list('Freediving'), 'confirmed']]],
  ['gift.hardcoverCollectorBook', [['gift.types', multi(['books']), 'confirmed'], ['ent.genres', multi(['anime']), 'confirmed']]],
  ['gift.wish.0', [['gift.wishes', list('Film camera'), 'confirmed']]],
])('%s gives no request', (id, rows) => {
  expect(request(id, rows)).toBeNull()
})

test('a food idea gives no request when a restriction is not recognized, in either language', () => {
  for (const entry of ['Halal only', 'Bawal ang maanghang']) {
    const restricted: Row = ['food.restrictions', list('Beef', entry), 'confirmed']
    expect(request('date.thaiSpiceDinner', [thai, restricted])).toBeNull()
    expect(request('date.creativeWorkshop', [pottery, restricted])).not.toBeNull()
  }
})

// The catalog lists shellfish, peanuts and fish sauce for this idea. The rules compare whole words, so they still return it.
test.each(['Shrimp', 'Hipon', 'Seafood', 'Mani', 'Patis'])('an idea known for a food gets no request when the partner avoids %s', entry => {
  expect(request('date.thaiSpiceDinner', [thai, ['food.restrictions', list(entry), 'confirmed']])).toBeNull()
})

test('a favorite that a restriction or a dislike rules out is not sent', () => {
  const favorites: Row = ['food.favorites', list('Adobo', 'Sinigang', 'Kare-kare', 'Lumpia'), 'confirmed']
  const limited: Row[] = [['food.restrictions', list('Peanuts'), 'confirmed'], ['food.dislikes', list('Lumpia'), 'guess']]
  expect(request('date.homeCookedFilipino', [favorites, ...limited])?.answers).toEqual([
    { questionId: 'food.favorites', entries: ['Adobo', 'Sinigang'] },
    { questionId: 'food.restrictions', entries: ['Peanuts'] },
  ])
})

test('a dish in the idea title or body can rule out a plan even when the listed foods pass', () => {
  const eggs: Row = ['food.restrictions', list('Egg'), 'confirmed']
  const gluten: Row = ['food.restrictions', list('Gluten'), 'confirmed']
  // Ramen in the title and noodles in the body.
  expect(request('date.casualJapaneseDinner', [['food.cuisines', multi(['japanese']), 'confirmed'], eggs], { language: 'fil' })).toBeNull()
  expect(request('date.thaiSpiceDinner', [thai, gluten])).toBeNull()
})

test('Cooking still matches the non-food online class without sharing food answers', () => {
  const sent = request('date.remoteOnlineClass', [
    ['life.hobbies', list('Cooking'), 'confirmed'],
    ['food.restrictions', list('Peanuts'), 'confirmed'],
    ['food.dislikes', list('Okra'), 'confirmed'],
  ])
  expect(sent?.answers).toEqual([{ questionId: 'life.hobbies', entries: ['Cooking'] }])
})
