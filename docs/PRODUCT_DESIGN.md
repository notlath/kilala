# CMPTBL product design

[Open the three-screen design board](design-board.html) locally in a browser. The fictional screens illustrate one interaction. Only the navigation between examples is active.

## Interactive study
 
![Today in the interactive study](today.png)

The image shows the original sample preview. The app now starts empty: run `npm run dev`, choose Start and enter a nickname to reach the first question. Answers are saved in this browser and survive a refresh.

The [initial board](design-board.html) is a historical visual reference. The app uses UI SDK tabs, dialogs, fields, checkbox and radio groups and buttons. Its cream background, pine text and original landscape carry the board’s identity into a working layout. Navigation moves to the bottom at 850px. Focus returns on dismissal, selectable rows include their labels and reduced motion suppresses the entry transition. No agent tools are registered on the public page.

`npm run test:e2e` includes a UI SDK agent journey that onboards a guest and corrects a guess. To watch it, visit `/tests/design-agent.html` on the development server in a browser profile with no saved guest. The remaining sections describe the intended product.

## The first useful moment

A person can arrive alone, realize they are guessing, and leave with a question they feel comfortable asking. After a conversation they can see exactly how the answer changes a suggestion. This is the first journey to build and evaluate. A partner invitation, chart, account or AI call must never interrupt it.

**Welcome → Start → nickname → Continue.** Show “For adults 18+. Saved in this browser. Anyone using this browser profile may see your answers. Clearing site data can erase them.” Offer a language selector and optional pronouns. Focus the nickname field when the form opens. Continue directly to the first preference question. Avoid a permissions tour.

## Navigation and screen contracts

Use labeled bottom navigation for Today, Discover, Insights and, from phase 4, Journal. Settings is reachable from every main header. Use centered tabs in the header on wide screens. Preserve scroll and focus when returning. Avoid nested tabs. Ask CMPTBL opens from a labeled action in the relevant context starting in phase 3. No floating chat button over reading or input controls.

| Destination | Primary action | Empty or restricted state |
|---|---|---|
| Today | Resume one unfinished question, revisit a guess or prepare for the next occasion. Show one primary task, then progress and ask-list. | Start with one recommended question. No score, streak or pressure to finish. |
| Discover | Choose My Partner, Me or Us. Browse sections, edit answers and open optional charts. | Me is optional. Us shows missing answers as open questions. Keep user and partner answers attributed separately. |
| Insights | Open an explained suggestion, see its sources, edit the answer or request a plan. | Show discovery questions when no eligible suggestion exists. Keep generic help and safety footers outside personalized results. |
| Journal | Write privately, browse milestones or rate an activity. | A blank entry needs no AI. Ask before sharing a selected passage. Keep the cursor above the phone keyboard. |
| Settings | Language, device storage, consent, memory, deletion and later account controls. | Clearly distinguish guest storage, temporary sessions and future synced accounts. |

## Reference interaction for phase 1

| State | Screen behavior | Data consequence |
|---|---|---|
| Unanswered | “When Mika has a hard day, what helps most?” Offer all six choices from S4, custom input, Skip and Ask my partner. | Skip makes no edit. An ask-list flag requires no answer. |
| Draft | Select “Advice, if asked for”. Ask “How do you know?” with three unselected source options. | Keep incomplete choices in the draft. Save the complete value and source together. |
| Guess | Label “It is my guess”. Offer “When you’ve had a rough day, what helps you most?” | Show a question only. Do not advise offering solutions. |
| Reviewed | Edit the value to “Time alone first” and explicitly select “They told me”. | Save on confirmation of the edit. Remove the resolved prompt if requested. Keep the same question ID and coverage count. |
| Explained | “Give Mika a little room.” Show the answer, source and Edit link immediately below the suggestion. | Recompute support.matched. Stale suggestions disappear. A saved AI plan stays, marked as out of date, when a preference it used changes. It is deleted with an explanation when an answer change makes its idea ineligible or when a food restriction, dislike or boundary changes. |

