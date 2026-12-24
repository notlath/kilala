# Kilala Phase 1 release evidence

**Hold for verification.** The tested application is **22f1c82a63e6f4783df89f332f6d25ec04fa4a97** on 24 December 2026, including language parity 2af7114 and fixes f5c77fe and 8e9609d. Part A began at 947d26e. The verification record and additional bilingual tests follow the application commit without changing its assets. [Philippine speaker approval of the 20 review strings](../TAGLISH_REVIEW.md) remains a release blocker. Do not infer mobile, assistive technology or speaker approval from desktop tests.

## Scope and traceability

Numbers after a ticket are its acceptance checkboxes in GitHub order. Browser references are under `tests/` with the suffix `.spec.ts`. Unit references start with `catalog/` or `recommend/` under `src/` and end in `.test.ts`. Line numbers point at the relevant scenario, fixture or assertion. Evidence is scoped to the stated inputs. “Not proven” means the full claim still needs evidence, even where a narrower assertion passed. See execution log below for which checks ran. Parent stories 1–6 concern onboarding, 7–18 discovery, 19–27 Today and comparisons, 28–38 ideas and 39–48 persistence, privacy, accessibility and language.

| PRD | Evidence and limits |
|---|---|
| AC1 | onboarding:11 and release. Start, fill nickname, Continue opens the question. No account. |
| AC2 | onboarding:11,22 rejects blank input. questionnaire:294 walks every partner section, triggers validation then advances without answers and checks the catalog count. Me is optional. |
| AC3 | catalog/catalog:9 rejects a ninth question in any section. |
| AC4 | catalog/catalog:79,98,120,192 and questionnaire:25,91 cover source rules. today and insights-rules:7 show text labels. Not proven on every recommendation. |
| AC5 | onboarding:49 checks restored choices, note and source. ask-list:30 checks membership. upgrade:84 covers response types. Not proven for every persisted row across every restart. |
| AC6 | needs:33, questionnaire:68,156,253 and ask-list:215 cover edit and clear paths. Not proven by hand for every ID. |
| AC7 | release checks all object-store counts including settings, web storage, cookies, cache names and worker registrations. erase:58 preserves unrelated data. Empty schema remains. Concurrent public shell registration remains a caveat. |
| AC8 | recommend/insights:131 checks six categories with reasons. recommend/ideas:32,154 checks matching and unsupported inputs. Generic questions are distinct. Not an exhaustive check of all outputs. |
| AC9 | recommend/recommend:60, recommend/ideas:122 and hard-day:40 check guess prompts and warnings. Not proven for every mixed-evidence combination. |
| AC10 | activities-discovery:8 and recommend/recommend:32,38 check starters and absence of reasons, including facts alone. |
| AC11 | release and privacy:4 inspect synthetic guest traffic. No chart, provider or consented transmission in Phase 1. |
| AC12 | accessibility:31, questionnaire:294 and visual walkthrough below. Limited to sampled states. |
| AC13 | accessibility:68, questionnaire:272,334 and keyboard findings below. Universal focus visibility not proven. |
| AC14 | accessibility:31 and questionnaire:294 check axe WCAG tags through 2.2 AA. Not proven for every state or criterion. |
| AC15 | recommend/recommend:255 and recommend/ideas final test screen selected wording. Full human content review not proven. Zodiac deferred. |
| AC16 | recommend/insights:139 compares outputs with changed demographics, birth year, presentation and self answers. No chart input. |
| AC24 | me:35,75 and us:47,85 distinguish omitted, differing and shared answers without requiring Me. |
| AC27 | catalog/dashboard:21–55 and today:108,161 check ignored flags, source correction and clearing. me:75 excludes self. Readings deferred. |
| AC33 | release compares persisted answer rows including sources, membership and derived IDs on both switches, with the first three visible titles per category checked against ordered rules. bilingual:107 checks expanded counts and filter state. recommend/insights:139 compares outputs. AI deferred. |

## Ticket criteria

Every #2–15 ticket ends in the same two requirements. **T** means test-first chronology is not proven by a green snapshot. Check build and regression results below. **L** means bilingual design, keyboard, narrow viewport and agent coverage are not fully proven for every control. See Part B for exercised scenarios. These limits apply individually to the numbered rows below.

