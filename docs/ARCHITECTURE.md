# CMPTBL technical architecture

Proposed design • [Product contract](../PRD.md) · [Interaction design](PRODUCT_DESIGN.md) · [Release checks](VERIFICATION.md)

**Start with a mobile web application that can complete the discovery journey offline after installation.** Ship one static client in phase 1. Introduce one same-origin backend when external inference starts. Keep a single repository and release pipeline. The first scaling limit to measure is provider spend and concurrency. Splitting the questionnaire, charts and recommendations into network services would put unnecessary failure points in the core journey.

## Runtime and ownership

```mermaid
flowchart TD
  CDN[Static host • versioned public assets] --> UI
  subgraph Device
    UI[Presentation • English and Taglish] --> Discovery
    Discovery --> Store[(IndexedDB)]
    Discovery --> Rules[Pure recommendation rules]
    UI --> Chart[Chart calculation worker]
    Chart --> Catalog[Local interpretations]
    Catalog --> Prompts[Questions only]
    Prompts --> UI
    UI --> Review[Consent and payload preview]
    Review --> Store
  end
  Review -->|Approved projection only · phase 3a| Gateway[AI gateway]
  Gateway --> Limits[(Expiring quota and request records)]
  Gateway --> Provider[One approved AI provider]
  Store -.->|Explicit enrollment · phase 5| Sync[Account and sync module]
  Sync --> DB[(Managed PostgreSQL)]
```

| Decision | Proposed choice | Why and cost |
|---|---|---|
| Web client | Strict TypeScript, React, Vite, semantic HTML and CSS variables | Share domain types and translation IDs. Keep rendering separate from persistence. Budget for JavaScript and test low-end phones. No server rendering needed for private screens. |
| Distribution | Static HTTPS hosting behind a CDN, first-party assets, manifest and service worker | Serve identical immutable bundles to guests. Keep the entry document revalidatable. Offline upgrades require explicit version handling. |
| Local data | IndexedDB for records, Cache Storage for public assets only | Atomic edits across related stores. Browser data remains vulnerable to deletion, eviction and access by someone using the same browser profile. |
| Backend from phase 3a | TypeScript on Cloudflare Workers with a Durable Object for limits | One deployment serves the app and the AI endpoint. See [ADR 0002](adr/0002-cloudflare-for-app-and-ai.md). Phase 5 account needs are not decided. |
| Account data from phase 5 | Managed PostgreSQL, managed identity, hosted billing | Transactions for ownership, sharing and changes. Delay provisioning until those features ship. |
| Verification | Vitest for deterministic behavior, Playwright for browser journeys, axe plus manual review | Run fixture and migration tests without a live model. Check real phones before release. |

Use one workspace with a lockfile. Start with web, schema and core. Add directories only when used. Schema owns IDs, record validation and versions. Core imports schema and owns pure policy. Protocol imports schema and owns public wire contracts. Client runtime imports Protocol and Schema only. Compose local Core and Client through the SDK. Server may import Core and Protocol. No provider credentials, server imports or database drivers in browser bundles. Check dependency direction in CI. Keep UI state local to the active screen and derive all saved views from committed records.

## Module interfaces

| Module and operation | Guarantees and failure behavior |
|---|---|
| Discovery · saveAnswer(subject, question, draft, expectedRevision) | Validates the question's response shape, applicable source and revision. Returns committed revision or explicit invalid, conflict or storage failure. Skipping leaves existing answers intact. |
| Discovery · overview(subject) | Computes coverage from applicable questionnaire items. Excludes empty flags, chart inputs and self answers from partner progress. Shares one definition across dashboard and section list. |
| Recommendations · recommend(profile, context) | Pure ordered output with stable IDs and source references. No IO, dates from the clock, translated strings or chart input. Follow [ranking and exclusions](../RECOMMENDATION_ENGINE.md). |
| Charts · calculate(birthInput, dataVersion) | Returns placements with uncertainty, house method and provenance, or a typed missing-data result. A calculation cannot write an answer. |
| Consent · prepare(mode, selections) | Returns a human-readable preview and the exact bounded payload. Recheck current permissions and input revisions at send and before saving a result. |
| Companion · request(preview, requestId) | Returns validated content, a refusal to send, or a retryable local fallback. Never mutates profiles. |
| Privacy · erase(scope) | Invalidates pending work and removes affected records, excerpts, summaries and dependent readings together. On failure keep the error visible and offer retry. |

