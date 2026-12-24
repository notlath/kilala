# Kilala

Kilala helps an adult separate what their partner told them from what they are guessing, then find a natural way to ask. It runs entirely in the browser. Answers are kept in IndexedDB and are not sent anywhere.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check everything, then build |
| `npm run lint` | Run Oxlint |
| `npm test` | Run the Vitest unit tests in `src` |
| `npm run test:e2e` | Run the Playwright journeys in `tests` |

Playwright needs its browser once: `npx playwright install chromium --only-shell`. It starts its own server on port 5199. Set `PORT` to run several worktrees at the same time.

## Folder map

| Folder | Owns | To extend it |
|---|---|---|
| `src/catalog` | Question definitions, stable IDs and draft validation | Add one file per questionnaire section and list it in `index.ts`. A new response type extends `AnswerValue` in `types.ts`. |
| `src/store` | Versioned IndexedDB records and `saveAnswer` | Record types are in `records.ts`. Append a schema version to `upgrades` in `database.ts`. |
| `src/recommend` | Pure `recommend(profile, context)` | Add one file per category and list it in `index.ts`. |
| `src/i18n` | English and Taglish messages | Add one file per area with both locales. A key missing from either locale fails the build. |
| `src/screens` | One file per destination | Shared controls are in `src/components`. `App.tsx` is only the shell and navigation. |

The nickname and pronouns are stored on the profile, not as answers, so recommendations cannot read them. The Taglish text is a draft that still needs review by Philippine speakers.
