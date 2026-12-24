import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Question } from '/src/catalog/index.ts'
import AnswerForm from '/src/components/AnswerForm.tsx'
import AnswerSummary from '/src/components/AnswerSummary.tsx'
import { createTranslator } from '/src/i18n/index.ts'
import { createGuest, type Answer, type Guest } from '/src/store/index.ts'
import '/src/index.css'
import '/src/App.css'

// No question in QUESTIONNAIRE.md uses the text type except the nickname, which belongs to the profile.
const question: Question = {
  id: 'need.stressSigns',
  section: 'needs',
  type: 'text',
  sourcePolicy: 'act',
  factor: null,
  title: 'need.stressSigns.title',
  ask: 'need.stressSigns.ask',
}

export default function TextAnswer({ guest }: { guest: Guest }) {
  const [answer, setAnswer] = useState<Answer | undefined>(guest.answers[question.id])
  const t = createTranslator('en', guest.partner)
  return <main className="wrap">
    <h1>{t(question.title)}</h1>
    <AnswerForm t={t} locale="en" subject={guest.partner} question={question} answer={answer}
      onSaved={setAnswer} onCleared={() => setAnswer(undefined)}
      onKeep={current => setAnswer(current ?? undefined)}/>
    <output>{answer && <AnswerSummary t={t} locale="en" answer={answer}/>}</output>
  </main>
}

createGuest({ nickname: 'Mika', pronouns: null }).then(result => {
  if (result.status === 'committed') createRoot(document.getElementById('root')!).render(<TextAnswer guest={result.guest}/>)
})
