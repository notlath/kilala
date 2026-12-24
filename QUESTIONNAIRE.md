# QUESTIONNAIRE — Proposed structure (POC)

Status: Draft for review.
Date: 2026-11-15.
Terms: see `PRD.md`, Section 1. Evidence: see `RESEARCH.md`.

## 1. Design rules

1. Only `basic.nickname` is mandatory.
2. Each section has 8 questions or fewer. The user completes one section in approximately 3 minutes.
3. The application shows one question at a time. It saves each answer immediately.
4. Each question has the controls "Skip" and "Ask my partner".
5. Each choice question has the option "Something else". This option opens a text field.
6. No question asks for a diagnosis, a personality type, an attachment style, or a "primary love language".
7. No question asks for health, religion, political opinion, sexual life, finances, location, schedule, passwords, or accounts of the partner. (`RESEARCH.md`, Section 7.1.)
8. Each text field shows this notice once per section: "Do not enter health details or other sensitive information."
9. Questions describe behavior that the user can see. They do not ask the user to state what the partner thinks.

## 2. Answer model

Each saved answer has these fields:

| Field | Values | Notes |
|---|---|---|
| `value` | Depends on the response type. | See Section 3. |
| `source` | `confirmed`, `observed`, `guess` | Mandatory when a value exists. See Section 2.1. |
| `askPartner` | `true`, `false` | `true` puts the question on the ask-list. An answer is not necessary. |
| `note` | Text, 280 characters maximum. | Optional. |
| `updatedAt` | Date. | Set by the application. Shown on the dashboard. |

A skipped question has no saved answer.

### 2.1 Source labels

The application asks one question after each answer: "How do you know this?"

| Stored value | Label in the interface | Meaning |
|---|---|---|
| `confirmed` | "They told me" | The partner stated it directly. |
| `observed` | "I noticed it" | The user saw it. The partner did not state it. |
| `guess` | "It is my guess" | The user has no direct evidence. |

- `guess` is the "uncertain" mark. A separate "uncertain" control is not necessary.
- No default value exists. The user must select one. This is one tap.
- Factual answers that the user enters about the relationship (for example, the anniversary date) do not need a source. Section 4 marks these questions with "No source".

Basis: People are more confident about a partner than they are accurate. To ask the partner increases accuracy. To imagine the partner's point of view does not. (`RESEARCH.md`, Section 4.8. Classification: strong empirical support.)

### 2.2 Reflection prompt

When the source is `guess`, the application shows one short prompt below the answer.

Template: "This is your guess. You can ask {nickname}: '{askText}'"

Each question has an `askText`. This is the question in a form that the user can say to the partner.

Example:

- Question: "What makes {nickname} feel appreciated?"
- Answer: "Small gifts". Source: "It is my guess".
- Prompt: "This is your guess. You can ask {nickname}: 'What makes you feel most appreciated by me?'"

For questions about favorites, the application adds a second prompt when the source is `guess`: "Is this what {nickname} likes, or what you like?"
Basis: People project their own preferences onto a partner. (`RESEARCH.md`, Section 4.8.)

## 3. Response types

| Type | Description |
|---|---|
| `single` | One option from a list, or "Something else". |
| `multi` | One or more options from a list, or "Something else". |
| `text` | Short free text. 280 characters maximum. |
| `list` | Zero or more short text items. 20 items maximum. 60 characters for each item. |
| `date` | Month and day. The year is a separate optional field. |

## 4. Sections and questions

Column "Factor" gives the rank of the personalization factor in `RESEARCH.md`, Section 5.
Column "Guess OK" shows if a recommendation can act on a `guess` answer. "No" means that the first recommendation must be a question for the partner.

### S1 — Getting to Know Your Partner

| ID | Question | Type | Options | Factor | Guess OK |
|---|---|---|---|---|---|
| `basic.nickname` | What do you call your partner? | text | — | — | No source |
| `basic.pronoun` | Which words fit your partner? | single | she / he / they | — | No source |
| `basic.relationship` | How do you describe your relationship? | single | Dating; Engaged; Married; Something else | — | No source |
| `basic.duration` | How long have you been together? | single | Less than 6 months; 6 to 12 months; 1 to 3 years; 3 to 10 years; More than 10 years | — | No source |
| `basic.distance` | Do you live in the same area? | single | We live together; Same area; Long distance | — | No source |
| `basic.ageRange` | What is your partner's age range? | single | 18–24; 25–34; 35–44; 45–54; 55+ | — | No source |
| `basic.zodiacOptIn` | Explore optional natal charts and synastry? | single | Yes; No | — | No source |

