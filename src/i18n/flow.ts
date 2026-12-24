const en = {
  'flow.position': 'Question {current} of {total}',
  'flow.answered': '{answered} of {total} answered',
  'flow.start': 'Start: {section}',
  'flow.continue': 'Continue: {section}',
  'flow.review': 'Review: {section}',
  'flow.sections': 'All sections',
  'flow.back': 'Back',
  'flow.next': 'Next',
  'flow.skip': 'Skip',
  'flow.finish': 'Finish section',
}

const fil: Record<keyof typeof en, string> = {
  'flow.position': 'Tanong {current} sa {total}',
  'flow.answered': '{answered} sa {total} ang may sagot',
  'flow.start': 'Simulan: {section}',
  'flow.continue': 'Ituloy: {section}',
  'flow.review': 'Balikan: {section}',
  'flow.sections': 'Lahat ng section',
  'flow.back': 'Bumalik',
  'flow.next': 'Susunod',
  'flow.skip': 'Laktawan',
  'flow.finish': 'Tapusin ang section',
}

export const flow = { en, fil }
