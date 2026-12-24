# RECOMMENDATION ENGINE — Proposed model (POC)

Status: Draft for review.
Date: 2026-11-15.
Terms: see `PRD.md`, Section 1. Question IDs: see `QUESTIONNAIRE.md`. Evidence: see `RESEARCH.md`.

## 1. Decision: rule-based eligibility and ranking

**Recommendation:** Use a rule-based engine for the POC.

| Criterion | Rule-based engine | LLM integration |
|---|---|---|
| Privacy | Profile data stays in the browser. | Profile data about a non-user goes to an external service. This needs explicit consent and a privacy review. |
| Explanation | Each output lists the answers that caused it. This is exact. | The explanation is generated text. It can be wrong. |
| Unsupported claims | Each text is reviewed one time against `RESEARCH.md`. | Each output is new. The application cannot review it before display. |
| Infrastructure | None. Static site. | A server is necessary to hold the API key. Cost for each request. |
| Variety of output | Limited to the catalog. Text can become repetitive. | High. |
| Free-text answers | Shown as written. Not interpreted. | Interpreted. |

The two disadvantages of rules (limited variety, no interpretation of free text) are acceptable for a POC.
This comparison covers candidate selection and ranking. Optional AI personalization follows selection. Optional AI astrology readings may use separately authorized confirmed answers. Readings and follow-ups never feed back into these rules. See `PRD.md`, J7.

## 2. Principles

1. **Explain.** Each recommendation lists the answers that caused it.
2. **Show the source.** Each listed answer shows its source label.
3. **Ask before acting on a guess.** If a rule needs confirmation and the answer is a guess, the output is a question for the partner.
4. **Modest wording.** Text uses "can" and "may". It makes no promise about the result.
5. **No demographic conditions.** No rule reads pronoun, age range, relationship label, or zodiac sign.
6. **No labels.** No output names a personality type, an attachment style, or a primary love language.
7. **No tactics.** No output tells the user how to make the partner do, feel, or agree to something.
8. **Respect stated boundaries.** A stated boundary or dislike removes a recommendation that conflicts with it.

Basis for principles 1 to 3: `RESEARCH.md`, Section 4.8. Basis for principles 4 to 6: `RESEARCH.md`, Section 6.

## 3. Inputs

| Input | Use |
|---|---|
| Profile answers (`value`, `source`, `updatedAt`) | Rule conditions and explanation text. |
| `ctx.feedback` | Local ratings by stable suggestion ID, used for ordering only. |
| `ctx.budget`, `ctx.time` | Filters for date ideas. |
| `basic.distance` | Filter for date ideas. "Long distance" selects remote activities. |
| `basic.nickname`, `basic.pronoun` | Text only. |

Inputs that no rule can read: `basic.pronoun` (as a condition), `basic.ageRange`, `basic.relationship`, `basic.duration`, `basic.zodiacOptIn`, the birth year.
The rule type in the code permits only an allow-list of question IDs. An automated test verifies this. (`PRD.md`, AC16.)

Chart inputs, calculated placements, synastry, and reactions to readings are excluded. A concrete questionnaire answer saved after a reflection prompt follows the same rules as an answer entered directly.

## 4. Output model

Each recommendation has these parts:

| Part | Content |
|---|---|
| `category` | One of the six categories in Section 6. |
| `title` | One short line. |
| `body` | One to three sentences. |
| `because` | A list of the answers used. Each item shows the question label, the value, and the source label. |
| `caution` | Optional. A sentence that tells the user what to confirm. Mandatory if any used answer is a guess. |
| `kind` | `action` or `ask`. An `ask` recommendation is a question for the partner. |

Example with a confirmed answer:

> **Plan a quiet dinner at home**
> A home-cooked meal with {nickname}'s favorite dish can be a relaxed evening for you two.
> **Because:** Preferred dining: "Home-cooked meal" (They told me). Favorite food: "Sinigang" (I noticed it).
> **Check first:** Confirm the foods that {nickname} does not eat.

Example with a guess, for a "confirm first" factor:

> **Ask what helps on a hard day**
> You guessed that advice helps {nickname} most. People often prefer a different type of support than their partner expects. Ask: "When you have a hard day, what helps you most: that I listen, that I help, or that I give you space?"
> **Because:** What helps on a hard day: "Advice" (It is my guess).

