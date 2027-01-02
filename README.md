# Kilala

Kilala helps an adult separate what their partner told them from what they are guessing, then find a natural way to ask. Answers stay in IndexedDB. Recommendations run on this device. Optional AI plans send the details you approve for that request to the same-origin endpoint for processing by Cloudflare.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check everything, then build |
| `npm run lint` | Run Oxlint |
| `npm test` | Run the Vitest unit tests in `src` |
| `npm run test:e2e` | Run the Playwright journeys in `tests` |
| `node scripts/blind-test.mjs` | Call the real AI for the blind test. Only a person starts it. See [Blind test](#blind-test) |

Install the browsers once with `npx playwright install chromium --only-shell` and `npx playwright install firefox`. Firefox runs only `tests/plan-origin.spec.ts`, because it sends the `Origin` header differently. Set `PORT` (default 5199) when running several worktrees at once.

On Linux with network isolation available, the test servers are private to each run. Use `npx playwright test` to skip isolation for `--ui-port` or `--ui-host`. Run `sh scripts/test-network-isolation.sh` to check isolation.

## Local AI plans

Use made-up profiles only. Run `KILALA_FAKE_AI=1 npm run dev` for a local canned reply. Record Walking as a confirmed hobby, turn on AI plans in Settings and open the walk in Insights. The setting and one plan for each idea are saved on the device, and saved plans open offline. In a temporary session both end with the tab. Only built-in non-food date actions qualify. Review the idea, language, budget, time, setting and optional confirmed entries before each Send. Declining leaves the suggestion intact. Changing a used answer marks the plan as out of date. A plan is deleted, with an explanation, when its idea no longer fits or when a food restriction, dislike, boundary or uncomfortable topic changes. Filters only hide it. Turning plans off cancels pending requests. Sent data cannot be recalled.

The dev server runs `src/plans/worker.ts` at `POST /api/plan`. Without the fake it returns an unavailable response. The Worker requires the server switch `PLAN_ENABLED=1`, a SQLite Durable Object binding named `LIMITS` for the exported `PlanLimits` class, an AI binding and two distinct server-side model names (`PLAN_PRIMARY` and `PLAN_SECONDARY`). No real models are configured while #21 is open. Both models may receive the same approved details, with a nine-second first attempt and a 15-second overall limit. Requests also expose network information such as the IP address. The endpoint logs no content and returns private, non-cacheable responses.

The static build does not deploy a Worker. Keep live inference disabled pending model selection, network-level request limits, logging verification and the pilot privacy review. Deploy the Worker with compatibility date 2026-11-17 or later, or the `enable_request_signal` flag, then confirm that cancelling in the browser stops the second model. The local runtime doesn't pass a cancel to the Worker. Set `PLAN_ENABLED=0` on the Worker to disable generation without rebuilding the web app. Playwright and the Vite demo use fake bindings. Run `npx vitest run src/plans/limits.test.ts` for HTTP tests against a local Durable Object with fake AI.

The Worker reserves up to three plans per anonymous guest and 100 model attempts per UTC day. Each fallback costs one more attempt. Three starts in 15 seconds block further starts until the oldest leaves that window. The browser rotates its random ID at the next UTC day and stores it in settings, which Delete all data clears. Temporary sessions keep it in memory. Clearing data resets this guest limit. The app-wide limit still applies.

The browser checks each reply on the device against the plan rules and the saved boundaries, uncomfortable topics, dislikes and restrictions. It saves only a plan that passes. Otherwise it shows none of the reply, keeps the earlier saved plan and waits for a new approval. The Worker echoes the dated request ID on success. After a device rejection, the browser can return one credit per guest per UTC day by posting only the same IDs and the refund flag. This cap limits false rejection claims. The daily counter retains only random IDs, times, attempt counts and outcomes, and schedules deletion 24 hours after its first reservation.

Run `npm run test:e2e -- ai-plan plan-` for the AI plan browser tests.

## Folder map

| Folder | Owns | To extend it |
|---|---|---|
| `src/catalog` | Question definitions, stable IDs and draft validation | Add questions to the section's file and list a new file in `index.ts`. A new section also needs an ID in `types.ts` and a title and order in `sections.ts`. Set `sources` to limit which sources a question accepts, and `sourcePolicy: 'none'` for a fact that takes none. List a question in `self.ts` to ask it in Me as well, and add its title to `src/i18n/self.ts`. |
| `src/store` | Versioned IndexedDB records, `saveAnswer`, `clearAnswer`, `saveFlag`, and `savePlan`, `deletePlan` and `dismissRemovedPlans` in `plans.ts`. Saving or clearing an answer also updates the saved plans | Record types are in `records.ts`. Append a schema version to `upgrades` in `database.ts`. |
| `src/recommend` | Pure `recommend(profile, context)` | Add one file per category and list it in `index.ts`. |
| `src/plans` | AI plan requests, prompts, reply checks and the Worker endpoint | `planRequest` in `request.ts` is the only place that decides which details are sent. `allowance.ts` adds the random IDs and `limits.ts` counts them. `check.ts` holds the plan rules and `device.ts` adds the answers that are never sent. `settle.ts` decides what a changed answer does to saved plans. `food.ts` lists the foods Kilala can check. Made-up profiles and the comparison sheet are in `blindTest`. |
| `src/i18n` | English and Taglish messages | Add one file per area with both locales. A key missing from either locale fails the build, and a key defined in two areas fails the tests. `t(key, { name: value })` fills named placeholders. Dates are formatted in `format.ts`. |
| `src/screens` | One file per destination | Shared controls are in `src/components`. `App.tsx` is only the shell and navigation. |

Insights shows what `recommend` returns, already in display order. `SuggestionCategory` renders every category. `categoryQuestions` in `src/recommend/discovery.ts` says what a category asks when none of its rules match.

Date and gift ideas are matched in `src/recommend/ideas.ts`: filters and exclusions first, then scores, then order. An exclusion counts whatever its source. The budget and time selections are a setting of the partner profile (`Guest.filters`).

The nickname and pronouns are stored on the profile, not as answers, so recommendations cannot read them. Settings edits them through `saveProfile`. The Taglish text is a draft that still needs review by Philippine speakers.

Self-reports use the partner question's ID under a separate self profile, which is stored with the first one. `Guest.self` keeps them out of `Guest.answers`, the only answers `recommend` receives. Us pairs the two by question ID through the pure `compare` in `src/catalog/compare.ts`. It never judges a guess, or the sensitive questions listed there.

Today shows what the pure `dashboard` in `src/catalog/dashboard.ts` returns: the next question, coverage, source counts and upcoming dates. Coverage counts answered partner questions in the nine sections. "Not sure" counts as answered but not as evidence. Today loads its text and progress below the first question on demand, so new Today text belongs in `src/i18n/todayDetails.ts`. `nextOccurrence` in `src/catalog/occasions.ts` finds the next local day of a birthday or occasion.

`AnswerPrompt` in `src/components` shows the question to ask beside a guessed answer, and says when an answer needs confirming.

## Blind test

`node scripts/blind-test.mjs` sends 22 made-up profiles to three Cloudflare Workers AI models, 66 requests in total, so people can compare the plans with the original suggestions. Two of the profiles only test food safety and stay out of the sheets. Tests and automated checks never run it. [The evaluation](docs/AI_PLAN_EVALUATION.md) explains the models and results. Set two environment variables first:

| Variable | Value |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | The account ID of a Cloudflare account on the Workers Free plan |
| `CLOUDFLARE_AUTH_TOKEN` | A [Workers AI API token](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) |

The command never prints or saves either value.

To try a change on a few profiles first, name them: `node scripts/blind-test.mjs en-02 fil-03`. That makes no sheets.

On the Free plan, requests past the daily allowance fail instead of adding a charge. On a paid plan they are billed.

Each run writes a new folder in `blind-test-runs`, which git ignores:

- `for-participants` has three sheets. Each mixes the models and has a profile at most once. Plans that broke a rule or took over 15 seconds are left out. Give each person one sheet, because the original suggestions repeat between sheets and that shows which side is not AI.
- `keep-private` has `answer-key.csv` and `run.json`: speed, estimated allowance use, how often each model returned a usable plan, and every request and reply. `run.json` is saved after each reply, so it survives a run that stops early. The sheets and the key are written only when a full run finishes.
