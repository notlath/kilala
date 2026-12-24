import type { Translate } from '../i18n'
import type { Answer, Guest } from '../store'

export type ScreenProps = { t: Translate; guest: Guest; onSaved: (answer: Answer) => void }
