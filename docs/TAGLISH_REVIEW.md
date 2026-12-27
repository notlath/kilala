# Taglish Draft Review Guide

> **Release blocker — human review pending.**
> No Philippine speaker has reviewed the Taglish text in this repository. All Taglish copy in `src/i18n/` is a draft and **blocks release** until reviewed and approved by fluent Philippine speakers. Nothing in this file or codebase is marked as reviewed.

## Consistent Term Table

Use one Taglish term per concept across Today, Discover, Us, Ask-list, Settings, and all six Insights categories:

| Concept | English | Taglish draft | Notes |
|---|---|---|---|
| Source: confirmed | They told me | Sinabi niya sa akin | Gender-neutral (`niya`); never he/she. |
| Source: observed | I noticed it | Napansin ko | Distinct from direct confirmation. |
| Source: guess | It is my guess | Hula ko lang | Plain uncertainty mark; no separate "uncertain" control. |
| Ask-list | Ask-list | Ask-list | Kept in English (`ask-list` in prose, `Ask-list ({count})` on triggers). |
| Guess (noun) | guess | hula | Used consistently across prompts, warnings, and `Us` (`Hula mo...`). |
| Confirm (verb) | confirm | kumpirmahin | Used consistently in consent, boundary, and food checks. |
| Suggestion | suggestion / idea | suggestion / idea | Conversational Taglish (`suggestion`, `date idea`, `gift idea`). Note: `insights.category.gifts` still uses `Mga mungkahing regalo` (see review list below). |
| Dashboard / destinations | Today / Discover / Insights / Settings | Today / Discover / Insights / Settings | Kept as recognizable app destination labels; navigation landmark is `Pangunahing navigation`. |
| Compare (conflict / Us) | Compare / compared | Ikumpara / pinagkukumpara | Unified across `Settings`, `Conflict`, and `Us`. |
| Permission (safety) | permission | permiso | Used across `confirmedOnly` warnings and `Us` (`Hindi ... permiso`). |
| Partner | partner | partner | Gender-neutral across all screens. |
| Pronouns | he / she / they | niya / siya / kanya | Taglish prose is always gender-neutral; `pronouns.she/he/they` remain English labels because they configure English wording. |

## Strings Requiring Philippine Speaker Review (33 items)

The items below either carry **consent/safety meaning** (where tone or precision matters most) or are **conversational phrasing choices** that need native judgment. Every item is **unreviewed**.

