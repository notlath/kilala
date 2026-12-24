import type { QuestionId } from '../catalog'
import type { Locale, Translate } from '../i18n'
import type { Answer, Guest } from '../store'

export type ScreenProps = {
  t: Translate
  locale: Locale
  guest: Guest
  onSaved: (answer: Answer) => void
  onCleared: (questionId: QuestionId) => void
  onShowInsights: () => void
}
