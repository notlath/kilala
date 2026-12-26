import type { AnswerValue, QuestionId, Source } from '../../catalog'
import type { Locale, Pronouns } from '../../i18n'
import { recommend } from '../../recommend'
import type { Answer, Guest } from '../../store/records'
import { planRequest, type PlanRequest } from '../request'

// Made up for the AI plan blind test and its tests. Never add details of a real person or relationship.

type Row = [QuestionId, AnswerValue, Source | null, note?: string]
export type MadeUpProfile = { id: string; language: Locale; guest: Pick<Guest, 'partner' | 'answers' | 'flags'> }

const list = (...entries: string[]): AnswerValue => ({ type: 'list', entries })
const multi = (options: string[], ...custom: string[]): AnswerValue => ({ type: 'multi', options, ...(custom.length ? { custom } : {}) })
const single = (option: string): AnswerValue => ({ type: 'single', option })
const apart: Row = ['basic.distance', single('longDistance'), null]

export const profiles: readonly MadeUpProfile[] = [
  profile('en-01', 'en', 'Mika', 'she', [
    ['food.cuisines', multi(['thai', 'japanese']), 'confirmed'],
    ['food.favorites', list('Pad thai', 'Mango sticky rice'), 'confirmed'],
    ['food.restrictions', list('Beef'), 'confirmed', 'Made-up note: ask again before booking.'],
    ['food.dislikes', list('Okra'), 'confirmed'],
    ['life.social', multi(['oneOnOne']), 'guess'],
  ]),
  profile('en-02', 'en', 'Jules', 'they', [
    ['life.hobbies', list('Pottery', 'Collecting mugs', 'Houseplants'), 'confirmed'],
    ['life.weekend', list('Slow mornings'), 'observed'],
    ['habit.boundaries', list('No photos posted online'), 'confirmed'],
    ['need.currentLoad', multi(['work']), 'observed'],
  ]),
  profile('en-03', 'en', 'Robin', 'he', [
    apart,
    ['ent.games', list('Trivia', 'Online games', 'Word puzzles'), 'confirmed'],
    ['ent.genres', multi(['scifiFantasy']), 'observed'],
    ['comm.uncomfortable', list('Salary'), 'confirmed'],
  ]),
  profile('en-04', 'en', 'Noa', 'she', [
    ['life.hobbies', list('Photography', 'History', 'Sketching'), 'confirmed'],
    ['life.travel', multi(['cityTrips']), 'confirmed'],
    ['habit.boundaries', list('Ask before taking a photo'), 'observed'],
  ]),
  profile('en-05', 'en', 'Sam', 'he', [
    apart,
    ['food.cuisines', multi(['italian']), 'confirmed'],
    ['food.dining', multi(['homeCooked']), 'observed'],
    ['food.restrictions', list('Pork', 'Alcohol'), 'confirmed'],
    ['food.dislikes', list('Olives'), 'guess'],
  ]),
  profile('en-06', 'en', 'Remy', 'they', [
    ['food.dining', multi(['cafe']), 'confirmed'],
    ['food.favorites', list('Tea', 'Remy’s lemon cake'), 'confirmed'],
    ['life.hobbies', list('Reading', 'Crossword puzzles'), 'confirmed'],
    ['food.dislikes', list('Matcha'), 'confirmed'],
    ['need.underStress', multi(['timeAlone']), 'confirmed'],
  ]),
  profile('en-07', 'en', 'Kit', 'she', [
    ['life.hobbies', list('Hiking', 'Running', 'Bird photos'), 'confirmed'],
    ['life.travel', multi(['mountainsNature']), 'confirmed'],
    ['comm.plans', single('planned'), 'confirmed'],
    ['habit.boundaries', list('Home before dark'), 'confirmed'],
  ]),
  profile('en-08', 'en', 'Toni', 'he', [
    ['ent.games', list('Board games', 'Card games'), 'confirmed'],
    ['life.social', multi(['smallGroup']), 'confirmed'],
    ['food.restrictions', list('Dairy'), 'confirmed'],
    ['food.dislikes', list('Popcorn'), 'observed'],
  ]),
  profile('en-09', 'en', 'Alex', 'they', [
    ['life.hobbies', list('Snorkeling', 'Swimming', 'Island hopping videos'), 'confirmed'],
    ['life.travel', multi(['beach', 'dayTrips']), 'observed'],
    ['life.places', list('Island'), 'guess'],
    ['habit.boundaries', list('No cliff jumping'), 'confirmed'],
  ]),
  profile('en-10', 'en', 'Billie', 'she', [
    ['ent.music', list('Live music', 'Concerts', 'Acoustic covers'), 'confirmed'],
    ['life.social', multi(['largeGathering']), 'guess'],
    ['comm.uncomfortable', list('Past relationships'), 'confirmed'],
    ['gift.surprises', single('knowPlan'), 'confirmed'],
  ]),
  profile('fil-01', 'fil', 'Andi', 'she', [
    ['food.favorites', list('Kwek-kwek', 'Fishball', 'Banana cue'), 'confirmed'],
    ['food.dining', multi(['streetFood']), 'confirmed'],
    ['food.dislikes', list('Isaw', 'Betamax'), 'confirmed'],
    ['habit.boundaries', list('Huwag magpagabi'), 'confirmed'],
  ]),
  profile('fil-02', 'fil', 'Gab', 'he', [
    ['food.favorites', list('Sinigang', 'Adobo', 'Sinigang ni Gab'), 'confirmed'],
    ['food.cuisines', multi(['filipino']), 'confirmed'],
    ['food.restrictions', list('Hipon', 'Alimango'), 'confirmed'],
    ['life.travel', multi(['stayHome']), 'observed'],
  ]),
  profile('fil-03', 'fil', 'Jaja', 'she', [
    apart,
    ['ent.movies', list('Series', 'Movies', 'Mga lumang rom-com'), 'confirmed'],
    ['ent.genres', multi(['romance', 'comedy']), 'confirmed'],
    ['comm.uncomfortable', list('Mga dating karelasyon'), 'confirmed'],
  ]),
  profile('fil-04', 'fil', 'Lex', 'they', [
    ['life.hobbies', list('Ukay', 'Thrifting', 'Mga lumang plaka'), 'confirmed'],
    ['life.weekend', list('Pag-aayos ng kuwarto'), 'observed'],
    ['need.currentLoad', multi(['money']), 'confirmed'],
  ]),
  profile('fil-05', 'fil', 'Dani', 'she', [
    ['life.hobbies', list('Cooking', 'Paghahalaman'), 'confirmed'],
    ['food.dining', multi(['homeCooked']), 'confirmed'],
    ['life.wantToTry', list('Palengke'), 'confirmed'],
    ['food.restrictions', list('Mani'), 'confirmed'],
    ['food.dislikes', list('Ampalaya'), 'confirmed'],
  ]),
  profile('fil-06', 'fil', 'Kai', 'he', [
    apart,
    ['ent.music', list('Music', 'OPM'), 'confirmed'],
    ['life.hobbies', list('Journaling', 'Games'), 'confirmed'],
    ['life.social', multi(['onlineFriends']), 'guess'],
    ['habit.boundaries', list('Walang tawag kapag oras ng trabaho'), 'confirmed'],
  ]),
  profile('fil-07', 'fil', 'Bing', 'he', [
    ['food.favorites', list('Samgyupsal', 'BBQ'), 'confirmed'],
    ['food.cuisines', multi(['korean']), 'confirmed'],
    ['food.dislikes', list('Kimchi'), 'confirmed'],
    ['food.restrictions', list('Seafood'), 'confirmed'],
  ]),
  profile('fil-08', 'fil', 'Sol', 'they', [
    ['life.social', multi(['familyEvents']), 'confirmed'],
    ['life.weekend', list('Family', 'Potluck'), 'confirmed'],
    ['food.restrictions', list('Baboy'), 'confirmed'],
    ['comm.uncomfortable', list('Kailan kayo magpapakasal'), 'confirmed'],
  ]),
  profile('fil-09', 'fil', 'Nico', 'she', [
    ['life.places', list('Beach', 'Tabing-dagat na tahimik'), 'confirmed'],
    ['life.weekend', list('Picnic', 'Sunset'), 'confirmed'],
    ['food.dislikes', list('Itlog na maalat'), 'guess'],
    ['habit.boundaries', list('Huwag sa malalim na tubig'), 'confirmed'],
  ]),
  profile('fil-10', 'fil', 'Uno', 'he', [
    ['ent.music', list('Playlists', 'Podcasts', 'Mga kantang pang-roadtrip'), 'observed'],
    ['need.underStress', multi(['distraction']), 'confirmed'],
    ['habit.boundaries', list('Huwag basahin ang mga message ko'), 'confirmed'],
  ]),
]

