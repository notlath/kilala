import { createTranslator } from '../i18n'
import { dateIdeaMessages } from '../i18n/dateIdeas'
import { dateIdeas } from '../recommend/catalog'
import { partnerWords, type PlanRequest } from './request'

const interests = new Set([
  'life.hobbies', 'life.weekend', 'life.social', 'life.travel', 'life.places', 'life.wantToTry',
  'ent.movies', 'ent.genres', 'ent.music', 'ent.books', 'ent.games',
])

function fields(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}

export function validDetails(value: unknown): value is PlanRequest {
  if (!fields(value, ['idea', 'language', 'answers'])) return false
  const { idea, language, answers } = value
  if (language !== 'en' && language !== 'fil') return false
  if (!fields(idea, ['title', 'body', 'budget', 'time', 'setting'])) return false
  const t = createTranslator(language, { nickname: partnerWords[language], pronouns: null }, dateIdeaMessages)
  if (!dateIdeas.some(item => !item.foodRelated && t(item.title) === idea.title && t(item.body) === idea.body
    && item.budget === idea.budget && item.time === idea.time && item.setting === idea.setting)) return false
  const seen = new Set<string>()
  return Array.isArray(answers) && answers.every(answer => {
    if (!fields(answer, ['questionId', 'entries'])) return false
    const { questionId, entries } = answer
    if (typeof questionId !== 'string' || !interests.has(questionId) || seen.has(questionId)) return false
    seen.add(questionId)
    return Array.isArray(entries) && entries.length > 0 && entries.every(entry =>
      typeof entry === 'string' && entry.trim() && entry.length <= 512)
  })
}

export async function readDetails(request: Request, deadline: number) {
  const limit = 16 * 1024
  if (Number(request.headers.get('content-length')) > limit) return 413
  const reader = request.body?.getReader()
  if (!reader) return 400
  const bytes = new Uint8Array(limit)
  const cancel = () => { void reader.cancel().catch(() => {}) }
  const timer = setTimeout(cancel, deadline - Date.now())
  request.signal.addEventListener('abort', cancel, { once: true })
  let size = 0
  try {
    while (!request.signal.aborted) {
      const chunk = await reader.read()
      if (chunk.done) break
      if (size + chunk.value.length > limit) {
        cancel()
        return 413
      }
      bytes.set(chunk.value, size)
      size += chunk.value.length
    }
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)))
    return validDetails(value) ? value : 400
  } catch {
    return 400
  } finally {
    clearTimeout(timer)
    request.signal.removeEventListener('abort', cancel)
  }
}