## 5. Source handling

Each rule has a `guessPolicy`. The values agree with the "Guess OK" column in `QUESTIONNAIRE.md`.

| `guessPolicy` | Confirmed | Observed | Guess |
|---|---|---|---|
| `act` | Action. | Action. Text: "You noticed that…" | Action with a caution. |
| `confirmFirst` | Action. | Action. Text: "You noticed that…" | Converted to an `ask` recommendation. |
| `confirmedOnly` | Action. | `ask` recommendation. | `ask` recommendation. |

`confirmedOnly` applies to food restrictions, boundaries, and expectations.

If a rule uses several answers together, the weakest source decides. Date and gift ideas are different: each matched answer is a reason on its own. See Section 7.

**Old answers.** If an answer is more than 12 months old, the `because` line adds "Saved more than a year ago. It can be out of date." Basis: People prefer stored beliefs about a partner to new information. (`RESEARCH.md`, Sections 4.8 and 7.1.) The 12-month value is a product assumption. No study supports this specific value.

## 6. Categories and rules

Each rule is a data record: `id`, `category`, `when` (condition on answers), `guessPolicy`, and text templates.
The table gives the rule set for the POC. The text is a summary. The final text needs a content review.

### 6.1 Date ideas

Date ideas use a catalog, not single rules. See Section 7.

| Rule | When | Output | Policy | Evidence |
|---|---|---|---|---|
| `date.match` | One or more interest answers match a catalog activity, and the activity passes the filters. | The activity, with the matched answers. An `ask` only when every matched answer is a guess. | `confirmFirst` | — (uses stated preferences) |
| `date.novel` | `life.wantToTry` has an item. | "Plan a time to try {item} together." | `confirmFirst` | Aron et al. 2000. Moderate, short term. |
| `date.planStyle` | `comm.plans` = Planned, or `gift.surprises` = "Knowing the plan first". | Adds to each date idea: "Tell {nickname} the plan in advance." | `act` | — |
| `date.lowEnergy` | `need.currentLoad` has an item other than "Nothing unusual". | Low-effort ideas come first. Text: "{nickname} has a demanding period. A simple plan can be better." | `act` | Karney and Bradbury 1995; Neff and Karney 2009. Strong. |

### 6.2 Gift suggestions

| Rule | When | Output | Policy | Evidence |
|---|---|---|---|---|
| `gift.wish` | `gift.wishes` has an item. | "{nickname} said they want {item}. A requested gift is a good choice." This rule always comes first. | — (confirmed) | Galak et al. 2016; Gino and Flynn 2011 (see Section 9). Moderate. |
| `gift.noGifts` | `gift.types` includes "No gifts". | Removes all other gift rules. Suggests time together or a written note. | `confirmFirst` | — |
| `gift.byType` | `gift.types` has a value and an interest answer exists. | A gift idea from the catalog that joins the type and the interest. Example: Books + favorite author. An `ask` when the type is a guess, or when every matched interest is a guess. | `confirmFirst` | — |
| `gift.flowers` | `gift.flowers` has an item. | "{item} for the next occasion." | `confirmFirst` | — |
| `gift.occasion` | A date in S6 is 30 days or less in the future. | Puts gift ideas first and names the occasion. | — | — |

### 6.3 Communication tips

| Rule | When | Output | Policy | Evidence |
|---|---|---|---|---|
| `comm.timing` | `habit.talkTiming` or `habit.disagreement` shows a need for time. | "Ask for a good time before you start a difficult topic." | `confirmFirst` | Christensen and Heavey 1990. Strong, association only. |
| `comm.gentleStart` | `habit.myPart` = "I push to discuss it immediately". | "Start with what you feel and what you need. Do not start with what {nickname} did wrong." | — (about the user) | Carrère and Gottman 1999. Moderate. |
| `comm.pattern` | `habit.myPart` is "push" and `habit.disagreement` is "quiet" or "needs time", or the opposite. | Self-reflection text: "One person pushes and the other steps back. This pattern is common. Each role makes the other stronger. You can change your part." | `act` | Christensen and Heavey 1990; Schrodt et al. 2014. Strong, association only. |
| `comm.channel` | `comm.preferredChannel` has a value. | "For important topics, use {channel}." | `confirmFirst` | — |
| `comm.hints` | `comm.directness` = "Giving hints" or "Waiting to be asked". | "Ask open questions regularly. Do not wait for {nickname} to bring a problem." | `act` | — |
| `comm.goodNews` | `comm.goodNews` has an item. | "Ask {nickname} about {item}. Show interest and ask follow-up questions." | `act` | Gable et al. 2004, 2006. Moderate. |

