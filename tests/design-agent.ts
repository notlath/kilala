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

async function run() {
  checkNames('Main navigation', 'Update answer', 'Preview settings')
  const opened = await agent.act({steps: [{ref: 'Update answer', action: 'press'}]})
  if (!opened.ok) throw Error(opened.error?.message)
  checkNames('Choose all that apply.', 'How do you know?', 'Save answer', 'Cancel')
  const saved = await agent.act({steps: [
    {ref: 'Choose all that apply', action: 'setValue', args: [['Time alone first']]},
    {ref: 'How do you know', action: 'setValue', args: ['They told me']},
    {ref: 'Save answer', action: 'press'},
  ]})
  if (!saved.ok) throw Error(saved.error?.message)
  if (!document.body.innerText.includes('Give Mika a little room.')) throw Error('Missing updated insight')
  const back = await agent.act({steps: [{ref: 'Main navigation', action: 'setValue', args: ['Today']}]})
  if (!back.ok) throw Error(back.error?.message)
  checkNames('Emotional needs Time alone first They told me')
}

window.addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => {
  const result = document.querySelector('#result')!
  run().then(() => { result.textContent = 'PASS' }, error => { result.textContent = String(error) })
})))