| Ticket and criterion | What the evidence establishes |
|---|---|
| #2.1 | onboarding:4–22 checks adult and browser notices, nickname and three actions. |
| #2.2 | onboarding:39,63 checks pronouns and language. catalog/catalog:20,26 and upgrade check stable IDs and versions. |
| #2.3 | onboarding:28,49 and store:51 check starter-only content, multi-choice retention and abort after put. |
| #2.4 | hard-day:40 and release replace advice with space and remove the obsolete question. |
| #2.5 | design-agent:4 awaits the harness result. release inspects traffic separately. |
| #2.6 | T |
| #2.7 | L |
| #3.1 | offline:14 edits offline in both locales, reopens and scans cached bodies, URLs and logs. release broadens the scan. |
| #3.2 | store:51 aborts after write success. recovery:41,124 keeps drafts for retry or temporary use. |
| #3.3 | recovery:7 compares values and sources twice, including an intervening third edit. questionnaire:171 covers stale clears. |
| #3.4 | upgrade:25,48,84 checks blocking, injected abort and seed preservation. offline:62,91 checks failed candidate and waiting worker. Real old-client rollout not proven. |
| #3.5 | T |
| #3.6 | L |
| #4.1 | erase:32 checks notice content. privacy:4 and release inspect outgoing traffic. |
| #4.2 | erase:32,58 snapshots cancellation and unrelated storage. release includes a filter and all stores. |
| #4.3 | erase:106,126,159 plus late completion, persisted pageshow and return without channel. Live background views can remain until visible without a channel. |
| #4.4 | erase fault cases simulate blocked, incomplete and partial cleanup with retry. release inspects state after success. |
| #4.5 | T |
| #4.6 | L |
| #5.1 | questionnaire:25,68,253,294 exercises actual input shapes and a dedicated text harness. catalog/catalog:9 checks section cap. |
| #5.2 | catalog/catalog:139 onward checks 280 characters, 20 × 60 entries, malformed values and leap days. questionnaire:68,97 checks recovery. |
| #5.3 | questionnaire:25,68,91,117 checks no default, facts and draft isolation. catalog/catalog:120 checks prohibited sources. |
| #5.4 | questionnaire:117–171 checks skip, resume and removal of persisted guidance. insights:122 checks old evidence. |
| #5.5 | T |
| #5.6 | L |
| #6.1 | catalog/catalog:26–97 and questionnaire:294 cover section configuration and skip. Independent item-by-item parity with the questionnaire is not proven. |
| #6.2 | needs:33,136 checks response changes and pronoun edits with unchanged evidence. |
| #6.3 | needs:79,107 and us:47 check prompts, uncertainty and lack of permission. |
| #6.4 | catalog/catalog:9, onboarding:49 and hard-day:40 verify cap, reload and original correction. |
| #6.5 | T |
| #6.6 | L |
| #7.1 | catalog/catalog:213–247 checks option IDs and policies. favorites-gifts:96 exercises structured and custom choices. |
| #7.2 | catalog/catalog:248 rejects guesses and observations. favorites-gifts:15 checks one source, note description and reload. |
| #7.3 | favorites-gifts:43,83 checks positive and negative projection cases. |
| #7.4 | favorites-gifts:96 and recommend/ideas:44 and unmatched-text case distinguish explicit tags and verbatim text. |
| #7.5 | T |
| #7.6 | L |
| #8.1 | questionnaire:68 and ask-list:161,215 exercise optional year, named dates and own questions. No chart or reminder code required. |
| #8.2 | ask-list:30 checks 0 of 7 and exactly one flagged question after reload. |
| #8.3 | ask-list:30,58 checks removal preserves answer and clear preserves flag. |
| #8.4 | hard-day:40 and questionnaire:68 check corrected guess and invalid leap dates. ask-list:215 removes and clears named dates. |
| #8.5 | T |
| #8.6 | L |
| #9.1 | catalog/self:6,16 checks 42 IDs, omitted set and unique titles per locale. Partner-only journey in hard-day. |
| #9.2 | me:35 checks null source, edit, skip, clear and reload. ask-list checks no self flag. |
| #9.3 | me:75 and recommend/insights:139 compare progress and ranked results with self inputs. |
| #9.4 | T |
| #9.5 | L |
| #10.1 | us:47 checks labelled sides and explicit uncertainty. |
| #10.2 | us:47 checks seven pairs, Korean and Ilocano overlap, missing sides and no verdict on a guess. |
| #10.3 | us:85,127 changes answers through editors and another tab. us:47 excludes score wording on sample pairs. |
| #10.4 | T |
| #10.5 | L |
| #11.1 | recommend/recommend:60–205 and insights-rules:7 exercise channel, timing, pattern, good news, load and stress cases. |
| #11.2 | insights-rules:7, needs:107 and recommend/recommend source tables check warnings and restrictions. |
| #11.3 | insights-rules:7 checks no Because in generic help and therapy footer. recommend/recommend:249 checks separation. |
| #11.4 | recommend/recommend:206–249 compares ordering, demographic changes and removed answers. recommend/insights:139 adds presentation. |
| #11.5 | T |
| #11.6 | L |
| #12.1 | recommend/catalog/catalog:10 checks counts and unique IDs, its final case checks bilingual strings. 40 dates and 25 gifts. recommend/ideas:58–76 varies budget and time. plan-ideas:16,120 checks retained filters and translated UI. Not proven for every persisted combination. |
| #12.2 | recommend/ideas:32–101 exercises warning, exclusions, distance and score suppression. |
| #12.3 | recommend/ideas:44,107–154 and final unmatched case check exact tags and ordering. Source review of src/recommend/ideas.ts shows 3/2/1 by provenance, strongest source then sum then input order. |
| #12.4 | recommend/ideas:176,243,261,305–330 checks effort, wishes, no gifts, day 30 vs 31, occasion priority and empty plans. |
| #12.5 | plan-ideas:16,51 checks Thai evidence, live count and removing a blocker. Not proven on every idea. |
| #12.6 | T |
| #12.7 | L |
| #13.1 | recommend/recommend activity tables through line 339 vary provenance for thanks, reciprocity, caring, shared time and conflict. |
| #13.2 | recommend/recommend:368,435,459 checks gap reasons, priority, deduplication and resolution. |
| #13.3 | activities-discovery:8 checks one opening action, starter and absence of invented reasons. |
| #13.4 | activities-discovery:23,113 uses edits and flags, checks stale prompts disappear. |
| #13.5 | T |
| #13.6 | L |
| #14.1 | insights:40,65 checks headings, at most three and keyboard expansion. release checks each category has a card. |
| #14.2 | recommend/insights:35–94 rotates and reverses inputs, checks factor and source priority. recommend/ideas:107,144 checks ties. |
| #14.3 | recommend/insights:131 checks stale reasons across six categories. insights:81,122 checks changes and old evidence. |
| #14.4 | insights:109 and recommend/insights:95–129 cover fallback and exclusion. activities-discovery:8 covers empty. |
| #14.5 | insights:40 covers both languages. recommend/insights:139 compares order against metadata changes. Astrology deferred. |
| #14.6 | T |
| #14.7 | L |
| #15.1 | today:59,126,161,181 checks one empty next step, priority and dates. release reopens the ask-list count. |
| #15.2 | catalog/dashboard:21–55 and me:75 exclude flags and self, hold coverage steady after source correction. |
| #15.3 | today:59,108 edits birthday and clears answers. Counts and reload checked. |
| #15.4 | today:161,203 exercises last guess and three profile sizes. catalog/dashboard:47 checks source redistribution. |
| #15.5 | T |
| #15.6 | L |

