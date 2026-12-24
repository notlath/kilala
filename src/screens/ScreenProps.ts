import type { QuestionId } from '../catalog'
import type { Locale, Translate } from '../i18n'
import type { Answer, Guest } from '../store'

export type ScreenProps = {
  t: Translate
  locale: Locale
  guest: Guest
  onSaved: (answer: Answer) => void
  onCleared: (questionId: QuestionId) => void
  onFlagged: (questionId: QuestionId, flagged: boolean) => void
  // Another tab's version was kept in a conflict. Nothing was written.
  onKept: (questionId: QuestionId, current: Answer | null) => void
  onShowInsights: () => void
}