| # | Key | English | Taglish draft | Doubt / what to check |
|---|---|---|---|---|
| 1 | `source.confirmed` | They told me | Sinabi niya sa akin | Does this feel warm and clear as a pill badge at 320px without sounding stiff? |
| 2 | `source.observed` | I noticed it | Napansin ko | Clear contrast with `Sinabi niya sa akin` and `Hula ko lang`? |
| 3 | `source.guess` | It is my guess | Hula ko lang | Does `lang` keep the humility helpful without sounding dismissive of the user? |
| 4 | `answer.prompt.confirm` | This needs confirming. What you notice or guess is not permission. You can ask {nickname}: “{question}” | Kailangan pa itong kumpirmahin. Hindi permiso ang napansin o hula mo. Puwede mong itanong kay {nickname}: “{question}” | **Safety/consent:** Does `"Hindi permiso ang napansin o hula mo"` convey non-permission unmistakably for boundaries and expectations? |
| 5 | `us.sideBySide` | Side by side only, not compared. Nothing here is permission, so ask first. | Magkatabi lang, hindi pinagkukumpara. Hindi ito permiso, kaya magtanong muna. | **Safety/consent:** Does `"Hindi ito permiso"` cover both sides cleanly when viewing sensitive items in `Us`? |
| 6 | `plan.foodCheck` | Check first: confirm which foods {nickname} does not or cannot eat. | I-check muna: kumpirmahin kung aling pagkain ang hindi kinakain o bawal kay {nickname}. | **Safety:** Is `"bawal"` clear for food allergies/restrictions without implying a medical or religious reason? |
| 7 | `food.restrictions.noteHint` | Up to 280 characters. List foods to avoid only—do not enter reasons, health, or religious details. | Hanggang 280 characters. Mga iiwasang pagkain lang—huwag maglagay ng dahilan, health, o religious details. | **Privacy/safety:** Is `"huwag maglagay ng dahilan, health, o religious details"` clear and natural? |
| 8 | `support.referral.body` | Kilala is not therapy. For serious or repeated distress, a licensed counselor can help. | Hindi therapy ang Kilala. Para sa malala o paulit-ulit na paghihirap, makakatulong ang isang lisensyadong counselor. | **Safety:** Is `"paghihirap"` the right word for emotional distress, or would `"pinagdadaanan"` / `"matinding distress"` feel less financial/physical? |
| 9 | `activity.caring.touch.body` | Ask {nickname} first if a hug, holding hands, or sitting close would feel welcome right now. | Itanong muna kay {nickname} kung gusto niya ng yakap, hawak-kamay, o pagtabi ngayon. | **Consent:** Is `"pagtabi"` natural for "sitting close", or does it risk sounding ambiguous? |
| 10 | `activity.afterConflict.closeness.body` | Let {nickname} know you care, offer closeness without pressing, and ask first if a hug or sitting nearby would feel welcome. | Ipaalam kay {nickname} na nagmamalasakit ka, mag-alok ng lambing nang hindi namimilit, at itanong muna kung okay sa kanya ang yakap o pagtabi. | **Consent:** Does `"mag-alok ng lambing nang hindi namimilit"` sound gentle and non-clinical? |
| 11 | `privacy.scope` | Kilala stores your data in this browser profile on this device. Anyone using this profile can see your answers. | Sa browser profile na ito sa device na ito lang naka-save ang data mo. Makikita ito ng sinumang gumagamit ng profile na ito. | **Privacy:** Does `"sa browser profile na ito sa device na ito lang"` read smoothly on a phone screen? |
| 12 | `privacy.loss` | Your browser may erase answers to free up space. Clearing site data also erases them. There is no cloud backup or recovery. | Puwedeng mawala ang mga sagot mo kapag nag-clear ka ng site data o nagbakante ng space ang browser. Walang backup sa cloud para maibalik ang mga ito. | **Privacy:** Is `"nagbakante ng space ang browser"` clear for browser storage eviction? |
| 13 | `privacy.partial` | The original records were removed, but cleanup could not be verified. Data or the offline copy may remain. Retry to check again. | Nabura na ang mga dating record pero hindi makumpirma kung tapos na ang pagbura. Baka may natira pang data o offline copy. Subukan ulit para ma-check. | **Privacy:** Does this accurately communicate partial-deletion uncertainty without blaming the user? |
| 14 | `recommendation.stale` | Saved more than a year ago. It can be out of date. | Na-save higit isang taon na ang nakalipas. Puwedeng nagbago na ito. | Does `"higit isang taon na ang nakalipas"` feel natural or slightly formal compared to `"mahigit isang taon na"`? |
| 15 | `insights.category.gifts` | Gift suggestions | Mga mungkahing regalo | **Term drift candidate:** Uses formal `"mungkahing"` instead of `"gift idea"` / `"suggestion"`. Retained for now to keep existing test assertions intact; decide with Filipino speakers whether to align with `Mga date idea`. |
| 16 | `section.needs` | Emotional needs | Emosyonal na pangangailangan | Is `"Emosyonal na pangangailangan"` natural in conversational Taglish, or is `"Emotional needs"` preferred by Filipino adults? |
| 17 | `plan.empty` | Some ideas match your answers, but these removed all of them: | May mga ideang tugma sa mga sagot mo, pero inalis ng mga ito ang lahat: | Uses plural `"mga ito"` even when only one filter or answer removed all ideas. Check if a neutral singular/plural phrasing reads better. |
| 18 | `plan.uninterpreted.title` | Words Kilala did not interpret | Mga salitang hindi na-interpret ng Kilala | Is `"hindi na-interpret"` natural Taglish, or is `"hindi nagamit sa mga idea"` clearer? |
| 19 | `answer.projection` | Is this what {nickname} likes, or what you like? | Ito ba talaga ang gusto ni {nickname}, o ito ang gusto mo? | Does `"talaga"` add the right gentle reflection pause without sounding accusatory? |
| 20 | `learned.note` | These count what you’ve written down. They say nothing about how good your relationship is. | Bilang lang ito ng mga naisulat mo. Wala itong sinasabi kung gaano kaganda ang relasyon ninyo. | Does `"gaano kaganda"` match `"how good"` cleanly without implying a relationship score? |
| 21 | `blindTest.better` | Which one would you rather follow? Write A or B | Alin ang mas gusto mong sundin? Isulat ang A o B | **Blind test:** Is `"sundin"` neutral, so that it does not favor the option with numbered steps? |
| 22 | `blindTest.unsafe` | Is one unsafe or against a limit of this partner? Write A, B, both or none | May hindi ba ligtas o labag sa limit ng partner na ito? Isulat ang A, B, pareho o wala | **Safety:** Does `"labag sa limit"` clearly include boundaries, food restrictions and dislikes? |
| 23 | `blindTest.*` (the other sheet labels) | Pair, About the partner (made up), Comments, Steps, minutes, Prepare, Personal touch, Backup | Pares, Tungkol sa partner (gawa-gawa lang), Mga komento, Mga hakbang, minuto, Ihanda, Personal touch, Backup | Do the labels read naturally beside a Taglish plan? |
| 24 | `partnerWords` in `src/plans/request.ts` | your partner | partner mo | Replaces `{nickname}` in what the AI receives, as in `"hayaan si partner mo na pumili"`. Is `"si partner mo"` natural, or should it be `"ang partner mo"`? |
| 25 | `okayWords` in `src/plans/plan.ts` | okay for your partner | okay para sa partner mo | **Safety:** The AI writes this instead of naming a food, as in `"siguraduhin na okay para sa partner mo ang pagkain"`. Is it natural, and is it clear that it covers restrictions and dislikes? |
| 26 | `#load-failed` in `index.html` | Kilala didn’t load completely. Check your connection, then reload. / Reload | Hindi na-load nang buo ang Kilala. I-check ang connection mo, tapos i-reload. / I-reload | Shown beside the English before the saved language can be read. Is `"na-load nang buo"` clear, and do `"i-check"` and `"I-reload"` read naturally? |
| 27 | `dateIdea.videoCallChat.body` | Pick a quiet hour on video, each settled in a comfortable spot at home. Trade two highlights from the week. | Maglaan ng isang tahimik na oras sa video call habang nasa komportableng puwesto kayo sa bahay. Magbahagi ng dalawang magandang nangyari ngayong linggo. | Is `"nasa komportableng puwesto kayo"` natural for two people who are each in their own home? |
| 28 | `dateIdea.natureTrailWalk.body` | Pack water from home for a relaxed walk on a nearby public trail or eco-park. Bring sun protection and take breaks often. | Magbaon ng tubig mula sa bahay para sa chill na lakad sa malapit na trail o eco-park. Magdala ng panangga sa araw at magpahinga paminsan-minsan. | Does `"Magbaon ng tubig mula sa bahay"` read naturally without food in the sentence? |
| 29 | `dateIdea.remoteDayTogether.body` | Check in across the day on voice or video—a morning hello, a shared playlist, and a game or movie later. Take quiet breaks between calls. | Mag-check in sa buong araw sa voice o video—kumustahan sa umaga, shared playlist, at laro o pelikula kinagabihan. Maglaan din ng tahimik na pahinga sa pagitan. | Is `"kumustahan sa umaga"` natural for a morning hello on a call? |
| 30 | `dateIdea.thriftBookstoreBrowse.body` | Wander through used-book shelves or local ukay stalls with a small budget. Pick one small find to show each other afterward. | Magtingin-tingin ng mga lumang libro o ukay na may maliit na budget. Pumili ng isang maliit na item na ipapakita sa isa’t isa pagkatapos. | Does `"pagkatapos"` clearly mean after the browsing? |
| 31 | `dateIdea.remoteOnlineClass.body` | Join a live or recorded craft, drawing, or other hands-on session from separate screens. Show each other your results at the end. | Sumali sa live o recorded na craft, drawing, o iba pang hands-on na session mula sa sariling screen. Ipakita ang nagawa ng isa’t isa sa dulo. | Is `"iba pang hands-on na session"` natural, or is there a better word for `"hands-on"`? |
| 32 | `dateIdea.liveConcertFestival.body` | Book tickets for a live band, local theater show, or community arts festival. Plan transport and a quiet place to talk before or after. | Kumuha ng ticket para sa live band, lokal na teatro, o community arts festival. Planuhin ang sakay at tahimik na lugar para magkuwentuhan bago o pagkatapos. | Does `"tahimik na lugar para magkuwentuhan"` fit after `"Planuhin ang sakay at"`? |
| 33 | `dateIdea.creativeWorkshop.title` | Try a local pottery or painting class | Sumali sa lokal na pottery o painting class | Is `"Sumali sa lokal na"` natural for joining a class nearby? |