## Local data contract

| Record | Key and invariant |
|---|---|
| Profile | Opaque profile ID, role (self or partner), optional display settings. One profile per role during the POC. |
| Answer | Profile ID + stable question ID. Store typed value, source where applicable, note, revision, updated time. Never use display text as an ID. Self-reports and factual fields omit partner provenance. |
| Ask-list | Partner ID + question ID. Independent membership allows an unanswered question. Present membership as the questionnaire's askPartner flag. |
| Birth input and chart | Profile ID. Separate from birthday. Version by input revision, timezone data, calculation engine and house method. Recompute derived chart on mismatch. |
| Permissions, readings and memory | Scope, mode, opaque record ID and dependency references with revisions. Include locale, model, prompt, catalog and schema versions in result identity. Exclude raw prompts from cache keys. |
| AI plan | Partner ID + idea ID. One validated plan with its locale, model and prompt version, and the revisions of the answers it used. An answer change updates or deletes it in the same transaction. The reason for a deletion stays in settings until the guest dismisses it. Included in delete-all. |
| Journal, milestones and feedback | Stable entry IDs. Events store local calendar date, recurrence and zone. Feedback scoped to partner and suggestion ID. Never store a duplicate current profile in a journal. |

**Write sequence.** Validate a complete draft before opening a transaction. Compare current revision, save answer and ask-list change, increment revision and invalidate dependent results in one transaction. Announce “Saved on this device” only after [transaction completion](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB). Refresh other tabs after commit. On conflict show both revisions for explicit choice. On quota failure retain the draft in memory, offer retry and let the user remove regenerable readings first. If storage is unavailable, explicitly offer a temporary session with no persistence promise.

