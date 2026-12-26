# Verification and release plan

Proposed targets for [the architecture](ARCHITECTURE.md). No production baseline exists. These are test scenarios and release decisions, not measured guarantees.

## Build the thinnest complete journey first

Start with one fictional guest, the real need.underStress question and the support.matched rule. Test guess → prompt → confirmed correction → explained suggestion → offline reload → deletion. Include English and Taglish from the first slice. Only then expand question coverage and the six recommendation categories. This exercises the storage, language, provenance and policy interfaces before adding more screens.

| Phase | PRD acceptance criteria | Additional release evidence |
|---|---|---|
| 1 | AC1–16, AC24, AC27, AC33 for available features | Keyboard and phone walkthrough, offline reload, quota error, stale tab, interrupted upgrade and deletion. Exercise future clauses as each feature lands. |
| 2 | AC15–20, AC24–25 | Reference charts including uncertain time, DST changes, high latitudes and interval crossings. Verify chart changes never affect ranked ideas. |
| 3a | AC11, AC28, AC33–37 for AI plans | Blind comparison with the original suggestion, then made-up profiles against a fake provider: malformed plans, invented details, expired approval, repeated submissions, timeouts and over-budget ideas. |
| 3b | AC11, AC21–23, AC26, AC29 | Synthetic provider fixtures for malformed data, invented facts, cross-mode leakage, expired consent, repeated submissions, timeouts and over-budget ideas. |
| 4 | AC29–32 | Journal opt-in, feedback reversibility, month-end and leap-day reminders, zone changes, cancellation and full local deletion. |
| 5 | New account criteria required before launch | Two-account access matrix, sync conflict, replayed change, revocation, backup restore, subscription reconciliation and guest-to-account migration. |

Re-run all applicable earlier criteria on each release. Use a real test of disabled networking and inspect outgoing requests. Compare confirmed, observed and guessed answers with identical values. Verify each catalog ID resolves in both locales. Keep regression fixtures free of real relationship data.

## Proposed budgets and operational checks

| Signal | Initial target | Measurement and response |
|---|---|---|
| First usable question | ≤ 2.5 s p75 from cold load of question route | 20 cold runs on a representative midrange Android phone, 4 Mbps down, 150 ms round trip. Defer charts and AI assets if missed. |
| Initial JavaScript | ≤ 200 KiB compressed | Compare build manifest per change. Investigate new eager imports. |
| Local write and refresh | ≤ 200 ms p95 from Save to committed state | Exercise 100 edits with a populated profile and 1,000 synthetic journal entries. Check indices and rendering if missed. |
| Data integrity | Zero lost committed records in supported migration and restart fixtures | Block release on mismatch. No guarantee after browser eviction or device loss. |
| Gateway | ≥ 99.9% successful valid requests over 30 days on the gateway itself | Track gateway faults separately from provider failures, policy refusals and quota limits. Also report end-to-end success including provider failures. |
| AI wait | Second model after 9 s, original suggestion after 15 s | Test provider stalls, dropped connections and rejected plans. Verify at most two calls for one request, each counted as an attempt, and none after the allowance is used up. After that, offer deliberate retry only. |
| Phase 5 recovery | Proposed recovery point ≤ 15 min and recovery time ≤ 4 h for synced data | Run a timed restore into an isolated environment before launch and quarterly. Check deletion markers after restore. |

**Capacity exercise.** For an illustrative 10,000 daily users, 20% requesting AI and three uncached requests each, plan for 6,000 requests/day. If 20% arrive in a peak hour, average peak throughput is 0.33 requests/s. At ten times that rate and six seconds per request, expect roughly 20 in flight. Load-test a fake provider at 4 requests/s for 15 minutes, burst to 12 requests/s, and confirm bounded queues, quota enforcement and recovery. Re-size from measured demand. Estimate daily inference spend as uncached calls × (mean input tokens × input rate + mean output tokens × output rate), with rates converted to per-token units. Set hard limits before enabling live traffic.

## Delivery controls

1. Each change runs formatting, type checks, import rules, catalog validation, deterministic tests, migration fixtures, production build and browser smoke tests. Require a new failing fixture for corrected rules or data loss.
2. Test supported mobile Safari and Android Chrome on devices plus desktop keyboard and screen reader navigation. Verify 320px, 390px, 1280px, text zoom, both languages, offline and denied storage. Automated accessibility scans supplement manual review.
3. Promote the same versioned artifact through preview and staged production. Use synthetic probes with no user data. Track gateway latency, failed requests, saturation, deduplication and spend. Avoid request bodies and personal labels.
4. On a data leak or integrity failure stop rollout, disable affected writes or AI, keep local reads available, and reproduce with synthetic fixtures. Restore a compatible build or roll forward a corrective migration. Never instruct guests to clear site data as a routine fix.
5. Maintain a release record with artifact ID, schema and content versions, migration compatibility, results, unresolved risks and rollback owner. A provider outage should leave local discovery usable.

## AI plans

**Blind test, before building.** Generate plans from about 20 made-up profiles, half in Taglish, with SEA-LION v4 and two other free Workers AI models. At least five people, including fluent Taglish speakers, compare each plan with the original suggestion without being told which is AI. Continue with a model only if people prefer its plans at least 70% of the time and find no unsafe plan. The 70% is a product judgment. If no free model passes, test Claude and GPT. The application itself collects no analytics.

**Automated tests.** Use a fake AI with saved good, bad, slow and failed replies, and reuse the made-up profiles. A separate command calls the real AI. A person starts it, and automated checks never do. Keep AI plan code out of the startup bundle.

**Before real guests.** The project owner owns every item:

1. Phase 1 is cleared for release, including real-phone tests.
2. The legal review in PRD O3, O5 and O7 is complete.
3. The blind test passed.
4. Fluent speakers approved the Taglish, especially the review screen.
5. The permanent domain is in use.
6. Cloudflare's current terms are rechecked, and logs are confirmed to hold no guest content.
7. "Delete all data" is shown to remove AI plans and the AI setting.
8. The off switch works without affecting the rest of the application.
9. The in-app privacy text and README no longer say that all processing happens on the device.

## Decisions before implementation milestones

- Phase 1 — lock package versions, hosting and supported device matrix. Confirm whether the risk of guest data loss justifies bringing export forward.
- Phase 2 — validate engine licensing, reference inputs, high-latitude behavior and offline data size.
- Phase 3a — pass the blind test above before building the server or screens.
- Phase 3b — approve provider terms, partner-data handling, quotas and budget against synthetic evaluations.
- Phase 4 — validate reminder expectations when the app is closed.
- Phase 5 — define retention, recovery, sharing and paid limits with evidence from the pilot.
