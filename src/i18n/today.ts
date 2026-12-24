const en = {
  'today.title': '{nickname} & me',
  'today.start': 'Start with one question. You can guess for now.',
  'today.resume': 'Pick up where you left off.',
  'today.flagged': 'You wanted to ask {nickname} about this.',
  'today.next': 'One more question, whenever you’re ready.',
  'today.confirm': 'This one still needs confirming. Try asking {nickname} directly.',
  'today.done': 'Nothing left to do',
  'today.doneHint': 'People change. Come back and edit an answer whenever {nickname} tells you something new.',
}

const fil: Record<keyof typeof en, string> = {
  'today.title': 'Kami ni {nickname}',
  'today.start': 'Magsimula sa isang tanong. Puwedeng hula muna.',
  'today.resume': 'Ituloy kung saan ka huminto.',
  'today.flagged': 'Gusto mo itong itanong kay {nickname}.',
  'today.next': 'Isa pang tanong, kapag handa ka na.',
  'today.confirm': 'Kailangan pa itong kumpirmahin. Subukang tanungin si {nickname}.',
  'today.done': 'Wala ka nang kailangang gawin',
  'today.doneHint': 'Nagbabago ang mga tao. Bumalik at baguhin ang sagot kapag may bagong sinabi si {nickname}.',
}

export const today = { en, fil }
