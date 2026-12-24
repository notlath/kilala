import type { QuestionId, Role } from '../catalog'
import type { Locale, Translate } from '../i18n'
import type { Answer, Guest, PlanFilters, Profile } from '../store'
import type { AnswerMap } from '../store/records'

// Whose answers Discover shows. Us sets both side by side.
export type DiscoverView = Role | 'us'

export type ScreenProps = {
  t: Translate
  locale: Locale
  guest: Guest
  // The person whose answers are shown and edited, which in Me is not the partner.
  subject: Profile
  answers: AnswerMap
  onSaved: (answer: Answer) => void
  onCleared: (questionId: QuestionId) => void
  onFlagged: (questionId: QuestionId, flagged: boolean) => void
  // Another tab's version was kept in a conflict. Nothing was written.
  onKept: (questionId: QuestionId, current: Answer | null) => void
  onShowInsights: () => void
  onFiltered: (filters: PlanFilters) => void
}