## Ticket #17

| Criterion | Evidence and remaining gap |
|---|---|
| #17.1 | release bilingual offline journey with real controls, all six sections, flag, Me, Us and clean erase. PRD matrix above. |
| #17.2 | release synthetic trace, storage counts and table of fault injection below. Not a proof about unobserved browser internals. |
| #17.3 | Browser suite, agent and axe cases plus keyboard and screenshot review below. Not met in full. Real devices and screen readers still open. |
| #17.4 | Emulated measurements and load ranges below. Representative phone measurement not proven. |
| #17.5 | Environment, commands, residual risks and decision in this record. |
| #17.6 | keyboard-viewport and reflow failed before their corresponding fixes. See final regression log. |
| #17.7 | No new copy or hand-rolled controls. Rechecked both languages and shared interactions. Human approval pending. |

## Production privacy and failure probes

Use a fresh browser context. Each production release test begins with nickname only, saves a guess with a note containing spaces, plus and ñ, confirms a correction, flags an unanswered item, saves a self-report and compares in Us. Single and multiple custom choices, lists, birthday and a labelled occasion exercise the other available value shapes. There is no standalone free-text partner question. The nickname and notes exercise text. It disables networking for the reload and checks all six category sections for actual cards. It sets a budget, reconnects and erases.

