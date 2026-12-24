import AnswerEntry from '../components/AnswerEntry'
import { questions } from '../catalog'
import type { ScreenProps } from './ScreenProps'

export default function Discover(screen: ScreenProps) {
  return <>
    <h1>{screen.t('discover.title')}</h1>
    <p>{screen.t('discover.intro')}</p>
    {questions.map(question => <section className="detail" key={question.id}>
      <h2>{screen.t(question.title)}</h2>
      <AnswerEntry {...screen} question={question}/>
    </section>)}
  </>
}
