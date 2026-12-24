import { useState } from 'react'
import { Button } from '@ui-sdk/react/button'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog'
import { Tabs, TabsList, TabsTab, TabsPanel } from '@ui-sdk/react/tabs'
import { sources } from './sources'
import AnswerForm, { type Answer } from './AnswerForm'
import './App.css'

const icons = {
  Today: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  Discover: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5Z',
  Insights: 'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2v6m-3-3h6',
  heart: 'M12 21C10 19 2 14 2 8A5.6 5.6 0 0 1 12 5A5.6 5.6 0 0 1 22 8C22 14 14 19 12 21Z',
  talk: 'M21 11a9 8 0 0 1-9 8l-4-.6L3 21l1.3-5.9A9 8 0 1 1 21 11ZM8 10h8m-8 3h5',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h3',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  right: 'm9 5 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  settings: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
}
function Icon({name}: {name: keyof typeof icons}) {
  return <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]}/></svg>
}

type Question = { id: string; category: string; title: string; prompt: string; icon: keyof typeof icons; options?: string[] }
const questions: Question[] = [
  { id: 'need.underStress', category: 'Emotional needs', title: 'What helps Mika after a hard day?', prompt: 'When you’ve had a rough day, what helps you most?', icon: 'heart' },
  { id: 'comm.plans', category: 'Making plans', title: 'Does Mika enjoy spontaneous plans?', prompt: 'Would you rather plan our next date or decide on the day?', icon: 'calendar', options: ['Planned', 'Spontaneous', 'A mix'] },
  { id: 'comm.social', category: 'Social time', title: 'How does Mika recharge after a long week?', prompt: 'Who do you feel like spending time with after a busy week?', icon: 'talk', options: ['Time with many people', 'Time with a few close people', 'Quiet time alone', 'It depends'] },
]
const sample: Record<string, Answer> = {
  'need.underStress': { values: ['Advice, if asked for'], source: 'guess' },
  'comm.plans': { values: ['A mix'], source: 'confirmed' },
  'comm.social': { values: ['Time with a few close people'], source: 'observed' },
}
const tips: Record<string,string> = {
  'Someone who listens': 'Make room for Mika to talk. Let them finish before offering solutions.',
  'Practical help': 'Offer one specific task you could take off Mika’s hands.',
  'Advice, if asked for': 'Wait until Mika asks before suggesting a solution.',
  'Time alone first': 'Give Mika a little room. Let them know you’re around when they feel like talking.',
  'Physical comfort': 'Ask Mika if a hug would feel good right now.',
  'Distraction or fun': 'Offer a light distraction, like watching a favorite show together.',
  Planned: 'Pick a time together in advance for your next date.',
  Spontaneous: 'Leave the afternoon open and choose something together on the day.',
  'A mix': 'Set a date together and leave the activity open for Mika to choose.',
  'Time with many people': 'Ask Mika about getting a group together this weekend.',
  'Time with a few close people': 'Check whether Mika would like a quiet evening with close friends.',
  'Quiet time alone': 'Leave a little unplanned time for Mika to recharge.',
  'It depends': 'Ask what kind of company feels right this weekend.',
}
const labels = Object.fromEntries(sources)
function Editor({question, answer, save, featured = false}: {
  question: Question; answer: Answer; save: (a: Answer) => void; featured?: boolean
}) {
  const [open, setOpen] = useState(false)
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger className={featured ? 'primary' : 'entry'}>
      {featured ? <>Update answer <Icon name="arrow"/></> : <>
        <span className={'symbol ' + question.icon}><Icon name={question.icon}/></span>
        <span className="summary"><b>{question.category}</b><span>{answer.values.join(' · ')}</span></span>
        <span className={'source ' + answer.source}>{labels[answer.source]}</span><Icon name="right"/>
      </>}
    </DialogTrigger>
    <DialogBackdrop className="shade"/>
    <DialogContent className="sheet">
      <DialogClose className="close" aria-label="Close editor"><Icon name="close"/></DialogClose>
      <DialogTitle>{question.title}</DialogTitle>
      {open && <AnswerForm options={question.options} initial={answer} onCancel={() => setOpen(false)}
        onSave={next => { save(next); setOpen(false) }}/>}
    </DialogContent>
  </Dialog>
}