### 6.4 Emotional support

| Rule | When | Output | Policy | Evidence |
|---|---|---|---|---|
| `support.default` | `need.underStress` is unknown. | "Listen first. Then ask: 'Do you want me to listen, to help, or to give you space?'" | — | Cutrona et al. 2007; Maisel and Gable 2009. Moderate. |
| `support.matched` | `need.underStress` has a value. | One tip for each selected type. Example for "Time alone first": "Give space, and say that you are available." | `confirmFirst` | Same. |
| `support.noAdvice` | `need.underStress` does not include "Advice, if asked for". | "Do not give solutions unless {nickname} asks for them." | `confirmFirst` | Same. |
| `support.quietSignals` | `need.asksForSupport` = "Becoming quiet" or "Not asking", and `need.stressSigns` has an item. | "When you see {sign}, check in gently. {nickname} does not usually ask." | `act` | — |
| `support.load` | `need.currentLoad` has an item other than "Nothing unusual". | "Take one practical task from {nickname} this week. Ask which task helps most." | `act` | Karney and Bradbury 1995. Strong. |
| `support.referral` | Always shown as a fixed footer in this category. | "This application is not therapy. For serious or repeated distress, a licensed counselor can help." | — | Rathgeber et al. 2019 (therapy evidence is for therapist-delivered treatment). |

The engine does not include a rule for "invisible support". The evidence is limited or mixed. (`RESEARCH.md`, Section 4.10.)

### 6.5 Relationship activities

| Rule | When | Output | Policy | Evidence |
|---|---|---|---|---|
| `act.thanks` | `need.thanksFor` has an item. | "Thank {nickname} for {item}. Say what it meant to you." | `act` | Algoe et al. 2010; Gordon et al. 2012. Moderate. |
| `act.caring` | `need.caring` has two or more values. | One small action for each selected value. No value is called "primary". | `confirmFirst` | Flicker et al. 2025; Mostova et al. 2022. Moderate for a broad profile. |
| `act.qualityTime` | `habit.qualityTime` has a value. | An activity of the selected type. | `confirmFirst` | — |
| `act.afterConflict` | `habit.afterConflict` has a value. | A matched action. Example for "Space first, then closeness": "Give time, then reconnect." | `confirmFirst` | Fraley et al. 2015 (needs differ between people). No label is used. |
| `act.reciprocate` | `habit.showsAffection` has a value. | "{nickname} shows affection through {value}. Notice it and say so." | `act` | Algoe et al. 2010. Moderate. |

### 6.6 Partner discovery questions

| Rule | When | Output |
|---|---|---|
| `ask.flagged` | A question has `askPartner = true`. | The `askText` of the question. These come first. |
| `ask.guess` | An answer has the source `guess`. | The `askText`, in order of factor rank. |
| `ask.gaps` | A question with factor rank 2 to 8 has no answer, or a category has no matched rule. | The `askText`, in order of factor rank. See Section 8, item 4. |
| `ask.stale` | An answer is more than 12 months old. | "Is this still true?" with the answer. |
| `ask.starter` | The profile is empty or almost empty. | Conversation starters from `QUESTIONNAIRE.md`, S7. |

## 7. Catalog for date ideas and gift ideas

The catalog is a static list in the application. It has no external data source.

Each catalog item has: `id`, `title`, `body`, `tags` (interests it matches), `budget`, `time`, `setting` (home, outside, remote), `effort` (low, medium, high).

Matching procedure:

1. Remove items that do not pass `ctx.budget`, `ctx.time`, and `basic.distance`.
2. Remove items that conflict with `food.dislikes`, `food.restrictions`, `comm.uncomfortable`, or `habit.boundaries`. The engine compares option values and catalog tags. It does not interpret free text. See Limitation L2.
3. Give each remaining item a score: 3 for each matched `confirmed` answer, 2 for each `observed` answer, 1 for each `guess` answer.
4. Order the items by the strongest matched source, then by score, then by catalog order.
5. Show the top items. Each item lists the matched answers. A guess beside a confirmed or observed answer stays in the list with its source and adds a caution. It does not remove the item.

Each food item shows the "Check first" line, whatever `food.restrictions` says.

The engine matches a `list` answer to a tag only when the user selected a predefined option, or when the text is equal to a tag (not case-sensitive). Free text that does not match shows on the profile but does not start a rule.

Initial catalog size: approximately 40 date ideas and 25 gift ideas. This is an estimate.

## 8. Order and limits

1. The categories have one order: communication, support, activities, dates, gifts, questions to ask. If an occasion is 30 days or less in the future, gifts come first.
2. Each category shows 3 recommendations maximum. A "Show more" control shows the remainder.
3. Order in a category: rules with confirmed answers, then observed, then guess. Then by the factor rank in `RESEARCH.md`, Section 5. In communication, support and activities, items with the same source show the first card of each rule, then the remaining cards in that order. Date and gift ideas use the order in Section 7.
4. A category with no matched rule shows 1 to 3 discovery questions for that category. `categoryQuestions` in `src/recommend/discovery.ts` defines them. Unanswered questions come first. If there are none, the category shows its guessed, old or flagged questions. A question appears once on the screen. If filters or exclusions removed every idea, the category explains that and shows no questions.
5. An empty profile shows only `ask.starter` and a link to the questionnaire. (`PRD.md`, AC10.)
6. The engine is a pure function: `recommend(profile, context) → Recommendation[]`. The same input gives the same output.

### Local feedback and AI personalization

Proposed ranking for the first release: within equal source and factor ranks, prefer “Loved it” over “Enjoyed it”, followed by unrated, “Neutral” and “Haven’t tried it” together, then “Didn’t enjoy it”. Preserve catalog order for ties. Editing replaces the previous rating. Clearing restores the unrated state. A rating never establishes a partner preference.

The user may request an AI plan based on an eligible date idea from the catalog. Gift ideas follow later. Ideas in the partner's own words have no budget or food data to recheck, so they get no AI plan. Send only the approved details in [ADR 0003](docs/adr/0003-limit-what-ai-plans-send.md). Keep ratings local. Preserve the base recommendation ID, reasons, warnings and sources. Check suggested activities against budget, time, distance and exclusions before display. Fall back to the original idea if constraints cannot be verified or AI is unavailable. Never expand a question about a guess into an action plan.

## 9. Limitations and cautions

| ID | Item |
|---|---|
| L1 | Rules give general suggestions. They do not know the real situation of the couple. |
| L2 | The engine does not interpret free text. A custom dislike does not always remove a conflicting idea. The food lists in the catalog cannot be complete. For these reasons, each food idea carries the "Check first" line, also when restrictions are confirmed. |
| L3 | No study was found that tests a one-person partner-understanding application. The effect of these recommendations is unknown. (`RESEARCH.md`, Section 8.2.) |
| L4 | Most studies use Western samples. No study of Filipino couples was found. (`RESEARCH.md`, Section 1.3.) |
| L5 | Gino and Flynn 2011: the correction or retraction status was not checked. Do not cite it in user-facing text until it is checked. Rule `gift.wish` also rests on Galak et al. 2016. |
| L6 | Most sources were read at abstract level. Check each number against the source before it appears in user-facing text. The rule texts in this document contain no statistics for this reason. |
| L7 | The score weights (3, 2, 1) and the 12-month age limit are product assumptions. They have no research basis. |

## 10. Verification

| Test | Related criterion |
|---|---|
| Each rule output has one or more `because` items. | `PRD.md` AC8 |
| Each output that uses a guess has a `caution`, or is an `ask`. | AC9 |
| An empty profile returns only `ask` items. | AC10 |
| No rule condition refers to an ID outside the allow-list. | AC16 |
| No text template contains the words "will", "guarantee", "always", "never", "type", or "style" in a claim about the partner. | AC15 |
| A change of source from `guess` to `confirmed` changes the output from `ask` to `action` for `confirmFirst` rules. | Journey J5 |