Notes:

- `basic.pronoun` changes text only. No rule reads it.
- `basic.ageRange` has no "Something else" option, so that no exact age is stored.
- `basic.ageRange` and `basic.relationship` are for display only. No rule reads them. Age and marital status are sensitive personal information under RA 10173, Section 3. The questions are optional and use ranges for that reason.
- The application does not show a generation label. Generation labels do not predict individual behavior. (`RESEARCH.md`, Section 4.13.) See Decision D3 in Section 6.
- Opting in opens a separate astrology area labeled “For entertainment only. Research does not support zodiac-based personality claims.” The birthday in S6 remains optional.
- A partner reading can invite a reaction (“They told me”, “I've observed this”, “They're different”, or “I'm unsure”). Follow up with a neutral question such as “What kind of support does your partner prefer after a difficult day?” Let the user save a concrete answer with its source or add the unanswered question to the ask-list. Never prefill the answer from the reading.
- The application accepts users and partners who are 18 years or older. The welcome page states this.

### S2 — Personality and Communication

| ID | Question | Type | Options | Factor | Guess OK |
|---|---|---|---|---|---|
| `comm.social` | After a long week, what does your partner usually prefer? | single | Time with many people; Time with a few close people; Quiet time alone; It depends | 13 | Yes |
| `comm.plans` | Does your partner prefer planned or spontaneous activities? | single | Planned; Spontaneous; A mix | 11 | Yes |
| `comm.directness` | How does your partner usually tell you about a problem? | single | Saying it directly; Giving hints; Waiting to be asked; Writing it in a message | 8 | Yes |
| `comm.preferredChannel` | How does your partner prefer to discuss important topics? | single | In person; Voice or video call; Text message; No clear preference | 8 | No |
| `comm.topics` | Which topics does your partner like to talk about? | list | — | 13 | Yes |
| `comm.uncomfortable` | Which situations make your partner uncomfortable? | list | — | 12 | No |
| `comm.goodNews` | What good news or goals does your partner have now? | list | — | 7 | Yes |

Notes:

- `comm.social` asks about a preference in one situation. It does not ask for "introvert" or "extrovert". The application does not store a type label.
- `comm.goodNews` supports tips about how to respond to good news. (`RESEARCH.md`, Section 4.7. Moderate or emerging support.)

### S3a — Favorites: Food and Dining

| ID | Question | Type | Factor | Guess OK |
|---|---|---|---|---|
| `food.favorites` | Favorite foods or dishes | list | 10 | Observed: yes. Guess: no |
| `food.cuisines` | Preferred cuisines | multi + list | 10 | Observed: yes. Guess: no |
| `food.restaurants` | Favorite restaurants or cafes | list | 10 | Observed: yes. Guess: no |
| `food.dislikes` | Foods your partner does not like | list | 10 | Observed: yes. Guess: no |
| `food.restrictions` | Foods your partner cannot eat or does not eat | list | 10 | Confirmed only |
| `food.dining` | Preferred dining experience | multi | 10 | Observed: yes. Guess: no |

Options for `food.dining`: Home-cooked meal; Casual restaurant; Fine dining; Street food; Cafe; Food delivery at home.

Note for `food.restrictions`: The question asks which foods to avoid. It does not ask for the reason. The reason can show health or religion data. Each recommendation that involves food tells the user to confirm restrictions, unless the source is `confirmed` and the engine can interpret each entry (`RECOMMENDATION_ENGINE.md`, Section 7).

### S3b — Favorites: Entertainment

| ID | Question | Type | Factor |
|---|---|---|---|
| `ent.movies` | Favorite movies and television shows | list | 10 |
| `ent.genres` | Favorite genres | multi + list | 10 |
| `ent.music` | Favorite music and artists | list | 10 |
| `ent.books` | Favorite books or authors | list | 10 |
| `ent.games` | Favorite games | list | 10 |

Guess OK for all rows: Observed: yes. Guess: no.

### S3c — Favorites: Lifestyle and Hobbies

| ID | Question | Type | Factor |
|---|---|---|---|
| `life.hobbies` | Hobbies and personal interests | list | 10 |
| `life.weekend` | Usual weekend activities | list | 10 |
| `life.social` | Preferred social activities | multi | 10 |
| `life.travel` | Travel preferences | multi | 10 |
| `life.places` | Favorite places | list | 10 |
| `life.wantToTry` | Things your partner wants to try or experience | list | 11 |

Options for `life.social`: One-on-one time; Small group; Large gathering; Family events; Online with friends.
Options for `life.travel`: Beach; Mountains and nature; City trips; Food trips; Short day trips; Staying home.

`life.wantToTry` supports date ideas that are new to both people. (`RESEARCH.md`, Section 4.5. Moderate or emerging support, short term.)

### S3d — Favorites: Gifts and Occasions

| ID | Question | Type | Factor | Guess OK |
|---|---|---|---|---|
| `gift.wishes` | Things your partner said they want | list | 2 | Confirmed by definition |
| `gift.types` | Types of gift your partner usually likes | multi | 10 | Observed: yes. Guess: no |
| `gift.flowers` | Favorite flowers, if any | list | 10 | Observed: yes. Guess: no |
| `gift.colors` | Favorite colors | list | 10 | Observed: yes. Guess: no |
| `gift.surprises` | How does your partner react to surprises? | single | 10 | No |

Options for `gift.types`: Practical items; Experiences; Handmade items; Food and treats; Flowers and plants; Books; Sentimental items; No gifts.
Options for `gift.surprises`: Surprises are welcome; Small surprises only; Knowing the plan first; Not sure.

`gift.wishes` always has the source `confirmed`. The application sets it. Basis: Gift receivers value requested gifts more than givers expect. (`RESEARCH.md`, Section 4.9. Moderate or emerging support. See the caution about Gino and Flynn 2011 in `RECOMMENDATION_ENGINE.md`, Section 9.)

### S4 — Emotional Needs

| ID | Question | Type | Options | Factor | Guess OK |
|---|---|---|---|---|---|
| `need.underStress` | When your partner has a hard day, what helps most? | multi | Someone who listens; Practical help; Advice, if asked for; Time alone first; Physical comfort; Distraction or fun | 3 | No |
| `need.asksForSupport` | How does your partner usually ask for support? | single | Asking directly; Giving hints; Becoming quiet; Not asking | 3 | Yes |
| `need.stressSigns` | How can you tell that your partner is stressed? | list | — | 4 | Yes |
| `need.currentLoad` | What is demanding for your partner at this time? | multi | Work or study; Family duties; Money pressure; A big change; Nothing unusual | 4 | Yes |
| `need.appreciated` | What makes your partner feel appreciated? | list | — | 5 | No |
| `need.caring` | Which caring actions matter to your partner? | multi | See below | 9 | No |
| `need.thanksFor` | Which efforts of your partner deserve more thanks? | list | — | 6 | Yes |

Options for `need.caring` (the user selects all that apply and can add items):
Kind or encouraging words; Undivided attention; Help with tasks; Physical affection; Thoughtful gifts; Support for personal goals; Support in difficult times; Shared activities.

Notes:

- `need.caring` is the optional love-languages reflection. It uses 8 options and allows many selections. The application does not calculate a "primary" item. Basis: The claim of one primary love language has no sufficient support. A broad profile of valued behaviors has moderate support. (`RESEARCH.md`, Section 4.4.)
- `need.currentLoad` uses broad categories. It does not include a health option. The user must not enter health details.
- When `need.underStress` is unknown, recommendations use the default "Listen first. Then ask what helps." (`RESEARCH.md`, Section 4.10.)

### S5 — Relationship Habits

| ID | Question | Type | Options | Factor | Guess OK |
|---|---|---|---|---|---|
| `habit.showsAffection` | How does your partner usually show affection to you? | multi | Same options as `need.caring` | 9 | Yes |
| `habit.disagreement` | During a disagreement, what does your partner usually do? | single | Discussing it immediately; Taking time before the discussion; Becoming quiet; Changing the topic | 8 | Yes |
| `habit.myPart` | During a disagreement, what do you usually do? | single | I push to discuss it immediately; I need time first; I become quiet; I change the topic | 8 | No source |
| `habit.afterConflict` | After a disagreement, what does your partner need? | single | Closeness and reassurance; Space first, then closeness; A clear solution; Not sure | 12 | No |
| `habit.talkTiming` | When does your partner prefer a difficult discussion? | single | Immediately; After some time; At a planned time; Not sure | 8 | No |
| `habit.qualityTime` | Which type of time together does your partner like most? | multi | Deep conversation; A shared activity; Quiet time in the same room; Going out; Time with friends or family | 9 | No |
| `habit.boundaries` | Which boundaries did your partner state? | list | — | — | Confirmed only |
| `habit.expectations` | What did your partner say they expect from the relationship? | list | — | 2 | Confirmed only |

Notes:

- `habit.myPart` is about the user. The demand-withdraw pattern has two roles, and the role depends on who wants a change, not on gender. (`RESEARCH.md`, Section 4.11. Strong support for the association only.) The application uses this answer for self-reflection text. It does not label either person.
- `habit.afterConflict` records a concrete need. It does not record an attachment style. (`RESEARCH.md`, Section 4.3.)
- `habit.boundaries` and `habit.expectations` accept all three sources, but an observed or guessed value is never permission: it only prompts the user to ask the partner.

### S6 — Important Dates

| ID | Question | Type | Notes |
|---|---|---|---|
| `date.birthday` | Birthday | date | Month and day. The year is optional. |
| `date.anniversary` | Anniversary | date | Month and day. The year is optional. |
| `date.other` | Other important dates | list of {label, date} | 10 items maximum. |
| `date.celebrations` | Which celebrations are important to your partner? | multi + list | Birthday; Anniversary; Christmas; Valentine's Day; Monthly anniversary ("monthsary"); Family occasions |

All rows: "No source", except `date.celebrations`, which uses the source labels.

The POC shows upcoming dates on the dashboard. It does not send reminders.

### S7 — Things I Still Want to Learn

This section is not a set of fixed questions. It contains:

1. Each question with `askPartner = true`.
2. Each answer with the source `guess`, in order of the factor rank.
3. Custom questions that the user adds (text, 20 maximum).
4. A small set of optional conversation starters, from easy topics to more personal topics.

For each item, the user can select "I asked" and enter the answer. The application then sets the source to `confirmed` and removes the item from the list.

Conversation starters are original text. They are not copied from the Aron "36 questions" procedure. That procedure was tested mainly with strangers. Evidence for established couples is limited. (`RESEARCH.md`, Section 4.5.) The application makes no claim about the effect of these questions.

## 5. Budget and schedule inputs

Date ideas depend on the user's budget and free time. These are facts about the user, not the partner.
The Insights page has two filters. The application stores the last selection.

| ID | Filter | Options |
|---|---|---|
| `ctx.budget` | Budget for this plan | Free; Up to PHP 500; PHP 500 to 2,000; More than PHP 2,000 |
| `ctx.time` | Time available | 1 hour; Half a day; A full day |

## 6. Decisions for review

| ID | Decision | Proposal | Alternative |
|---|---|---|---|
| D1 | Source labels and the "uncertain" mark | Three labels. `guess` is the "uncertain" mark. | A separate "uncertain" checkbox on each answer. This adds one more control to each question. |
| D2 | Birth date | Month and day. Optional year. | Full date mandatory. This stores the exact age, which is sensitive personal information. |
| D3 | Generational context | Do not show a generation label. | Show the label as plain information with a notice. The brief asks for "broad generational context when relevant". The research found no valid use for it. |
| D4 | Love languages | 8 caring actions, many selections, no "primary" result. | The 5 Chapman categories with a notice. |
| D5 | Question count | 55 questions in 9 short groups, all optional except the nickname. | Fewer questions. Remove S3b first. |

## 7. Optional self-assessment

The partner questionnaire above remains available without self-assessment. In Me, reuse applicable preference questions in the first person, with all questions optional. For example, pair “How do you like to unwind?” with the corresponding partner question. Keep self-reports separate from partner answers. Self-reports need neither a partner source label nor an ask-partner control.

Us compares paired responses. Show the source of the partner answer and invite confirmation of guesses before describing a shared preference. Only the separate optional chart form requests a birthplace.
