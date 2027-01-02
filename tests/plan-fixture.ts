export const fakeEnvironment = {
  PLAN_ENABLED: '1',
  LIMITS: { getByName: () => ({ fetch: async () => new Response('ok') }) },
  PLAN_PRIMARY: 'fake-one',
  PLAN_SECONDARY: 'fake-two',
  AI: {
    async run(_model: string, input: { messages: { content: string }[] }) {
      const fil = input.messages[0].content.includes('Write in conversational Taglish')
      const steps = fil ? ['Pumili ng oras.', 'Subukan ang ideya.', 'Magkuwentuhan.']
        : ['Choose a time.', 'Try the idea.', 'Talk about it.']
      return { response: {
        introduction: fil ? 'Magplano ng oras na magkasama.' : 'Make time for each other.',
        steps: steps.map(text => ({ text, minutes: 15 })),
        prepare: [fil ? 'Isang tanong' : 'A question'],
        personalTouch: fil ? 'Tanungin ang partner mo kung ano ang gusto niya.' : 'Ask what your partner enjoys.',
        backup: fil ? 'Pumili ng ibang araw.' : 'Pick another day.',
      } }
    },
  },
}
