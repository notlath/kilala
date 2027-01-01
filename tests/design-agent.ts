import { createAgent } from '@ui-sdk/react/agent'

const agent = createAgent()
const visible = () => agent.snapshot().filter(entry =>
  !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')

function checkNames(...names: string[]) {
  const labels = visible().map(entry => entry.label)
  if (labels.some(label => !label) || names.some(name => !labels.includes(name))) {
    throw Error('Incorrect accessible names ' + JSON.stringify(labels))
  }
}

async function act(...steps: Parameters<typeof agent.act>[0]['steps']) {
  const result = await agent.act({steps})
  if (!result.ok) throw Error(result.error?.message)
}

async function waitFor(name: string) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (visible().some(entry => entry.label === name)) return
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  checkNames(name)
}

// Entries end with the day they were last updated, so they are found by how they start.
function refOf(start: string) {
  const entry = visible().find(({ label }) => label?.startsWith(start))
  if (!entry) throw Error('No entry starts with ' + start + JSON.stringify(visible().map(({ label }) => label)))
  return entry.ref
}

function checkText(...texts: string[]) {
  const missing = texts.filter(text => !document.body.innerText.includes(text))
  if (missing.length) throw Error('Missing text ' + JSON.stringify(missing))
}

async function run() {
  await waitFor('Start')
  checkNames('Language', 'Start')
  if (location.search === '?taglish') {
    await act(
      {ref: 'Language', action: 'setValue', args: ['Taglish']},
      {ref: 'Magsimula', action: 'press'},
    )
    await waitFor('Nickname')
    checkNames('Nickname', 'Pronouns (optional)', 'Magpatuloy')
    await act(
      {ref: 'Nickname', action: 'setValue', args: ['Mika']},
      {ref: 'Magpatuloy', action: 'press'},
    )
    await waitFor('I-save ang sagot')
    checkNames('Piliin ang lahat ng tugma.', 'Paano mo nalaman?', 'Note (optional)', 'I-save ang sagot', 'Kanselahin')
    await act(
      {ref: 'Piliin ang lahat ng tugma', action: 'setValue', args: [['Time alone muna']]},
      {ref: 'Paano mo nalaman', action: 'setValue', args: ['Sinabi niya sa akin']},
      {ref: 'I-save ang sagot', action: 'press'},
    )
    await waitFor('Baguhin ang sagot')
    checkNames('Pangunahing navigation', 'Settings', 'Baguhin ang sagot')
    checkText('Bigyan muna ng space si Mika', 'Sinabi niya sa akin')
    return
  }
  await act({ref: 'Start', action: 'press'})
  await waitFor('Nickname')
  checkNames('Nickname', 'Pronouns (optional)', 'Continue')
  await act(
    {ref: 'Nickname', action: 'setValue', args: ['Mika']},
    {ref: 'Continue', action: 'press'},
  )

  await waitFor('Save answer')
  checkNames('Choose all that apply.', 'How do you know?', 'Note (optional)', 'Save answer', 'Cancel')
  if (location.search === '?activities') {
    await act({ref: 'Cancel', action: 'press'})
    await waitFor('Main navigation')
    await act({ref: 'Main navigation', action: 'setValue', args: ['Discover']})
    await waitFor('Start: Emotional needs')
    await act({ref: 'Start: Emotional needs', action: 'press'})
    for (let step = 0; step < 5; step++) {
      await waitFor('Skip')
      await act({ref: 'Skip', action: 'press'})
    }
    await waitFor('Save answer')
    await act(
      {ref: 'Choose all that apply', action: 'setValue', args: [['Kind or encouraging words', 'Physical affection']]},
      {ref: 'How do you know', action: 'setValue', args: ['They told me']},
      {ref: 'Save answer', action: 'press'},
    )
    await waitFor('All sections')
    await act({ref: 'All sections', action: 'press'})
    await waitFor('Main navigation')
    await act({ref: 'Main navigation', action: 'setValue', args: ['Insights']})
    await waitFor('Edit answer')
    checkNames('Main navigation', 'Settings', 'Edit answer', 'Answer this question: What has Mika mentioned wanting?')
    checkText('Relationship activities', 'Share an encouraging word with Mika', 'Offer gentle physical affection', 'Questions to ask', 'Not answered yet')
    await act({ref: 'Answer this question: What has Mika mentioned wanting?', action: 'press'})
    await waitFor('Save answer')
    await act({ref: 'Cancel', action: 'press'})
    return
  }
  await act(
    {ref: 'Choose all that apply', action: 'setValue', args: [['Advice, if asked for']]},
    {ref: 'How do you know', action: 'setValue', args: ['It is my guess']},
    {ref: 'Save answer', action: 'press'},
  )
  if (location.search === '?retry') {
    await waitFor('Retry')
    checkNames('Retry', 'Use temporary session')
    await act({ref: 'Retry', action: 'press'})
  }
  await waitFor('Edit answer')
  checkText('When you’ve had a rough day, what helps you most?')

  await act({ref: 'Edit answer', action: 'press'})
  await waitFor('Save answer')
  await act(
    {ref: 'Choose all that apply', action: 'setValue', args: [['Time alone first']]},
    {ref: 'How do you know', action: 'setValue', args: ['They told me']},
    {ref: 'Save answer', action: 'press'},
  )
  await waitFor('Edit answer')
  checkText('Give Mika a little room', 'Time alone first', 'They told me')

  await act({ref: 'Main navigation', action: 'setValue', args: ['Today']})
  await waitFor('Emotional needs 1 of 7 answered')
  checkNames('Main navigation', 'Settings', 'Answer this question', 'Ask-list (0)', 'Add Mika’s birthday')
  checkText('How does Mika usually ask for support?', 'Time alone first', 'They told me: 1', 'It is my guess: 0')
  if (location.search === '?erase') {
    await act({ref: 'Settings', action: 'press'})
    await waitFor('AI plans')
    checkNames('AI plans', 'Delete all data')
    await act({ref: 'AI plans', action: 'toggle'})
    await waitFor('Delete all data')
    await act({ref: 'Delete all data', action: 'press'})
    await waitFor('Cancel')
    checkNames('Cancel', 'Delete permanently')
    await act({ref: 'Cancel', action: 'press'})
    await waitFor('Delete all data')
    await act({ref: 'Delete all data', action: 'press'})
    await waitFor('Delete permanently')
    await act({ref: 'Delete permanently', action: 'press'})
    await waitFor('Start')
    checkText('All Kilala data deleted.')
    return
  }

  await act({ref: 'Main navigation', action: 'setValue', args: ['Discover']})
  await waitFor('Start: Important dates')
  await act({ref: 'Start: Important dates', action: 'press'})
  await waitFor('Save answer')
  checkNames('Month', 'Day', 'Year (optional)', 'Note (optional)', 'All sections', 'Save answer', 'Skip')
  await act(
    {ref: 'Month', action: 'setValue', args: ['February']},
    {ref: 'Day', action: 'setValue', args: ['29']},
    {ref: 'Save answer', action: 'press'},
  )
  await waitFor('Next')
  await act({ref: 'All sections', action: 'press'})
  await waitFor('Continue: Important dates')
  checkText('February 29')

  await act({ref: 'Start: Food and dining', action: 'press'})
  await waitFor('Your list')
  checkNames('Your list', 'How do you know?', 'Note (optional)', 'All sections', 'Save answer', 'Skip')
  await act(
    {ref: 'Your list', action: 'setValue', args: ['Sinigang']},
    {ref: 'How do you know', action: 'setValue', args: ['It is my guess']},
    {ref: 'Save answer', action: 'press'},
  )
  await waitFor('Next')
  checkText('What are your favorite foods or comfort dishes?', 'Is this what Mika likes, or what you like?')
  await act({ref: 'All sections', action: 'press'})
  await waitFor('Continue: Food and dining')
  checkText('Sinigang', 'What are your favorite foods or comfort dishes?', 'Is this what Mika likes, or what you like?')

  await act({ref: 'Settings', action: 'press'})
  await waitFor('Save details')
  checkNames('Nickname', 'Pronouns (optional)', 'Language', 'Save details')
  await act(
    {ref: 'Nickname', action: 'setValue', args: ['Miks']},
    {ref: 'Pronouns (optional)', action: 'setValue', args: ['She / her']},
    {ref: 'Save details', action: 'press'},
  )
  await waitFor('Continue: Food and dining')
  checkText('Discover Miks')

  await act({ref: 'Main navigation', action: 'setValue', args: ['Insights']})
  await waitFor('Budget for this plan')
  checkNames('Budget for this plan', 'Time you have')
  await act({ref: 'Budget for this plan', action: 'setValue', args: ['Free']})
  await waitFor('Show any budget')
  checkText('these removed all of them')
  await act({ref: 'Show any budget', action: 'press'})
  await waitFor('Show 4 more: Questions to ask')
  await act({ref: 'Show 4 more: Questions to ask', action: 'toggle'})
  await waitFor('Show fewer: Questions to ask')
  await act({ref: 'Show fewer: Questions to ask', action: 'toggle'})
  await waitFor('Show 4 more: Questions to ask')
  await act({ref: 'Main navigation', action: 'setValue', args: ['Discover']})
  await waitFor('All sections')
  await act({ref: 'All sections', action: 'press'})
  await waitFor('Whose answers?')

  await act({ref: 'Whose answers?', action: 'setValue', args: ['Me']})
  await waitFor('Start: Emotional needs')
  checkText('About you')
  await act({ref: 'Start: Emotional needs', action: 'press'})
  await waitFor('Save answer')
  if (visible().some(entry => entry.label === 'How do you know?')) throw Error('A self-report asked for a source')
  await act(
    {ref: 'Choose all that apply', action: 'setValue', args: [['Physical comfort']]},
    {ref: 'Save answer', action: 'press'},
  )
  await waitFor('Next')
  checkText('When you have a hard day, what helps you most?')
  if (visible().some(entry => entry.label === 'Ask my partner')) throw Error('Me offered to ask the partner')
  await act({ref: 'All sections', action: 'press'})
  await waitFor('Whose answers?')
  await act({ref: 'Whose answers?', action: 'setValue', args: ['Us']})
  await waitFor('You said Physical comfort')
  checkNames('Miks told you Time alone first', 'Your guess about Miks Sinigang', 'Answer about yourself')
  checkText('You and Miks', 'Different answers', 'What are your favorite foods or dishes?')
  await act({ref: 'You said Physical comfort', action: 'press'})
  await waitFor('Save answer')
  await act(
    {ref: 'Choose all that apply', action: 'setValue', args: [['Time alone first']]},
    {ref: 'Save answer', action: 'press'},
  )
  await waitFor('You said Time alone first')
  checkText('Same answer')

  await act({ref: 'Main navigation', action: 'setValue', args: ['Today']})
  await waitFor('Food and dining 1 of 6 answered')
  checkText('Which cuisines does Miks enjoy?', 'Birthday', '3 of 52 answered', 'They told me: 1', 'It is my guess: 1', 'Facts, no source needed: 1')
  await act({ref: refOf('What are Miks’s favorite foods or dishes?'), action: 'press'})
  await waitFor('Save answer')
  await act(
    {ref: 'How do you know', action: 'setValue', args: ['They told me']},
    {ref: 'Save answer', action: 'press'},
  )
  await act({ref: 'Main navigation', action: 'setValue', args: ['Today']})
  await waitFor('Food and dining 1 of 6 answered')
  checkText('3 of 52 answered', 'They told me: 2', 'It is my guess: 0')

  await act({ref: 'Emotional needs 1 of 7 answered', action: 'toggle'})
  await act({ref: refOf('When Miks has a hard day'), action: 'press'})
  await waitFor('Ask my partner')
  await act({ref: 'Ask my partner', action: 'toggle'})
  await act({ref: 'Cancel', action: 'press'})
  await waitFor('Ask-list (1)')
  await act({ref: 'Ask-list (1)', action: 'press'})
  await waitFor('Remove from ask-list: When Miks has a hard day, what helps most?')
  checkNames('Things I still want to learn', 'Write your own questions')
}

window.addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => {
  const result = document.querySelector('#result')!
  run().then(() => { result.textContent = 'PASS' }, error => { result.textContent = String(error) })
})))