Inspect context requests including worker fetches with all headers, URLs, method and body. Reject unexpected origins, methods, queries, payloads or sockets. Instrument beacon calls, sent frames, context console and errors, title changes, History API writes and Chromium navigation entries. Search literal, percent, form and base64 representations of synthetic markers and the opaque partner ID, including cache URLs and bodies for unique guest markers. Shared catalog literals are expected inside public JavaScript. This is synthetic coverage, not proof against arbitrary encoding, browser internals or every action. A new context has no unrelated origin data. After success expect five zero counts, zero worker registrations, caches, cookies and local/session storage keys. See erase:58 for retention of unrelated storage.

| Injected condition | Evidence and expected result |
|---|---|
| Answer and clear quota | recovery:41,124 and questionnaire:202. Draft survives, failed clear rolls back deletion when marker put fails. |
| Flag and plan quota | ask-list:199 keeps note and unchecked toggle. plan-ideas:104 keeps selection locally and reload restores default. |
| Resume quota | release denies the next settings write. Navigation works and the answer survives reload. Position is best effort, no saved claim for it. |
| Language and profile quota | recovery:77 offers retry. needs:163 retains details. release also fails profile add after workspace add and checks a single workspace after retry. |
| Interrupted upgrade | upgrade injects abort after clear and asserts version 1, original row and no extra store. |
| Competing tabs | recovery:7 re-compares a second competing revision. store:51 aborts after request success. |
| Erase during pending write | erase pauses opening in a stale tab without BroadcastChannel and checks snapshots after release. Late completion, self and partner paths have separate cases. |

## Keyboard and visual review in both languages

Desktop Chromium, reduced motion enabled. Keyboard walk through Start, focused nickname, Enter, first editor, Escape back to its trigger, reopen, Space on a checkbox and source, Tab to Note, type, Save, Insights, arrow to Discover, Continue, Skip, Back, All sections, Me, Us, Settings, deletion confirmation, Escape twice, Today and the ask-list including its own-question editor. Checked named buttons, checkbox, radio, textbox, tab and dialog roles. Delete defaults to Cancel and returns to Delete all data then Settings. The ask-list returns focus to its trigger. A status region contains the save confirmation. Focus moves to main without an outline after saving. This landmark is not a keyboard action. Check announcement and orientation with screen readers before sign-off. This checks the DOM only. Screen-reader speech, virtual cursor navigation and platform focus announcements remain untested.

Reviewed viewport captures of welcome, Today, answer dialog, Discover, Me, Us, Insights and Settings at 320×600, 390×800 and 1280×800. The 320 CSS pixel viewport approximates 400% reflow from 1280, not native browser zoom. Also checked 320 and 640 CSS pixels with the root font at 200%. No document, main or dialog horizontal overflow in the final samples. One main and one h1 in each sampled document, no running animations under reduced motion. On the sampled screens the visible controls and enclosing labels measured at least 44×44. Hidden form-proxy inputs measured 1×1. This does not establish all hit regions or spacing. Sampled keyboard outlines were 3px. Forced colors retained a distinct outline on Cancel but washed out the backdrop, leaving unrelated Settings content visible behind the confirmation.

At 320×600 the welcome text pushes Start below the fold. The narrow editor requires scrolling past the choices to reach source and Save. Bottom navigation cuts across the next section at some scroll positions. The 390 view is easier to scan. Desktop Today uses the landscape well, but Discover and Insights leave a large blank area on the right. The first screen after confirming hard-day support starts with unrelated communication questions. The actual corrected guidance is lower down. At 320px the Taglish Today question leaves a question mark on its own line, and at twice the text size the subject names can wrap within words. None of these observations by itself proves an unreachable action.

## Measurements

Pond Linux x86_64, 16 logical CPUs, Node 26.15.1, npm 12.2.3, Playwright Chromium 161.0.8219.4 headless. Desktop emulation at 390×844 with 4× CPU slowdown. Local HTTP server, precompressed gzip responses from dist, page CDP network emulation at 500,000 bytes/s each way and 150 ms latency. A page CDP session does not enforce the same network shaping on a separate worker target. This is a repeatable desktop proxy, not a real Android or mobile network result. The gateway and journal are future-phase work.

