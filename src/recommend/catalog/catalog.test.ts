import { expect, test } from 'vitest'
import { findQuestion, questions } from '../../catalog'
import { dateIdeaMessages } from '../../i18n/dateIdeas'
import { giftIdeaMessages } from '../../i18n/giftIdeas'
import { mayContain } from '../../plans/food'
import { dateIdeas, giftIdeas } from '.'
import { budgetBands, timeBands } from './types'

const allItems = [...dateIdeas, ...giftIdeas]

test('catalog sizes match the planning range with unique IDs', () => {
  expect(dateIdeas.length).toBeGreaterThanOrEqual(38)
  expect(dateIdeas.length).toBeLessThanOrEqual(45)
  expect(giftIdeas.length).toBeGreaterThanOrEqual(23)
  expect(giftIdeas.length).toBeLessThanOrEqual(28)
  expect(new Set(allItems.map(item => item.id)).size).toBe(allItems.length)
})

test('every catalog tag references a real question option or a non-empty lower-case plain tag', () => {
  const invalid = allItems.flatMap(item => item.tags.flatMap(tag => {
    if ('optionId' in tag) {
      const question = questions.find(candidate => candidate.id === tag.questionId)
      const valid = question && 'options' in question && question.options.some(option => option.id === tag.optionId)
      return valid ? [] : [`${item.id}: ${tag.questionId}.${tag.optionId}`]
    }
    const valid = tag.tag.length > 0 && tag.tag === tag.tag.toLowerCase() && tag.tag.trim() === tag.tag
    return valid ? [] : [`${item.id}: ${tag.tag}`]
  }))
  expect(invalid).toEqual([])
  expect(allItems.filter(item => item.tags.length === 0)).toEqual([])
})

test('exclusion fields use valid cuisines and lower-case food or activity tags', () => {
  const cuisines = new Set(findQuestion('food.cuisines').options.map(option => option.id))
  const invalid = allItems.flatMap(item => [
    ...(item.cuisines ?? []).filter(id => !cuisines.has(id)).map(id => `${item.id}: cuisine ${id}`),
    ...(item.foods ?? []).filter(entry => !entry || entry !== entry.toLowerCase() || entry.trim() !== entry)
      .map(entry => `${item.id}: food ${entry}`),
    ...(item.activities ?? []).filter(entry => !entry || entry !== entry.toLowerCase() || entry.trim() !== entry)
      .map(entry => `${item.id}: activity ${entry}`),
  ])
  expect(invalid).toEqual([])
})

test.each(budgetBands)('budget band %s has several date and gift ideas', band => {
  expect(dateIdeas.filter(item => item.budget === band).length).toBeGreaterThanOrEqual(4)
  expect(giftIdeas.filter(item => item.budget === band).length).toBeGreaterThanOrEqual(4)
})

test.each(timeBands)('time band %s has several date ideas', band => {
  expect(dateIdeas.filter(item => item.time === band).length).toBeGreaterThanOrEqual(6)
})

test('remote dates cover multiple budgets and times with at least 8 ideas', () => {
  const remote = dateIdeas.filter(item => item.setting === 'remote')
  expect(remote.length).toBeGreaterThanOrEqual(8)
  expect(new Set(remote.map(item => item.budget)).size).toBeGreaterThanOrEqual(3)
  expect(new Set(remote.map(item => item.time)).size).toBe(3)
})

test('low-effort and novel dates have strong coverage', () => {
  expect(dateIdeas.filter(item => item.effort === 'low').length).toBeGreaterThanOrEqual(8)
  expect(dateIdeas.filter(item => item.novel).length).toBeGreaterThanOrEqual(5)
})

test.each([
  ['food.cuisines', []],
  ['food.dining', []],
  ['ent.genres', []],
  ['life.social', []],
  ['life.travel', []],
  ['gift.types', ['noGifts']],
] as const)('every eligible option of %s is matched by at least one catalog item', (questionId, excluded) => {
  const question = findQuestion(questionId)
  const expected = question.options.map(option => option.id).filter(id => !(excluded as readonly string[]).includes(id))
  const covered = new Set<string>(allItems.flatMap(item => item.tags.flatMap(tag =>
    'optionId' in tag && tag.questionId === questionId ? [tag.optionId] : [])))
  expect(expected.filter(id => !covered.has(id))).toEqual([])
  for (const blocked of excluded) expect(covered.has(blocked)).toBe(false)
})

// An AI plan request for these ideas leaves out food restrictions, so their text must not bring food up. Plain water is fine. See docs/adr/0003-limit-what-ai-plans-send.md.
test.each([
  'date.videoCallChat', 'date.natureTrailWalk', 'date.remoteDayTogether', 'date.thriftBookstoreBrowse', 'date.liveConcertFestival', 'date.remoteOnlineClass',
  'date.creativeWorkshop',
])('%s mentions no food or drink except water in either language', id => {
  const words = /\b(food|snack|drink|meal|eat(ing)?|cook(ing)?|bak(e|ing)|coffee|tea|juice|soda|cafe|restaurant|breakfast|brunch|lunch|dinner|dessert)(e?s)?\b|(k(um|in)?ain|inom|inum|merienda|kape|tsaa|luto|ulam|almusal|tanghalian|hapunan)(h?[ai]n)?(n?g)?\b/i
  const foods = ['seafood', 'nut', 'dairy', 'egg', 'gluten', 'soy', 'sesame', 'meat', 'alcohol']
  const idea = dateIdeas.find(item => item.id === id)!
  const texts = [dateIdeaMessages.en, dateIdeaMessages.fil].flatMap(messages => [messages[idea.title], messages[idea.body]])
  expect(texts.filter(text => words.test(text) || mayContain(text, foods))).toEqual([])
})

test('catalog texts exist in both English and Taglish and avoid prohibited claim wording', () => {
  const forbidden = /\b(will|always|never|guarantee)\b/i
  for (const item of dateIdeas) {
    for (const key of [item.title, item.body]) {
      expect(dateIdeaMessages.en[key].trim().length).toBeGreaterThan(0)
      expect(dateIdeaMessages.fil[key].trim().length).toBeGreaterThan(0)
      expect(dateIdeaMessages.en[key]).not.toMatch(forbidden)
    }
  }
  for (const item of giftIdeas) {
    for (const key of [item.title, item.body]) {
      expect(giftIdeaMessages.en[key].trim().length).toBeGreaterThan(0)
      expect(giftIdeaMessages.fil[key].trim().length).toBeGreaterThan(0)
      expect(giftIdeaMessages.en[key]).not.toMatch(forbidden)
    }
  }
})
