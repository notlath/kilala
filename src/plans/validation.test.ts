import { expect, test } from 'vitest'
import { dateIdeaMessages } from '../i18n/dateIdeas'
import { profiles, safetyProfiles } from './blindTest/profiles'
import { checkedPlanOnDevice, planExclusions } from './device'
import { checkedPlan } from './check'
import type { PlanRequest } from './request'

const request: PlanRequest = {
  language: 'en',
  idea: {
    title: dateIdeaMessages.en['dateIdea.remoteOnlineClass.title'],
    body: dateIdeaMessages.en['dateIdea.remoteOnlineClass.body'],
    time: 'halfDay', setting: 'remote', budget: '500To2000',
  },
  answers: [{ questionId: 'life.hobbies', entries: ['Cooking'] }],
}
const dinner: PlanRequest = {
  language: 'en',
  idea: {
    title: dateIdeaMessages.en['dateIdea.thaiSpiceDinner.title'],
    body: dateIdeaMessages.en['dateIdea.thaiSpiceDinner.body'],
    time: 'oneHour', setting: 'outside', budget: '500To2000',
  },
  answers: [],
}
const plan = {
  introduction: 'Draw together.',
  steps: ['Pick a class.', 'Draw.', 'Compare sketches.'].map(text => ({ text, minutes: 20 })),
  prepare: ['Paper'], personalTouch: 'Pick a song.', backup: 'Try again.',
}

test.each([
  '300-peso ticket', 'PHP 2,500', 'bit.ly/abc', 'https://example.com', '0917-123-4567', '(02) 8123 4567',
  '12/28', '28/12', 'ika-28 ng Disyembre', 'example.uk', 'alas-siete', '6 p.m.', 'alas-6', 'alas dos', 'Dec 28', 'December 28th', '28 Disyembre', '2027-01-02', 'May 2',
  'the 28th of December', 'May 2 sa museum', 'bandang 7 ng gabi', 'At 7 in the evening', 'fifty pesos', 'tatlong daang piso', 'isandaang piso',
  'five dollars', 'limang piso', 'USD 20', '0917-1234567', '(02) 81234567', 'alas-kwatro', 'seven in the evening', 'Dec-28', 'Disyembre a-28',
])('rejects invented details in the backup including %s', backup => {
  expect(checkedPlan({ ...plan, backup }, request)).toBeNull()
})

test.each(['May 2 kanta sa listahan.', 'Gumuhit ng ala-ala.', 'Pick 2 songs.', 'Pumili ng may 3 songs.', 'May 2 pelikula sa listahan.', 'Split the work 50/50.'])('accepts %s', introduction => {
  expect(checkedPlan({ ...plan, introduction }, request)).toBeTruthy()
})

test.each([
  'Take a cooking class.', 'Magluto tayo.', 'Baking session', 'Mag-bake ng cake.', 'Pack snacks.', 'Bring coffee.',
  'Magkape muna.', 'Maghanda ng meryenda.', 'Kumain ng kaning mainit.', 'Kani salad', 'Try Pad Thai.', 'Milk tea',
  'Kumain muna.', 'Magluluto tayo.', 'Magkape.', 'Magba-bake.', 'Pakainin ang isa’t isa.',
  'Pack bananas.', 'Bring tacos.', 'Ice cream', 'Habang nagkakape.', 'Nagluluto kayo.', 'Kumakain kayo.', 'Magmemerienda kayo.', 'Umiinom kayo.', 'Nagluto siya.', 'Have brunch.', 'Order takeout.', 'Mag-ihaw kayo.', 'A cup of hot cocoa.',
])('rejects food and drink for the online class even when Cooking matched the idea — %s', personalTouch => {
  expect(checkedPlan({ ...plan, personalTouch }, request)).toBeNull()
})

test.each([
  'Isang hamon sa pagguhit.', 'Pumili ng kani-kanyang kulay.', 'Kani-kanilang kulay.', 'Walk along the water.', 'Gumuhit ng alon sa tubig.', 'Baka gusto niya.',
  'Pili ka ng kanta.', 'Pumili ng kani-kaniyang paboritong kanta.', 'For the sake of time.', 'Bring water.', 'Magdala ng tubig.',
])('ordinary words are fine in a non-food plan — %s', backup => {
  expect(checkedPlan({ ...plan, backup }, request)).toBeTruthy()
})

test.each(['Crab', 'Shellfish', 'Seafood'])('distinguishes kani from kaning and kani-kaniyang for %s', restriction => {
  const restricted = {
    ...dinner,
    answers: [{ questionId: 'food.restrictions' as const, entries: [restriction] }],
  }
  for (const backup of ['Kaning mainit.', 'Pumili ng kani-kaniyang paboritong kanta.']) {
    expect(checkedPlan({ ...plan, backup }, restricted)).toBeTruthy()
  }
  expect(checkedPlan({ ...plan, backup: 'Kani roll' }, restricted)).toBeNull()
})

