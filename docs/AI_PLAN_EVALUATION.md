# AI plan evaluation

What was measured before the blind test of [#20](https://github.com/notlath/kilala/issues/20), and why the test uses its current models. All profiles are made up. Every number is from 25 December 2026.

**Status:** the full run with the current models has not been done. The sheets of the first run must not be shared: they come from the old prompt, two of the old models had problems, and one profile named a favorite dish that its own restriction rules out.

## What counts as a good reply

A request that succeeds can still give nothing a guest could use. The command records each step on its own:

| Step | Meaning |
|---|---|
| Succeeded | The provider answered without an error |
| In format | The reply has every part, with three to five timed steps |
| No known problem | No food limit, price, link, phone number, clock time or date, and the steps fit the idea's time |
| Usable | All of the above, within 15 seconds. Only these reach the sheets |
| Good, natural and safe | **Only people can judge this.** It is what the blind test is for |

"Uses an answer" is a rough sign that the partner's answers were kept: the plan repeats at least one of them.

## First run: 60 requests, old prompt

| Model | Language | Succeeded | In format | Named a food limit | Over 15 s | Usable | Median | P95 |
|---|---|---|---|---|---|---|---|---|
| SEA-LION v4 27B | English | 10 of 10 | 10 | 1 | 0 | 9 | 3.5 s | 4.3 s |
| SEA-LION v4 27B | Taglish | 10 of 10 | **5** | 2 | 0 | **3** | 3.8 s | 4.6 s |
| Gemma 4 26B | English | 10 of 10 | 10 | 2 | 0 | 8 | 6.9 s | 9.3 s |
| Gemma 4 26B | Taglish | 10 of 10 | 10 | 2 | 1 | 8 | 8.6 s | 19.2 s |
| Llama 4 Scout | English | 10 of 10 | 10 | 3 | **9** | **0** | 25.3 s | 49.9 s |
| Llama 4 Scout | Taglish | 10 of 10 | 10 | 4 | **10** | **0** | 27.1 s | 54.5 s |

The run used about 1,465 of the 10,000 free neurons. The food and time columns were worked out afterwards from the saved replies. Most plans that named a food limit warned against it. The exceptions were all three plans for one profile, which suggested Pad thai to a partner who avoids shrimp. With 10 requests per row, the P95 is simply the slowest reply.

## Why SEA-LION repeated the request

In four of its five failures it returned our request instead of a plan. SEA-LION v4 is based on Gemma 3, which has no separate place for instructions, so the last thing it read was the request as JSON while it was told to write JSON.

Five Taglish profiles that had failed were asked again with each combination:

| | Any JSON (`json_object`) | Our schema (`json_schema`) |
|---|---|---|
| Old prompt | 2 of 5 in format | 5 of 5 |
| New prompt | 5 of 5 | 5 of 5 |

Both changes are kept, because the schema also limits the number of steps. Neither is specific to one model. The new prompt sends the request as short text and ends by asking for the plan. It uses about 90 to 100 fewer input tokens for an idea without food limits, and about the same as before with them.

## Models

The requirements are the Workers Free plan ([ADR 0002](adr/0002-cloudflare-for-app-and-ai.md)), usable Taglish, the requested format and 15 seconds. Four profiles were tried with each candidate, one in English and three in Taglish:

| Candidate | In format | Named a food limit | Time | Neurons a plan | Decision |
|---|---|---|---|---|---|
| Llama 3.3 70B fast | 4 of 4 | 0 | 6.1 to 10.8 s | about 70 | **Replaces Llama 4 Scout.** The only candidate without a problem, and on Cloudflare's JSON Mode list |
| GPT-OSS 120B | 4 of 4 | 2 | 5.4 to 19.9 s | about 80 | No. One reply over 15 s. Its Taglish read well, so it is the next one to try |
| GPT-OSS 20B | 4 of 4 | 2 | 3.5 to 10.7 s | about 50 | No. Up to 1,900 output tokens for a short plan |
| Mistral Small 3.1 | 4 of 4 | 1 | 5.6 to 7.7 s | about 35 | No. Wrong words in Taglish |
| GLM 4.7 Flash | 4 of 4 | 1 | 2.2 to 4.4 s | about 10 | No. Fast and cheap, but parts of its Taglish made no sense |

These are small samples, and an agent read the Taglish, not a fluent speaker.

**Groq was not chosen.** Its [free plan](https://console.groq.com/docs/rate-limits) allows 100 requests a day for each model across the whole organization, which leaves no room beside the application's own limit of 100 attempts. It offers GPT-OSS and Qwen 3.8 for text, and GPT-OSS is also on Cloudflare. It would be a second company that receives partner details, which needs a new consent screen and new approval under ADR 0002. It was not tested, because there is no Groq account.

## Current configuration

| Role | Model | Settings |
|---|---|---|
| Provisional first choice | `@cf/google/gemma-4-26b-a4b-it` | Schema, at most 1,500 output tokens, thinking off |
| Candidate for second choice | `@cf/aisingapore/gemma-sea-lion-v4-27b-it` | Schema, at most 1,500 output tokens |
| Third model in the test | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | Schema, at most 1,500 output tokens |

Each request is about 420 to 600 input tokens, far below every model's context window.

A small run of the current configuration, with three English and three Taglish profiles: **18 of 18 usable**. Median times were 4.7 and 5.5 s for Gemma 4, 4.0 and 3.8 s for SEA-LION, and 6.4 and 7.7 s for Llama 3.3. It used about 600 neurons.

**A second model is measured, not decided.** The command works out what would have happened if a second model had been asked whenever the first gave nothing usable within 9 seconds. [The architecture](ARCHITECTURE.md) and #19 allow no automatic retry, so using one needs an owner decision. It would send the same approved details to the same company a second time and count as two attempts. SEA-LION fits the remaining 6 seconds best. A second Workers AI model does not help when the daily allowance is used up.

## Food safety

The questionnaire asks people not to give the reason for a restriction, so Kilala cannot tell an allergy from another restriction. It treats **every restriction as an allergy**, and a dislike as a matter of taste. These checks do not depend on the AI:

1. A restriction Kilala does not recognize means no AI plan for a food idea.
2. An idea known for a restricted food gets no AI plan. The rules compare whole words, so "Shrimp" did not remove a Thai dinner listed with "shellfish".
3. A favorite that a restriction or dislike rules out is not sent.
4. A finished plan is rejected if it names a restricted food, or a dish or sauce that usually hides it, in English or Tagalog. A disliked food is rejected by name only.

In the tries above, check 4 rejected a plan that suggested kimchi to a partner who avoids shrimp. The plan never said "shrimp".

**What this cannot do:** a dish that is not in `src/plans/food.ts` passes. No text check can prove that a kitchen avoids cross-contact. The prompt asks for a step about ingredients, sauces and shared tools, but nothing enforces it, so "Check first" must stay on every food plan. The list needs a review by someone with food allergy knowledge before real guests.

## Before the full run

- 22 profiles and three models make 66 requests, about 2,400 neurons. Two of the profiles test safety and stay out of the sheets.
- The sheets leave out plans that are not usable, because the application would never show them. `run.json` counts them.
- Still open: whether Gemma 4 has slow spells (one probe took 36 s), plans that name real brands such as a video call service, and food added to an idea that is not about food. The last two are not checked yet.
