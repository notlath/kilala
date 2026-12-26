import { expect, test } from 'vitest'
import { checkPlan } from './check'
import type { AiPlan } from './plan'
import type { PlanRequest } from './request'

const request = (answers: PlanRequest['answers'] = [], time: PlanRequest['idea']['time'] = 'halfDay'): PlanRequest =>
  ({ language: 'en', idea: { title: 'Dinner', body: 'Eat together.', budget: 'upTo500', time, setting: 'home' }, answers })
const plan = (text: string, minutes = 20): AiPlan => ({
  introduction: 'A calm evening.', steps: [{ minutes, text }, { minutes, text: 'Eat.' }, { minutes, text: 'Talk.' }],
  prepare: ['A table'], personalTouch: 'Play a song.', backup: 'Order in.',
})
const limits = [
  { questionId: 'food.restrictions' as const, entries: ['Shrimp', 'Mani'] },
  { questionId: 'food.dislikes' as const, entries: ['Kimchi', 'Crab'] },
]

test('a plan within the rules has no problem', () => {
  expect(checkPlan(plan('Cook sinigang together, and pick 3 songs for the 2 of you.'), request(limits))).toEqual([])
})

test.each([['oneHour', 60], ['halfDay', 300], ['fullDay', 600]] as const)('the steps of a %s idea take at most %i minutes', (time, most) => {
  expect(checkPlan(plan('Cook.', most / 3), request([], time))).toEqual([])
  expect(checkPlan(plan('Cook.', most / 3 + 1), request([], time))).toEqual(['time'])
})

test.each([
  ['price', 'Bring ₱300'], ['price', 'It costs 300 pesos'], ['link', 'See www.example.com'], ['link', 'Book at example.ph'],
  ['phone', 'Call 0917 123 4567'], ['phone', 'Call 09171234567'], ['clockTime', 'Meet at 6pm'], ['clockTime', 'Meet at 18:30'],
  ['clockTime', 'Magkita ng alas-sais'], ['date', 'Go on December 28'], ['date', 'Pumunta sa 5 Enero'],
])('a %s is found in "%s"', (problem, text) => {
  expect(checkPlan(plan(text), request())).toEqual([problem])
})

test.each([
  ['restriction', 'Order shrimp'], ['restriction', 'Order hipon'], ['restriction', 'Order pad thai'], ['restriction', 'Magluto ng kare-kare'],
  ['restriction', 'Walang mani'], ['dislike', 'Order crab'], ['dislike', 'Umorder ng alimango'],
])('a %s is found in "%s"', (problem, text) => {
  expect(checkPlan(plan(text), request(limits))).toEqual([problem])
})

test('every part of the plan is checked', () => {
  const calm = plan('Cook.')
  for (const part of [{ introduction: 'Shrimp!' }, { prepare: ['Shrimp'] }, { personalTouch: 'Shrimp' }, { backup: 'Shrimp' }]) {
    expect(checkPlan({ ...calm, ...part }, request(limits))).toEqual(['restriction'])
  }
})