The board shows a condensed edit state. Use checkboxes for multiple choices and a radio group for one source. If selected preferences have different evidence, ask the user to save only choices supported by the selected source. The current questionnaire stores one source per answer.

## Optional experiences

- **Charts.** Place “For entertainment only” and uncertainty above the reading. Provide an equivalent navigable list for the wheel. Explain missing angles in plain language. A reflection opens an unanswered question. Never preselect an answer or show a compatibility score.
- **AI plans.** Follow PRD J12. The review screen shows each detail with a checkbox, then **Send** and **Keep original suggestion**. The Taglish version needs review by fluent speakers. Draft wording, pending legal review:

  > **Review what will be sent**
  > Kilala will send only the details below to Cloudflare, which runs the AI that writes your plan. Cloudflare says it doesn't use them to train AI or keep them afterward, except in limited legal cases.
  > These details are about your partner. Consider asking if they're okay with this.
  > We left out the nickname you saved, but we can't detect every name. Untick anything you don't want to send. Once sent, it can't be taken back.
- **Ask CMPTBL.** Show the mode and a “Review what will be sent” sheet with provider, editable selections, purpose and retention information. Separate chart, answer, history and journal permissions. “Use local reading” or “Keep original suggestion” remains available. On a mode switch start a clean context.
- **Journal and reminders.** Preview the next occurrence, time zone and delivery behavior before confirmation. Say “Shown when you open CMPTBL” for in-app reminders. Offer neutral wording on shared devices. Never turn a journal entry into a preference on its own.
- **Accounts.** Keep guest access visible. Preview what sync will copy. In partner sharing, preview recipient and exact answers and offer revocation. Exclude journal text, private notes and chat history.

## Visual system and language

Use warm paper (#FFFEF9), pine ink (#183E35), deep green actions (#184E40) and a restrained landscape motif. Reserve amber for guesses and sage for confirmed details. Give observed facts a neutral outline. Always include source text. Use a system sans face for reading and controls, Georgia or a local serif for short prompts. Base text 16px with 1.5 line height, headings 28–36px, 8px spacing rhythm, 16–24px gutters and 44px minimum action targets. Avoid relying on hover or motion.

Keep forms in one column up to 640px. From 960px allow a second contextual pane for explanations. Keep actions reachable at 320px, with text zoom and the software keyboard visible. Use semantic headings, visible focus, error summaries, polite save announcements and reduced-motion preferences. Verify against [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).

| Intent | English | Taglish draft |
|---|---|---|
| Invite a question | What helps you after a hard day? | Kapag stressful ang araw mo, ano ang nakakatulong sa ’yo? |
| Mark uncertainty | It is my guess | Hula ko lang |
| Confirm source | They told me | Sinabi niya sa akin |
| Save failure | Couldn’t save. Your draft is still here. | Hindi na-save. Nandito pa ang draft mo. |

Translate complete messages with named placeholders. Keep user text unchanged. Review both languages with Philippine speakers before release. Require locale parity and stable IDs during continuous integration.

## Failure and recovery

- **Offline** — keep local editing available. If chart data has never downloaded, say what is missing. Avoid endless spinners.
- **Storage failure** — show the unsaved draft with Retry. Never navigate away as though the save succeeded.
- **Concurrent edit** — show the stored value and the draft, each with its source. Let the user explicitly choose.
- **Deletion** — name the affected person and dependent data, keep Cancel prominent and confirm only after completion. Describe remote retention limits separately.

## Usability study

Use fictional records. Ask participants to flag a question, replace a guess after hearing a different answer, explain the resulting suggestion and erase the birth details while preserving preferences. Repeat in Taglish. Observe where they hesitate and whether they mistake a reading for evidence. Require redesign if a participant cannot tell what leaves the device. This study has not been run.
