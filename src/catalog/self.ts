import { questions, type Question, type QuestionId } from '.'

// Me asks these with the partner question's own ID, so the same ID under each profile is a pair.
// Left out: shared or purely factual details (basics, the dates themselves), reported wishes (gift.wishes), habit.myPart,
// which is already about the user, and need.thanksFor, which is about the partner's efforts.
export const selfQuestionIds = [
  'comm.social', 'comm.plans', 'comm.directness', 'comm.preferredChannel', 'comm.topics', 'comm.uncomfortable',
  'comm.goodNews',
  'food.favorites', 'food.cuisines', 'food.restaurants', 'food.dislikes', 'food.restrictions', 'food.dining',
  'ent.movies', 'ent.genres', 'ent.music', 'ent.books', 'ent.games',
  'life.hobbies', 'life.weekend', 'life.social', 'life.travel', 'life.places', 'life.wantToTry',
  'gift.types', 'gift.flowers', 'gift.colors', 'gift.surprises',
  'need.underStress', 'need.asksForSupport', 'need.stressSigns', 'need.currentLoad', 'need.appreciated',
  'need.caring',
  'habit.showsAffection', 'habit.disagreement', 'habit.afterConflict', 'habit.talkTiming', 'habit.qualityTime',
  'habit.boundaries', 'habit.expectations',
  'date.celebrations',
] as const satisfies readonly QuestionId[]

export type SelfQuestionId = (typeof selfQuestionIds)[number]

export const selfQuestions: readonly Question[] = questions.filter(({ id }) => selfQuestionIds.some(selfId => selfId === id))
