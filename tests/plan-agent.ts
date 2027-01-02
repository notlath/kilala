import { createAgent } from '@ui-sdk/react/agent'

export function planControls() {
  return createAgent().snapshot().map(entry => entry.label)
}
