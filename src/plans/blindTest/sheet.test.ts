import { expect, test } from 'vitest'
import type { AiPlan } from '../plan'
import { firstRequest, profiles } from './profiles'
import { buildSheets, toCsv } from './sheet'

const models = ['model-x', 'model-y', 'model-z']

// Repeatable, so a failure can be reproduced.
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

const planOf = (name: string): AiPlan => ({
  introduction: `Intro ${name}`,
  steps: [{ minutes: 10, text: 'First' }, { minutes: 20, text: 'Second' }, { minutes: 15, text: 'Third' }],
  prepare: ['Water', 'A mat'], personalTouch: 'Touch', backup: 'Stay in',
})
const results = profiles.map(profile => ({
  profile, request: firstRequest(profile)!, plans: models.map(model => planOf(`${profile.id} ${model}`)) as (AiPlan | null)[],
}))
const build = (seed = 7, given = results) => buildSheets(given, models, seeded(seed))

test('each plan is compared once, and no sheet repeats an original suggestion', () => {
  const { sheets, key } = build()
  expect(sheets).toHaveLength(3)
  for (const [, ...rows] of sheets) expect(rows).toHaveLength(20)
  const pairs = key.slice(1)
  expect(new Set(pairs.map(([pair]) => pair)).size).toBe(60)
  expect(new Set(pairs.map(([, profile, , model]) => `${profile} ${model}`)).size).toBe(60)
  for (const number of ['S1', 'S2', 'S3']) {
    const own = pairs.filter(([pair]) => pair.startsWith(number))
    expect(new Set(own.map(([, profile]) => profile)).size).toBe(20)
    for (const model of models) expect(own.filter(row => row[3] === model).length).toBeGreaterThanOrEqual(6)
  }
})

test('the key names the side that holds the plan, and the other side holds the unchanged original', () => {
  const { sheets, key } = build()
  const rows = new Map(sheets.flatMap(([, ...own]) => own).map(row => [row[0], row]))
  for (const [pair, id, , model, side] of key.slice(1)) {
    const row = rows.get(pair)!
    const { title, body } = results.find(({ profile }) => profile.id === id)!.request.idea
    const [plan, original] = side === 'A' ? [row[2], row[3]] : [row[3], row[2]]
    expect(plan).toContain(`Intro ${id} ${model}`)
    expect(original).toBe(`${title}\n\n${body}`)
  }
})

test('sides and order are random', () => {
  const { sheets, key } = build()
  const sides = key.slice(1).map(row => row[4])
  expect(sides.filter(side => side === 'A').length).toBeGreaterThan(15)
  expect(sides.filter(side => side === 'B').length).toBeGreaterThan(15)
  expect(build(8).key).not.toEqual(key)
  expect(build(7).sheets).toEqual(sheets)
  expect(key.slice(1, 21).map(([, id]) => id)).not.toEqual(profiles.map(({ id }) => id))
})

test('a sheet never says that AI wrote anything, which model did or which profile it is', () => {
  for (const sheet of build().sheets) {
    const text = JSON.stringify(sheet).replace(/Intro \S+ \S+/g, '')
    expect(text).not.toMatch(/\bAI\b|model|original|\b(en|fil)-\d/i)  }
})

test('a plan is written out in the language of its profile', () => {
  const cells = build().sheets.flat().flat()
  expect(cells.find(cell => cell.includes('Intro en-01 model-x'))).toBe(`Try a Thai dinner spot together

Intro en-01 model-x

Steps:
1. First (10 minutes)
2. Second (20 minutes)
3. Third (15 minutes)

Prepare: Water; A mat
Personal touch: Touch
Backup: Stay in`)
  expect(cells.find(cell => cell.includes('Intro fil-01 model-x'))).toContain('1. First (10 minuto)')
})

test('the partner’s details show what the AI was not told, so an unsafe plan can be noticed', () => {
  const rows = build().sheets[0].filter(row => row[1].includes('No cliff jumping'))
  expect(rows).toHaveLength(1)
  expect(rows[0][1]).toContain('Alex')
})

test('a reply that was not in the format leaves out only its own pair', () => {
  const given = results.map((result, index) => index ? result : { ...result, plans: [null, ...result.plans.slice(1)] })
  const { key } = build(7, given)
  expect(key.slice(1)).toHaveLength(59)
  expect(key.some(row => row[1] === 'en-01' && row[3] === 'model-x')).toBe(false)
})

test('CSV cells keep commas, quotes and line breaks', () => {
  expect(toCsv([['a', 'b'], ['1, 2', 'say "hi"\nnow']])).toBe('\uFEFF"a","b"\r\n"1, 2","say ""hi""\nnow"\r\n')
})