export default function App() {
  const [today] = useState(() => new Date())
  const [answers, setAnswers] = useState(sample)
  const [tab, setTab] = useState('Today')
  const [current, setCurrent] = useState(questions[0])
  const [settings, setSettings] = useState(false)
  const answer = answers[current.id]
  const saveFor = (q: Question) => (next: Answer) => {
    setAnswers(prev => ({...prev, [q.id]: next}))
    setCurrent(q)
    setTab('Insights')
  }
  const list = questions.map(q => <Editor key={q.id} question={q} answer={answers[q.id]} save={saveFor(q)}/>)
  const counts = sources.map(([key, label]) => ({
    key, label, count: questions.filter(q => answers[q.id].source === key).length,
  }))
  return <Tabs value={tab} onValueChange={value => value && setTab(value)}>
    <header><div className="wrap bar">
      <div className="brand"><img alt="" src="/mark.svg" width="32" height="32"/>CMPTBL</div>
      <TabsList aria-label="Main navigation">
        {(['Today','Discover','Insights'] as const).map(name =>
          <TabsTab key={name} value={name}><Icon name={name}/>{name}</TabsTab>)}
      </TabsList>
      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogTrigger className="settings" aria-label="Preview settings"><Icon name="settings"/></DialogTrigger>
        <DialogBackdrop className="shade"/>
        <DialogContent className="sheet compact">
          <DialogTitle>Preview settings</DialogTitle>
          <p>Mika is a fictional partner. Changes stay in this tab until you refresh. This preview sends no answers to a server.</p>
          <DialogClose className="close" aria-label="Close settings"><Icon name="close"/></DialogClose>
          <Button className="primary" onClick={() => {setAnswers(sample); setCurrent(questions[0]); setTab('Today'); setSettings(false)}}>Restore sample answers</Button>
        </DialogContent>
      </Dialog>
    </div></header>
    <main className="wrap">
      <TabsPanel value="Today">
        <div className="intro"><h1>Mika &amp; me</h1><time>{new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(today)}</time></div>
        <section className="landscape">
          <h2>{current.title}</h2>
          <p>{answer.source === 'guess' ? 'You’re still guessing. Try asking Mika directly.' : 'Pick up the conversation with Mika.'}</p>
          <blockquote>“{current.prompt}”</blockquote>
          <Editor featured question={current} answer={answer} save={saveFor(current)}/>
        </section>
        <div className="columns">
          <section><h2>What you’ve learned</h2>{list}</section>
          <section className="sources"><h2>How you know</h2>
            <div className="strip" aria-hidden="true">{counts.flatMap(c=>Array.from({length:c.count},(_,i)=><span className={c.key} key={c.key+i}/>))}</div>
            {counts.map(c => <div key={c.key}><i className={c.key}/>{c.label}<b>{c.count}</b></div>)}
          </section>
        </div>
      </TabsPanel>
      <TabsPanel value="Discover">
        <h1>Discover Mika</h1>
        <p>Choose a question to update what you know.</p>
        {questions.map(q=><section className="detail" key={q.id}><h2>{q.title}</h2>
          <Editor question={q} answer={answers[q.id]} save={saveFor(q)}/></section>)}
      </TabsPanel>
      <TabsPanel value="Insights">
        <h1>Insights</h1><p>Based on your answers about Mika.</p>
        {[current,...questions.filter(q=>q.id!==current.id)].map(q => {
          const a = answers[q.id]
          return <section className="detail" key={q.id}>
            <h2>{q.category}</h2>
            {a.source==='guess' ? <p>Check your guess first. Ask Mika, “{q.prompt}”</p> :
              a.values.map(value=><p key={value}>{tips[value]}</p>)}
            <Editor question={q} answer={a} save={saveFor(q)}/>
          </section>
        })}
      </TabsPanel>
      <footer>Design preview · Sample answers reset on refresh</footer>
    </main>
  </Tabs>
}