Use `npm run build` then `PORT=5209 node scripts/phase-1.mjs en` and `PORT=5209 node scripts/phase-1.mjs fil` sequentially. Each uses 20 empty contexts in one browser. Measure from navigation start through automated Start, nickname and Continue to a successful actionability trial on the first checkbox. Taglish also selects the language. No human think time. Cold means fresh HTTP cache, worker and storage, not a new OS process. In the final context seed all 53 catalog rows including the guest question list, reload, then change the hard-day note 100 times through Today. Time from click to committed status mutation plus two animation frames for a paint opportunity. No 1,000 journal entries until Phase 4. Use nearest rank (15th cold, 95th save). Each run prints sample values, load and first request breakdown.

| Artifact | One-minute load during cold runs | p75 question ≤ 2500 ms | p95 save ≤ 200 ms | Initial JS ≤ 200 KiB | Worker downloads |
|---|---|---:|---:|---:|---:|
| 947d26e English preliminary | 3.58–4.42 | 1580 ms | 120 ms | 182.20 KiB upper bound | 243.38 KiB |
| f5c77fe English repeat | 3.46–5.00 | 1730 ms | 155 ms | 179.63 KiB | 243.53 KiB |
| 9f56736 English | 1.68–2.35 | 1545 ms | 112 ms | 179.80 KiB | 243.66 KiB |
| 9f56736 Taglish | 1.53–1.84 | 1594 ms | 104 ms | 179.80 KiB | 243.66 KiB |
| 22f1c82 English | 1.71–2.22 | 1529 ms | 99 ms | 179.80 KiB | 243.69 KiB |
| 22f1c82 Taglish | 1.68–2.25 | 1580 ms | 95 ms | 179.80 KiB | 243.69 KiB |

The initial harness timed out on a closed Today section after 20 cold trials. It yielded no save statistic. Opening Emotional needs before each edit fixed the harness. The preliminary run counted worker-served page resources as downloads too. Subsequent runs exclude them. On 22f1c82 each first visit fetched 184,112 compressed page JavaScript bytes. Worker installation makes 20 requests including sw.js and precache, another 249,534 compressed bytes including 239,676 JavaScript bytes and a second copy of the entry bundle. This can overlap onboarding. The separate 200 KiB startup budget passes, while total cold JS traffic including offline installation is about 414 KiB. Sizes use response Content-Length excluding headers. These are measured local gzip sizes, not a CDN guarantee.

One-minute loads after the six completed save loops were 4.23, 6.70, 1.92, 1.72, 2.20 and 1.74 respectively. The busier English measurement was repeated after integration. All completed runs are included. No isolated regression can be inferred across changed artifacts and host loads. No real-device performance result is available.

## Part B privacy and language checks

Switch from the starting locale to the other one and back offline after populating the profile. Compare every raw answer including revision, source, note, date and subject, plus the independent flag list. Derive ordered recommendation IDs using the checked-out engine and one fixed reference time. Match actual displayed article headings in sequence against the translated first three items of each category and compare the displayed date and gift totals. IDs are not exposed in the production DOM. This checks agreement between the engine and rendered titles, not direct observation of hidden React keys. The bilingual spec separately checks expanded state, plan filters and draft preservation. The release spec checks that the old-language deletion notice appears on English Welcome even in the Taglish run.

In an isolated Chromium production tab, used a synthetic random nickname, note and partner UUID. Opened delete confirmation in Taglish. After an explicit GC, counted heap snapshot strings containing each marker via the Chromium HeapProfiler domain. Before confirmation the counts were 146, 1 and 1. After the notice and a 700 ms settle, GC and snapshot returned 0, 0 and 0. After Start the counts remained zero. This is sample evidence about reachable strings in the page heap, not secure erasure of all memory or browser-managed copies. No heap was persisted. The workspace is keyed by reset count. src/session.ts retains a notice key and locale alongside that count. The production journey also checks an empty DOM and starts a second guest in the same page without reload, checking blank nickname, note, choices, flags, saved content and answer rows. The old message language is intentionally retained until the user picks a language. No previous guest data was observed.

## Defects and release decision

1. **High, fixed in f5c77fe.** After keyboard entry in Note, shrink 390×800 to 390×320. In dialog and section the field had intersection ratio 0. The dialog note spanned y=411–478. Scroll the active input into view only when outside the resized visual viewport. Both cases now keep focus, text and full intersection. The final walk put the top near y=127. Validate native keyboard behavior on hardware.
2. **Medium, fixed in 8e9609d and 22f1c82.** At 320px with 200% root font, the Insights tab had only 77% intersection and the subject control exceeded the available width. Reducing padding exposed a 42.14px Today target and Taglish overflow up to 46px in Insights. Preserve 44px minimum widths and allow long text to wrap. Reflow now asserts both languages, viewport containment, default tab targets and document width.
3. **Low, visual follow-up.** The first visible heading on Insights after correcting a hard-day preference can concern a different topic. Consider focusing or linking directly to the changed guidance. At enlarged text consider wrapping the subject selector between controls rather than splitting short words. In forced colors consider a system-color border on modal sheets to distinguish underlying content.

