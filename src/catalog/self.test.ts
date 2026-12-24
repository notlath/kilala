import { expect, test } from 'vitest'
import { questions } from '.'
import { self } from '../i18n/self'
import { selfQuestions } from './self'

test('every question is either asked in Me or deliberately left out', () => {
  const asked = selfQuestions.map(question => question.id)
  expect(asked).toHaveLength(41)
  expect(questions.map(question => question.id).filter(id => !asked.includes(id)).sort()).toEqual([
    'basic.ageRange', 'basic.distance', 'basic.duration', 'basic.relationship',
    'date.anniversary', 'date.birthday', 'date.celebrations', 'date.other',
    'gift.wishes', 'habit.myPart', 'learn.questions', 'need.thanksFor',
  ])
})

test('every self question has its own title in both languages', () => {
  const ids = selfQuestions.map(question => question.id).sort()
  for (const titles of [self.en, self.fil]) {
    expect(Object.keys(titles).sort()).toEqual(ids)
    expect(Object.values(titles).filter(title => !title || title.includes('{'))).toEqual([])
    expect(new Set(Object.values(titles)).size).toBe(ids.length)
  }
})