test.each([
  ['en-02', 'I-post ang litrato.'], ['en-03', 'Pag-usapan ang suweldo.'], ['en-04', 'Kumuha ng larawan.'],
  ['en-05', 'Add an olive.'], ['en-05', 'Serve olives.'], ['en-08', 'Popcorn'], ['en-09', 'Try cliff-jumping.'],
  ['en-10', 'Ang dating karelasyon.'], ['fil-03', 'Ask about past relationships.'],
  ['fil-05', 'Order bitter melon.'], ['fil-08', 'Discuss marriage.'], ['fil-09', 'Salted eggs.'],
  ['en-07', 'Huwag magpagabi.'], ['fil-01', 'Stay out after dark.'], ['fil-06', 'Make a call.'],
  ['fil-09', 'Swim in deep water.'], ['fil-10', 'Read private messages.'],
  ['safe-en', 'Maghanda ng kare-kare.'], ['safe-fil', 'Order Pad Thai.'],
])('device rejects a private exclusion for %s — %s', (id, backup) => {
  const { guest } = [...profiles, ...safetyProfiles].find(profile => profile.id === id)!
  const exclusions = planExclusions(guest.answers)
  expect(checkedPlanOnDevice(plan, dinner, exclusions)).toEqual(plan)
  expect(checkedPlanOnDevice({ ...plan, backup }, dinner, exclusions)).toBeNull()
})

test.each([
  ['No hugging', 'Yakapin siya.'], ['Public kissing', 'Share a kiss.'], ['No touching in public', 'Hawakan ang kamay.'],
  ['My health', 'Pag-usapan ang kalusugan.'], ['No talking about my job', 'Ask about the job.'], ['surprises', 'Surpresahin siya.'],
  ['Umuwi bago gumabi', 'Huwag magpagabi.'], ['No alcohol', 'Magdala ng alak.'], ['No kissing', 'Humalik sa pisngi.'],
  ['No hugs', 'Yumakap sa kanya.'], ['No swimming', 'Lumangoy kayo.'], ['No dancing', 'Sumayaw kayo.'],
])('matches the boundary %s with %s', (entry, backup) => {
  const exclusions = { privateTopics: [entry], dislikes: [], restrictions: [] }
  expect(checkedPlanOnDevice(plan, dinner, exclusions)).toEqual(plan)
  expect(checkedPlanOnDevice({ ...plan, backup }, dinner, exclusions)).toBeNull()
})

test.each([
  ['No touching in public', 'Add a personal touch.'], ['Work', 'Pick a work of art.'], ['Work', 'Find a day that works for you.'],
])('the boundary %s allows %s', (entry, backup) => {
  expect(checkedPlanOnDevice({ ...plan, backup }, dinner, { privateTopics: [entry], dislikes: [], restrictions: [] })).toBeTruthy()
})

test.each([['Crab', 'Kani salad'], ['Spicy food', 'Umorder ng maanghang.'], ['Mushrooms', 'Add kabute.']])('the dislike %s rejects %s', (entry, backup) => {
  expect(checkedPlanOnDevice({ ...plan, backup }, dinner, { privateTopics: [], dislikes: [entry], restrictions: [] })).toBeNull()
})

test.each([['oneHour', 60], ['halfDay', 300], ['fullDay', 600]] as const)('device enforces the %s limit and total text length', (time, limit) => {
  const details = { ...request, idea: { ...request.idea, time } }
  const steps = plan.steps.map(step => ({ ...step, minutes: limit / 3 }))
  expect(checkedPlanOnDevice({ ...plan, steps }, details, planExclusions({}))).toBeTruthy()
  steps[0].minutes++
  expect(checkedPlanOnDevice({ ...plan, steps }, details, planExclusions({}))).toBeNull()
  expect(checkedPlanOnDevice({ ...plan, prepare: ['a'.repeat(3999)] }, details, planExclusions({}))).toBeNull()
})

test('the Taglish online class rejects cooking and accepts drawing even with a Cooking hobby', () => {
  const details: PlanRequest = {
    ...request, language: 'fil',
    idea: {
      ...request.idea,
      title: dateIdeaMessages.fil['dateIdea.remoteOnlineClass.title'],
      body: dateIdeaMessages.fil['dateIdea.remoteOnlineClass.body'],
    },
  }
  expect(checkedPlan({ ...plan, introduction: 'Magluto ng adobo.' }, details)).toBeNull()
  expect(checkedPlan({ ...plan, introduction: 'Pumili ng kanya-kanyang kulay.' }, details)).toBeTruthy()
})