**Upgrades and recovery.** Test every supported database version with seeded records. Migrate additively inside an upgrade transaction. Abort on unknown values and preserve the original data. If another tab blocks upgrade, ask it to close. Never reset the database as a recovery shortcut. Precache a complete versioned shell and both locales before activation. Wait for pending writes and a safe reload. Keep the previous asset set available for open tabs. Roll back only to a client compatible with the current schema. Keep user data out of caches, URLs and diagnostics. Request persistent storage where supported, but explain [browser eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Guests have no remote recovery. Export is planned for phase 5.

**Deletion.** Increment a durable generation on erase, abort requests, clear associated data and broadcast invalidation. Reject stale writes, including responses from old tabs. Delete-all also clears preferences, scheduled reminders, application caches and the generation marker after closing old connections. A new workspace receives a fresh random identity. Verify empty storage before confirming success. Explain that previously transmitted requests cannot be recalled.

## Chart correctness and performance

Lazy-load the chart worker, place index, historical time-zone data and calculation assets when astrology is enabled. Offer an explicit local download before relying on offline charts. No external birthplace lookup. Resolve ambiguous local times with a choice and reject nonexistent times. Use Western tropical coordinates and Placidus by default. Propose equal houses from the ascendant when Placidus fails and a reliable ascendant exists, clearly labeled. Otherwise omit houses. Unknown time means evaluating the possible local-day interval including transitions. Only show stable results as definite. Omit unreliable angles and houses in both charts and synastry.

Evaluate [Swiss Ephemeris](https://www.astro.com/swisseph/swephinfo_e.htm) as a candidate. Before adopting it verify redistribution terms for the engine and data, mobile bundle size, worker performance and independent reference charts. No license or purchase assumed. Require examples covering time-zone transitions, polar latitudes, sign changes and incomplete pairs. Keep curated interpretations keyed by stable placement or aspect ID, with review status and translations.

## Phase 3 inference

Follow [ADR 0001](adr/0001-hybrid-astrology.md). Use a single synchronous request per explicit action. Separate modes in request validation, retrieval and caches. Choose a provider using redacted English and Taglish fixtures, constraint adherence, latency, cost, retention terms and deletion support. Keep live provider access limited to made-up profiles until the partner-data review in PRD O5 is resolved. AI plans use [Cloudflare Workers AI](adr/0002-cloudflare-for-app-and-ai.md) for the pilot and send only what [ADR 0003](adr/0003-limit-what-ai-plans-send.md) allows.

1. Build a minimal projection. Show every selected excerpt. Omit identifiers, birth inputs and unrelated history. Relationship plans use eligible suggestion IDs and approved constraints. Astrology uses compact derived chart facts and explicit uncertainty. Never silently trim essential facts. Ask to narrow scope if over budget.
2. POST to a same-origin endpoint with a random request ID, mode, locale, schema version and allowed fields. Check origin, session, size, schema and quotas server-side. Treat excerpts as untrusted data. No model tools or external actions. Limit guest usage with short-lived server sessions, network-level limits and a global spend cap.
3. Atomically reserve quota before dispatch. Deduplicate by session and request ID with a short expiry. On ambiguous timeout do not automatically resubmit a billed request, except for the single second model of an AI plan ([ADR 0004](adr/0004-second-model.md)). Reject saturation with a retry window. On quota-store failure suspend AI only.
4. Validate structured outputs and referenced facts. Render plain text. For plans, restrict activities to eligible IDs and recheck timing, budget, sources and exclusions locally. Reject unsafe or unverifiable expansions. Retain deterministic suggestions. A validator cannot guarantee narrative accuracy. Review samples using synthetic profiles.
5. Send private responses with no-store. Disable body logging at proxy, application and tracing layers. Keep secrets server-side, restrict outbound destinations, use HTTPS, a restrictive content security policy, same-origin requests and no third-party scripts. Only collect operational counts, timing, error classes and cost totals. No client analytics.

### AI plan limits and checks

The server allows three plans per guest per day through a short-lived anonymous session, limits rapid requests, and stops at 100 attempts per day for the whole application. Failed and rejected attempts count only toward the application limit. The server can't verify a plan the device rejects, so it returns one of those per guest per day. If the first model fails, is rejected by the server or takes over 9 seconds, ask one second model within the same 15 seconds, and count it as another attempt ([ADR 0004](adr/0004-second-model.md)). Clearing browser data can reset a guest's allowance, so the application limit is the real protection. The pilot spends $0: the free Cloudflare plan rejects requests past its own limit. An off switch stops AI plans without affecting the rest of the application. Turn Workers request logs off. Load no third-party bot check unless abuse occurs.

Reject a plan if any of these is true:

- It is malformed, too long or takes over 15 seconds.
- Its steps exceed the idea's time: 1 hour, 5 hours for half a day, 10 hours for a full day. These values are product assumptions.
- It includes a price, link, phone number, clock time or calendar date.
- It adds food to an idea that is not food related.
- It mentions a restricted food, a dislike, a boundary or an uncomfortable topic, in English or Tagalog. Boundaries and uncomfortable topics are checked on the device because they are never sent.
- It mentions a dish or sauce that usually contains a restricted food, such as kare-kare for peanuts.

Treat every food restriction as strictly as an allergy, because the questionnaire does not ask for the reason. Restrictions come before dislikes, and both come before favorites. Offer no AI plan for a food idea if a restriction is not recognized or if the idea is known for that food, and never send a favorite that a restriction or dislike rules out. See [the evaluation](AI_PLAN_EVALUATION.md).

The AI may name a place only if the approved details include it. Word checks cannot catch every unsafe dish or invented place, so the visible warnings remain. The plan says "your partner" and never uses the nickname. Hold back any typed entry that contains the saved nickname.

## Phase 4 and beyond

Default reminders to an in-app upcoming list, recalculated on launch and resume. Offer editable lead times. Show overdue items once. Deduplicate by event, occurrence and reminder offset. Resolve month-end dates to the last valid local date and preview the next occurrence. Closed-app delivery remains a separate decision requiring platform tests and a privacy review.

Phase 5 introduces opt-in enrollment. Preview the local import, exclude journals from partner sharing permanently and keep them device-only by default. Use owner-scoped records and a separate grant per selected answer and recipient. Authorize every read and write server-side. Revoke grants and expire recipient caches on reconnect. Explain that offline copies cannot be recalled instantly. Keep guest storage isolated from signed-in accounts.

Use a local outbox with unique change IDs, expected revisions, server sequence cursors and deletion markers. Apply each change once in a transaction. Surface conflicting edits and reject stale resurrection after deletion. Expired cursors require full reconciliation. Verify account isolation, invitation revocation, replayed billing events, backup restoration and deletion retention before opening sync. Split backend deployments only if measured workloads require independent scaling.
