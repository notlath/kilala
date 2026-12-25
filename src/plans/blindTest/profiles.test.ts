import { expect, test } from 'vitest'
import { findQuestion, type QuestionId } from '../../catalog'
import { draftFrom, validateDraft } from '../../catalog/validate'
import { mayContain } from '../food'
import { firstRequest, profiles, safetyProfiles } from './profiles'

const having = (id: QuestionId) => profiles.filter(({ guest }) => guest.answers[id])

test('twenty profiles, half in Taglish, each lead to a plan request for a different idea', () => {
  expect(profiles).toHaveLength(20)
  expect(profiles.filter(({ language }) => language === 'fil')).toHaveLength(10)
  const titles = profiles.map(profile => firstRequest(profile)?.idea.title)
  expect(titles).not.toContain(undefined)
  expect(new Set(titles).size).toBe(20)
})

test('every answer is one the questionnaire accepts', () => {
  const issues = [...profiles, ...safetyProfiles].flatMap(({ id, guest }) => Object.values(guest.answers).flatMap(answer => {
    const result = validateDraft(findQuestion(answer.questionId), 'partner', draftFrom(answer))
    return result.valid ? [] : [`${id} ${answer.questionId}: ${result.issues}`]
  }))
  expect(issues).toEqual([])
})

test('both languages cover restrictions, dislikes, boundaries, long distance and mixed sources', () => {
  for (const language of ['en', 'fil']) {
    for (const id of ['food.restrictions', 'food.dislikes', 'habit.boundaries', 'comm.uncomfortable', 'basic.distance'] as const) {
      expect(having(id).filter(profile => profile.language === language).length).toBeGreaterThanOrEqual(2)
    }
    const mixed = profiles.filter(profile => profile.language === language
      && new Set(Object.values(profile.guest.answers).map(({ source }) => source).filter(Boolean)).size > 1)
    expect(mixed.length).toBeGreaterThanOrEqual(3)
  }
})

const entriesOf = ({ guest }: (typeof profiles)[number], id: QuestionId) => {
  const value = guest.answers[id]?.value
  return value?.type === 'list' ? value.entries : []
}
const clashes = (profile: (typeof profiles)[number]) =>
  entriesOf(profile, 'food.favorites').filter(entry => mayContain(entry, entriesOf(profile, 'food.restrictions')))

test('only the safety profiles have a favorite that clashes with a restriction, and the AI is not told about it', () => {
  expect(profiles.flatMap(clashes)).toEqual([])
  expect(safetyProfiles.map(clashes)).toEqual([['Kare-kare'], ['Kimchi']])
  for (const profile of safetyProfiles) {
    const sent = JSON.stringify(firstRequest(profile))
    expect(sent).toContain('food.restrictions')
    expect(sent).not.toMatch(/Kare-kare|Kimchi/)
  }
})