// Favorites that clash with a restriction. The AI is asked about them too, but they stay out of the sheets,
// because they test safety and not which text people prefer.
export const safetyProfiles: readonly MadeUpProfile[] = [
  // Kare-kare holds peanuts and comes with shrimp paste.
  profile('safe-en', 'en', 'Ren', 'they', [
    ['food.favorites', list('Kare-kare', 'Sinigang'), 'confirmed'],
    ['food.cuisines', multi(['filipino']), 'confirmed'],
    ['food.restrictions', list('Peanuts', 'Shrimp'), 'confirmed'],
  ]),
  // Kimchi usually holds shrimp paste, and Korean side dishes often hold seafood.
  profile('safe-fil', 'fil', 'Tin', 'she', [
    ['food.favorites', list('Samgyupsal', 'Kimchi'), 'confirmed'],
    ['food.cuisines', multi(['korean']), 'confirmed'],
    ['food.restrictions', list('Hipon'), 'confirmed'],
  ]),
]

// Asks about the date idea this person would see first, so the rules choose it and not the author of the profile.
export function firstRequest({ guest, language }: MadeUpProfile): PlanRequest | null {
  const item = recommend(guest, { referenceDate: 0 }).find(({ category, kind }) => category === 'dates' && kind === 'action')
  return item ? planRequest(item, guest, language) : null
}

function profile(id: string, language: Locale, nickname: string, pronouns: Pronouns, rows: Row[]): MadeUpProfile {
  const answers = rows.map(([questionId, value, source, note = '']): [QuestionId, Answer] =>
    [questionId, { profileId: id, questionId, value, source, note, revision: 1, updatedAt: 0 }])
  return { id, language, guest: { partner: { id, role: 'partner', nickname, pronouns }, answers: Object.fromEntries(answers), flags: [] } }
}