**Release remains blocked.** Obtain fluent Philippine speaker review and approval of all draft text, starting with the 20 strings in the review guide. Exercise iOS Safari and Android Chrome, native software keyboards, screen readers, zoom and manual WCAG criteria before release. Check real midrange phone timing. No physical devices, Firefox, Safari, native screen-reader speech or human language review were available here. Automated checks cannot establish those results. The desktop keyboard walk covered primary screens and common dialogs, not every exceptional recovery, conflict or nested editor permutation. Real update deployment, eviction, and an install started in a second tab just before erase remain risks. The last case can recreate public shell assets without restoring personal data. Keep deployment on hold until the release owner assesses the unresolved checks.

## Execution log

Read issues with `for i in 17 1 {2..15}; do gh issue view "$i" --repo notlath/kilala > /tmp/k17/$i; done`. Integrated 947d26e for Part A and 2af7114 in 9f56736 for Part B. Cleared node_modules/.vite on integration. Shared application files changed here are src/main.tsx and src/App.css. No changes to language resources or existing language tests.

Focused runs used `PORT=5209 npx playwright test <selection> --workers=2 --trace retain-on-failure`. The two local probes were temporary instruments for the keyboard, screenshots and heap observations above. They are outside the repository and excluded from the final suite.

| Selection | Observed result |
|---|---|
| release.spec.ts | Two initial cases passed. Replaced setup data with UI entry for the privacy journey. |
| review-local.spec.ts release.spec.ts | Four passed including profile denial and the English keyboard probe. |
| keyboard-viewport | Two failed before f5c77fe. Both passed after limiting scrolling to obscured fields. |
| keyboard-viewport review-local | Three passed after adding the viewport handler. |
| release.spec.ts review-local.spec.ts | Four passed with UI entry and zoom inspection. |
| reflow | Failed English at double text size then passed after 8e9609d. |
| release.spec.ts reflow keyboard-viewport review-local heap-local | After language integration 12 passed and one failed on Taglish overflow. |
| reflow | Both failed with the added target-size assertion before 22f1c82. |
| reflow review-local | Three passed. The Taglish keyboard probe pressed Tab before Start was ready and failed to switch languages. |
| review-local | Waited for Start to be visible before keyboard input. Both passed. |

After building each final artifact ran `PORT=5209 timeout 300 node scripts/phase-1.mjs en` and `PORT=5209 timeout 300 node scripts/phase-1.mjs fil` sequentially. Each exited 0 on 9f56736 and 22f1c82. See measurements above for the earlier harness failure and completed samples.

- `npm run lint` exited 0 with 200 warnings in the bundled Impeccable scripts.
- `npm test` passed all 331 tests in 11 files.
- `npm run build` passed including TypeScript, with a chunk-size warning.
- `PORT=5209 npx playwright test --workers=2 --trace retain-on-failure` passed 233 of 233 in 3.3 minutes, including both production privacy journeys, UI SDK agent onboarding, correction, recovery, deletion and Taglish controls, and 65 cases named for axe. No retries, skips or blank launches in this run.
- `git diff --check` passed. Both preview and development ports were released.

## Addendum: celebrations in Me

Me now also asks `date.celebrations`, and Us compares it with the partner answer. The dates themselves stay out of Me. This changed application files after 22f1c82, so the affected checks ran again on 24 December 2026, on the commit that adds this section.

- `npm run lint`, `npm test` (331 of 331) and `npm run build` passed.
- First full browser run: 233 of 234. favorites-gifts:83 opened a blank page, and its trace shows `net::ERR_NETWORK_CHANGED`, caused by an unrelated container on the test machine. Second full run: 234 of 234.
- Same measurement script and limits as above: English 1542 ms p75 and 111 ms save p95, Taglish 1593 ms and 98 ms, 184,110 bytes (179.80 KiB) of startup JavaScript.

The manual keyboard, screenshot and heap reviews were not repeated. The release hold is unchanged.
