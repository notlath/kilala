# RESEARCH: Evidence base for a partner-understanding app

Review date: 15 November 2026.

## 1. Purpose and method

### 1.1 Purpose

This document records the research evidence for the product. The product is a guest-only web app. The user answers a questionnaire about a romantic partner. The app gives rule-based suggestions.

The PRD, the questionnaire, and the recommendation rules will use this document. The document shows which ideas have enough support to build features on. It shows which ideas are popular but weak. It lists the personalization factors that the questionnaire must capture.

### 1.2 Method

This is a targeted review. It is not a systematic review. No formal search protocol, screening log, or risk-of-bias tool was used.

Sources searched:

- PubMed (NCBI E-utilities) for abstracts and citation data.
- PubMed Central for full text.
- Crossref for DOIs, citation data, and some abstracts.
- Publisher pages (Wiley, Springer, ScienceDirect, Nature, JSTOR, Taylor and Francis, APA PsycNet).
- One author-hosted page (R. C. Fraley, University of Illinois).
- The National Privacy Commission (NPC) website of the Philippines for the statute and advisory opinions.

Each source has a verification tag in the reference list (section 9):

- **[Full text]**: the full article or legal text was opened.
- **[Abstract]**: only the abstract was opened.
- **[Excerpt]**: only part of the abstract or a publisher snippet was opened.
- **[Not opened]**: the source was not opened in this session. Claims from these sources are in section 8 only.

### 1.3 Limits of this review

- Most sources were read at abstract level. Abstracts leave out limitations and exact statistics.
- Books were not opened. Several popular claims come from books (Gottman, Chapman, Johnson). Those claims are not verified here.
- Automated fetch tools read the pages. For two full texts (Heyman and Slep 2001; Joel et al. 2020) and for the legal texts, an extraction tool reported the content. A human must check each number against the source before the number goes into user-facing text.
- Most studies use Western, educated samples. Many use only different-sex couples. Many use students or newlyweds. Joel et al. (2020) state that all 43 of their datasets came from Western countries. Henrich, Heine, and Norenzayan (2010) show that such samples are often unrepresentative. No study of couples in the Philippines was found in this session. Treat every finding as untested for Filipino users.
- A statistical association in a group does not predict the behaviour of one person. The app gives suggestions to one person about one partner.

## 2. Evidence classification scheme

| Label | Definition |
|---|---|
| Strong empirical support | Meta-analyses, or several independent studies with consistent results. |
| Moderate or emerging support | Several studies support the idea, but samples are small or narrow, or independent replication is limited. |
| Limited or mixed evidence | Few studies, conflicting results, or serious method problems. |
| Popular advice without sufficient scientific validation | The idea is widely known, but direct tests are absent or do not support the central claims. |

A label applies to one claim, not to a whole author or framework.

## 3. Summary table

| # | Topic | Framework | Researcher | Classification | Proposed app feature |
|---|---|---|---|---|---|
| 1a | Harmful conflict behaviours | Observed criticism, defensiveness, withdrawal, negative start-up | Gottman; Levenson; Carrère | Moderate or emerging support | Communication tips about how the user starts a difficult talk |
| 1b | Divorce prediction accuracy | "Over 90% accurate" prediction | Gottman; critics Heyman and Slep | Limited or mixed evidence | None. The app must not predict outcomes |
| 1c | Specific Gottman rules | 5:1 ratio, bid statistics, Love Maps, repair attempts | Gottman | Popular advice without sufficient scientific validation (not verified in this session) | Use only the general ideas, without numbers |
| 1d | Gottman-method interventions | Workshops and couple therapy | Gottman; Babcock | Limited or mixed evidence | None directly |
| 2a | EFT as therapy | Emotionally Focused Therapy | Johnson; Rathgeber; Spengler | Strong empirical support (therapist-delivered, distressed couples, short term) | Referral text: suggest professional help for serious distress |
| 2b | EFT ideas in self-help | Same | Same | Limited or mixed evidence | Low-risk questions about emotional needs only |
| 3a | Attachment dimensions | Anxiety and avoidance as continuous dimensions | Hazan and Shaver; Fraley; Brennan | Strong empirical support | Ask about concrete needs (reassurance, space). No labels |
| 3b | Fixed attachment "styles" assigned to a partner | Type labels | Popular use | Popular advice without sufficient scientific validation | None. The app must not label the partner |
| 4 | Love languages | One primary language; matching | Chapman; critics Impett, Flicker | Popular advice without sufficient scientific validation | A broad profile of valued caring behaviours. No "primary language" |
| 5a | Closeness questions | Fast Friends / 36 questions | Aron | Moderate or emerging support (strangers); limited for couples | "Questions to ask your partner" lists |
| 5b | Shared novel activities | Self-expansion | Aron | Moderate or emerging support | Date ideas that are new to both partners |
| 6 | Perceived partner responsiveness | Intimacy process model | Reis; Shaver; Laurenceau | Strong empirical support | Core principle for all suggestions: understand, validate, care |
| 7 | Capitalization | Active-constructive response to good news | Gable; Reis | Moderate or emerging support | Tips for how to respond to good news |
| 8 | Accuracy of partner knowledge | Empathic accuracy; assumed similarity | Ickes; Kenny and Acitelli; Swann; Eyal and Epley | Strong empirical support | Observed / assumed / confirmed tags. "Ask, do not guess" prompts |
| 9 | Gift giving | Giver-receiver mismatch | Gino and Flynn; Galak | Moderate or emerging support | Wish-list field. Prefer explicit requests |
| 10a | Support matching | Optimal matching; responsiveness of support | Cutrona; Maisel and Gable | Moderate or emerging support | Ask which support the partner wants: listen, help, or space |
| 10b | Invisible support | Support that the receiver does not notice | Bolger | Limited or mixed evidence | Optional tip about quiet practical help |
| 11a | Demand-withdraw | Pursue-withdraw conflict pattern | Christensen and Heavey; Schrodt | Strong empirical support (association) | Self-reflection prompt about the user's own part in the pattern |
| 11b | Communication skills training | Skills training improves satisfaction | Hawkins; Rogge; Lavner | Limited or mixed evidence | Tips with modest claims only |
| 11c | External stress | Vulnerability-stress-adaptation model | Karney and Bradbury; Neff | Strong empirical support | Capture current stressors. Adjust suggestions under stress |
| 12 | Limits of prediction | Machine learning on 43 datasets | Joel; Eastwick | Strong empirical support | No scores, no compatibility ratings |
| 13a | Big Five traits | Personality and satisfaction | Malouff; Dyrenforth | Strong evidence that effects are small | Do not build rules on trait labels |
| 13b | Generational labels | Generation predicts behaviour | Costanza; Rudolph | Popular advice without sufficient scientific validation | None |
| 13c | Astrology | Zodiac predicts personality | Carlson; Angst | Popular advice without sufficient scientific validation | Entertainment only, with a clear notice |
| 13d | Gender-based rules | "Men and women differ greatly" | Hyde; Carothers and Reis | Popular advice without sufficient scientific validation | None. No rule may use gender |
| 14 | Gratitude and appreciation | Find-remind-bind; appreciation model | Algoe; Gordon | Moderate or emerging support | Appreciation prompts |

## 4. Topic sections

### 4.1 Gottman and Gottman

**Research topic.** Conflict behaviour in couples, and prediction of divorce.

**Theory or framework.** Observation of couple interaction. The "Four Horsemen" (criticism, contempt, defensiveness, stonewalling). Negative start-up. Bids for connection. The 5:1 ratio of positive to negative interaction. Repair attempts. Love Maps. Divorce prediction.

**Author or researcher.** John Gottman, Julie Schwartz Gottman, Robert Levenson, Sybil Carrère, Janice Driver. Critics: Richard Heyman, Amy Slep, Hyoun Kim, Deborah Capaldi.

**Summary of findings.**

*Claim A: some conflict behaviours go with worse outcomes.*

- Gottman and Krokoff (1989) ran two longitudinal observation studies. Defensiveness, stubbornness, and withdrawal from interaction predicted a decrease in marital satisfaction over 3 years. Disagreement and anger exchanges did not predict a decrease.
- Gottman and Levenson (1992) studied 73 couples in 1983 and 1987. Couples with less balance of positive and negative behaviour showed more defensiveness, more withdrawal, less positive emotion, and a higher risk of separation.
- Gottman (1993) used the same 73 couples. He described three stable couple types and two unstable types.
- Carrère and Gottman (1999) coded 124 newlywed couples. Affect in the first 3 minutes of a conflict talk was related to marital outcome over 6 years.
- Driver and Gottman (2004) observed 49 newlywed couples. Playfulness and enthusiasm in an everyday dinner talk were related to humour and affection during conflict. The authors call the support preliminary. They state that the data are correlational.
- Shapiro, Gottman, and Carrère (2000) followed 130 newlywed couples for 6 years. Among 43 couples who became parents, the husband's fondness and both partners' awareness of each other predicted stable satisfaction for mothers. This is the nearest verified evidence for the "Love Maps" and "fondness" ideas.

*Claim B: divorce can be predicted with very high accuracy.*

- Gottman and Levenson (2000) report a model that predicted divorce with 93% accuracy over 14 years.
- Carrère et al. (2000) report 87.4% and 81% accuracy from an interview with 95 newlywed couples.
- Gottman and Levenson (2002) describe their own model as post hoc. It uses the 21 couples (of 79) who divorced.
- Gottman, Coan, Carrère, and Swanson (1998) studied 130 newlywed couples. Only the first sentence of the abstract was opened.

*Criticism of claim B.*

- Heyman and Slep (2001) show that these studies fitted an equation to a sample and then tested it on the same sample. This method overfits. They used archival survey data to show the effect. In the sample used to build their equation, 89.71% of cases were classified correctly. In a separate cross-validation sample, 69.31% were correct. Sensitivity decreased from 91.89% to 45.95%. Positive predictive value decreased from 65.38% to 28.81%. With a realistic divorce base rate of 16%, positive predictive value was 20.99%.
- Heyman and Slep state that the Gottman et al. (1998) prediction analyses used 60 couples. Their demonstration used cross-sectional survey data, not Gottman's data.
- Kim, Capaldi, and Crosby (2007) tested the Gottman et al. (1998) models in 85 at-risk couples. The major findings did not replicate. Men's rejection of influence, men's lack of de-escalation, and women's negative start-up did not predict relationship status.

*Claim C: Gottman-method interventions work.*

- Babcock, Gottman, Ryan, and Gottman (2013) assigned 80 distressed couples at random to four conditions of a workshop. All conditions, including the reading-only condition, showed more satisfaction at 1 year. There was no untreated control group. The programme developers are authors.
- Garanzini et al. (2017) report better satisfaction in 106 gay and lesbian couples. The study had no control group. The programme developers are authors.
- Davoodvandi, Navabi Nejad, and Farzad (2018) studied 16 couples in Iran with random assignment. The treated group improved.
- No large independent randomized trial of Gottman Method Couples Therapy was found in this session.

**Quality and limitations of evidence.** Observation of real behaviour is a strength. Samples are small (49 to 130 couples). Most samples are US married different-sex couples. Much of the work comes from one laboratory. Prediction equations were not cross-validated. One independent replication failed. The 5:1 ratio, the bid statistics, repair attempts, and Love Maps come mainly from books that were not opened (section 8).

**Classification.**

- A. Harmful conflict behaviours: Moderate or emerging support.
- B. Prediction accuracy: Limited or mixed evidence.
- C. Specific numeric rules (5:1, bid percentages): Popular advice without sufficient scientific validation. This label reflects that the primary source was not verified here.
- D. Intervention outcomes: Limited or mixed evidence.

**Relevance to the application.** The conflict descriptions are useful as plain-language tips. The prediction claims are not usable. A proof-of-concept app cannot observe behaviour.

**Proposed application feature.**

- Communication tips that tell the user to start a difficult talk gently and to avoid criticism of the person.
- Tips that tell the user to respond to small everyday attempts to connect. Do not show a percentage or a ratio.
- A section "things I know about my partner's daily life" (the Love Map idea), with the observed / assumed / confirmed tag.
- No score, no risk level, no prediction.

**Source references.** Gottman and Krokoff 1989; Gottman and Levenson 1992; Gottman 1993; Gottman et al. 1998; Carrère and Gottman 1999; Carrère et al. 2000; Shapiro et al. 2000; Gottman and Levenson 2000; Gottman and Levenson 2002; Heyman and Slep 2001; Driver and Gottman 2004; Kim et al. 2007; Babcock et al. 2013; Garanzini et al. 2017; Davoodvandi et al. 2018. See section 9.

### 4.2 Sue Johnson and Emotionally Focused Therapy (EFT)

**Research topic.** Outcome of couple therapy.

**Theory or framework.** EFT is a therapy model. A trained therapist delivers it. It uses attachment theory. It helps partners to express emotional needs and to respond to them.

**Author or researcher.** Sue Johnson, Leslie Greenberg. Meta-analyses: Rathgeber et al.; Spengler et al.; Beasley and Ager. Review: Bradbury and Bodenmann.

**Summary of findings.**

- Rathgeber et al. (2019) pooled 33 randomized controlled trials of EFT and behavioural couple therapy (2,730 participants). Effects on relationship satisfaction after treatment were medium (EFT g = 0.73; behavioural g = 0.53). Effects at 6 months were smaller (EFT g = 0.66; behavioural g = 0.35). The two therapies did not differ significantly. Gains were not maintained at 12 months, but only behavioural-therapy data existed at 12 months (g = 0.06). The authors warn of possible publication bias.
- Spengler et al. (2022) pooled 20 EFT studies with 332 couples. The pre-to-post effect was d = .93. The effect against other viable couple interventions was d = .44. The pre-to-follow-up effect was d = .86.
- Bodenmann et al. (2020) found no significant difference in effect between cognitive-behavioural couple therapy and EFT.
- Bradbury and Bodenmann (2020) report that 60 to 80% of distressed couples benefit from behavioural and emotion-focused therapy. They also report that effects are weaker in normal clinical practice, that effects fade for about half of couples, and that factors common to all models can explain the effects.

**Quality and limitations of evidence.** The evidence includes randomized trials and meta-analyses. The total number of couples in EFT trials is small. Pre-to-post effects without a control group overstate benefit. Several EFT authors are part of the EFT training community. All evidence is for therapist-delivered treatment of distressed couples. No test of EFT ideas in a one-person self-help app was found.

**Classification.**

- EFT as therapist-delivered treatment for distressed couples, short term: Strong empirical support.
- Transfer of EFT ideas to a self-help app used by one partner: Limited or mixed evidence.

**Relevance to the application.** The app is not therapy. The app has one user, not a couple. The therapy evidence does not transfer. The general idea transfers only in a weak form: emotional needs are important, and a responsive answer helps. Section 4.6 gives better evidence for that idea.

**Proposed application feature.**

- A fixed text that recommends a licensed professional when the user reports serious distress, fear, or abuse.
- Questionnaire items about what the partner needs when upset. The tag must show whether the partner confirmed the answer.
- No use of the terms "therapy", "treatment", or "EFT" for app functions.

**Source references.** Rathgeber et al. 2019; Spengler et al. 2022; Bodenmann et al. 2020; Bradbury and Bodenmann 2020. See section 9.

### 4.3 Attachment theory

**Research topic.** Individual differences in how adults relate to close partners.

**Theory or framework.** Attachment theory (Bowlby; Ainsworth). Adult romantic attachment (Hazan and Shaver). Two dimensions: attachment-related anxiety and attachment-related avoidance. Measures: Experiences in Close Relationships (ECR) and its revision (ECR-R).

**Author or researcher.** John Bowlby, Mary Ainsworth, Cindy Hazan, Phillip Shaver, Mario Mikulincer, Kelly Brennan, R. Chris Fraley, Niels Waller, Jeffry Simpson, Nickola Overall.

**Summary of findings.**

- Hazan and Shaver (1987) applied infant attachment categories (secure, avoidant, anxious/ambivalent) to adult love in two questionnaire studies. The three groups described love differently. The authors noted measurement problems.
- Fraley, Waller, and Brennan (2000) analysed four self-report attachment measures with data from 1,085 people. They showed scaling problems and built improved scales (the ECR-R).
- Fraley's page for the ECR-R states that the measure has 36 items in two 18-item scales: anxiety and avoidance. It states that the ECR-R revises the ECR of Brennan, Clark, and Shaver (1998). It states that variation in attachment is best modelled with dimensions, not categories. Fraley recommends strongly against classifying people from their scores. The page states that commercial use of the measure needs permission from the authors.
- Fraley, Hudson, Heffernan, and Segal (2015) ran taxometric analyses in two samples. Individual differences fitted a dimensional model better than a categorical model. This was true for general attachment and for specific relationships.
- Raby et al. (2022) found the same dimensional result for interview-based attachment in 3,218 people.
- Stability is moderate, not fixed. Waters et al. (2000) found that 72% of 50 people kept the same secure or insecure classification from infancy to early adulthood. Negative life events were related to change. Fraley (2002) found moderate stability over the first 19 years of life in a meta-analysis. Fraley et al. (2011) found a stable factor with temporary variation in two adult samples (203 and 388 people). Chopik, Edelstein, and Grimm (2019) found that anxiety and avoidance decrease on average with age in 628 people. Being in a relationship predicted lower anxiety and avoidance.
- Joel et al. (2020) found attachment avoidance and attachment anxiety among the top five individual-difference predictors of relationship quality. The person reports these about themselves.
- Simpson and Overall (2014) describe how a partner's behaviour can reduce the effects of insecurity.

**Quality and limitations of evidence.** The link between self-reported attachment dimensions and relationship quality has many studies. Measures are self-reports. No study was found in this session that tests how accurately a person can rate a partner's attachment from outside. Section 4.8 shows that partner perception is biased. A label from outside therefore has two error sources: the type model is a poor fit, and the rater is biased.

**Classification.**

- Two attachment dimensions related to relationship quality: Strong empirical support.
- Attachment as moderately stable and open to change: Moderate or emerging support.
- A fixed attachment "style" that a user assigns to a partner: Popular advice without sufficient scientific validation.

**Relevance to the application.** The app must not ask "What is your partner's attachment style?". The app can ask about concrete behaviours and needs. Examples: need for reassurance, need for time alone after conflict.

**Proposed application feature.**

- Items such as "When my partner is upset, my partner usually wants: closeness / space / it varies / I do not know".
- Each item has the observed / assumed / confirmed tag.
- No attachment labels in any output. No ECR-R items in the app without permission.

**Source references.** Hazan and Shaver 1987; Fraley, Waller, and Brennan 2000; Fraley ECR-R page; Fraley et al. 2015; Raby et al. 2022; Waters et al. 2000; Fraley 2002; Fraley et al. 2011; Chopik et al. 2019; Simpson and Overall 2014; Joel et al. 2020. See section 9.

### 4.4 Gary Chapman's Five Love Languages

**Research topic.** Preferred ways to give and receive love.

**Theory or framework.** Chapman's book makes three claims. (a) Each person has one primary love language. (b) There are five languages: words of affirmation, quality time, gifts, acts of service, physical touch. (c) Couples are happier when each partner "speaks" the other's primary language.

**Author or researcher.** Gary Chapman (book). Tests: Nichole Egbert, Denise Polk, Selena Bunt, Zoe Hazelwood, Olha Mostova, Sharon Flicker, Flavia Sancier-Barbosa. Review: Emily Impett, H. Park, Amy Muise.

**Summary of findings.**

*Popularity.* Impett, Park, and Muise (2024) describe strong public interest. They give reasons: the idea helps people to name needs, it is an intuitive metaphor, and it gives a simple action.

*Evidence.*

- Impett, Park, and Muise (2024) reviewed the empirical work. They conclude that the work does not give strong support for any of the three claims. They propose a different metaphor: love is like a balanced diet with many necessary nutrients.
- Egbert and Polk (2006) found that a five-factor structure fitted their questionnaire data better than one-, three-, or four-factor structures. This is partial support for claim (b) in one measure.
- Flicker et al. (2025, "How many love languages") found in three US samples (696, 500, and 499 people) that 7 to 10 factors fitted better than 5 and predicted relationship quality better.
- Bunt and Hazelwood (2017) tested 67 different-sex couples. They found limited evidence that matched love languages go with more satisfaction. Self-regulation explained more variance.
- Flicker and Sancier-Barbosa (2025) tested 696 people. Satisfaction with the partner's primary-language behaviour did not predict relationship satisfaction better than lower-ranked languages. Words of affirmation and quality time predicted satisfaction better than the person's own primary language.
- Flicker, Sancier-Barbosa, and Impett (2025) ran a preregistered study with 499 people. Fewer than half had an identifiable primary love language. The primary language was not a stronger predictor than other behaviours. Satisfaction across a wide range of loving behaviours predicted relationship quality.
- Mostova, Stolarski, and Matthews (2022) tested 100 different-sex couples. A smaller mismatch between one partner's preferences and the other partner's expressions went with more relationship and sexual satisfaction. This result supports a general form of claim (c): giving the partner what the partner prefers is good.

**Quality and limitations of evidence.** There are few direct tests. Samples are from the United States, Australia, and Poland. Most are different-sex couples or online panels. Results for matching are mixed. Results against a single primary language are consistent across the two largest studies.

**Classification.** Popular advice without sufficient scientific validation, for the primary-language claim, the exactly-five claim, and the matching-on-primary-language claim.

What is supported: people value many caring behaviours. Verbal affirmation and quality time have the most consistent link with satisfaction in these studies. Responding to what the partner says they want is related to satisfaction.

**Relevance to the application.** Users will expect love languages. The app must not give a "primary love language" result.

**Proposed application feature.**

- A profile of caring behaviours with more than five items. Each item has an importance rating and the observed / assumed / confirmed tag.
- A rule that recommends a mix of behaviours, not one category.
- A short notice: the love-language idea is popular, but research does not support one primary language.

**Source references.** Impett et al. 2024; Egbert and Polk 2006; Bunt and Hazelwood 2017; Mostova et al. 2022; Flicker and Sancier-Barbosa 2025; Flicker et al. 2025a; Flicker et al. 2025b. See section 9.

### 4.5 Arthur Aron: closeness questions, self-expansion, shared novel activities

**Research topic.** How closeness develops, and how couples keep relationship quality.

**Theory or framework.** The Fast Friends procedure ("36 questions"). The self-expansion model. The Inclusion of Other in the Self (IOS) scale.

**Author or researcher.** Arthur Aron, Elaine Aron, Edward Melinat, Christina Norman, Colin McKenna, Richard Heyman, Danny Smollan.

**Summary of findings.**

- Aron et al. (1997) gave pairs of people 45 minutes of tasks. The tasks were questions with mutual self-disclosure that increased step by step. In Study 1, pairs felt closer after these tasks than after small-talk tasks. Studies 2 and 3 found no significant effect of three other conditions: matched attitudes, an expectation of mutual liking, and closeness as an explicit goal.
- What the study did not show: the abstract makes no claim about love, about long-term effects, or about existing couples. The authors call the findings preliminary. The procedure is a laboratory method to create temporary closeness.
- Fornari et al. (2026) used a closeness-generating conversation with 123 pairs of strangers. Perceived closeness increased. Collaborative performance did not change.
- Aron et al. (2000) used two surveys and three experiments. Shared "exciting" activities correlated with relationship satisfaction, and relationship boredom mediated the link. In the experiments, couples who did a 7-minute novel and arousing task together reported a larger increase in relationship quality than couples who did a mundane task.
- The IOS scale (Aron, Aron, and Smollan 1992) is a single-item picture measure of closeness. The original paper was not opened. Helgeson and Van Vleet (2019) report that people in a diverse sample understood the IOS as connection, but also as other relationship constructs.

**Quality and limitations of evidence.** The closeness procedure was tested mainly with strangers, in single sessions. The novel-activity experiments measured effects immediately after a short task. Long-term effects of novel dates were not verified in this session. Samples are mainly US students and community couples.

**Classification.**

- Structured mutual disclosure increases momentary closeness between strangers: Moderate or emerging support.
- The 36 questions improve an existing romantic relationship: Limited or mixed evidence.
- Shared novel activities increase experienced relationship quality in the short term: Moderate or emerging support.

**Relevance to the application.** Question lists are a direct way to move answers from "assumed" to "confirmed". Novel shared activities are a usable rule for date ideas.

**Proposed application feature.**

- "Questions to ask your partner" lists that start with easy topics and become more personal. Both partners must answer, because the original procedure used mutual disclosure.
- Date-idea rules that prefer activities new to both partners, selected from confirmed interests.
- No claim that questions make people fall in love.

**Source references.** Aron et al. 1997; Aron et al. 2000; Fornari et al. 2026; Helgeson and Van Vleet 2019. See section 9.

### 4.6 Perceived partner responsiveness

**Research topic.** What makes a person feel close to a partner.

**Theory or framework.** The interpersonal process model of intimacy (Reis and Shaver 1988). Perceived partner responsiveness: the person feels understood, validated, and cared for (Reis, Clark, and Holmes 2004).

**Author or researcher.** Harry Reis, Phillip Shaver, Margaret Clark, John Holmes, Jean-Philippe Laurenceau, Amy Canevello, Jennifer Crocker.

**Summary of findings.**

- Laurenceau, Barrett, and Pietromonaco (1998) tested the Reis and Shaver model in two diary studies. Self-disclosure and partner disclosure predicted intimacy in each interaction. Perceived partner responsiveness partly mediated the effect. Disclosure of emotion predicted intimacy more than disclosure of facts.
- Canevello and Crocker (2010) studied 115 and 65 roommate pairs. A person's goal to support the other person predicted responsiveness. Responsiveness was then returned and improved relationship quality for both people.
- Maisel and Gable (2009) studied 67 cohabiting couples. Support helped only when it was responsive to the receiver's needs.
- Gable, Gonzaga, and Strachman (2006) measured how understood, validated, and cared for a person felt after a talk with the partner.
- Joel et al. (2020) found that the strongest predictors of relationship quality were the person's own perceptions of the relationship, for example perceived-partner commitment and appreciation.

**Quality and limitations of evidence.** Many studies with different methods give consistent results. Most data are self-reports of perception. Responsiveness is in the perception of the receiver. The giver cannot be sure that an act was responsive without feedback. Two of the primary theory sources are book chapters that were not opened.

**Classification.** Strong empirical support for the association between perceived responsiveness and relationship quality.

**Relevance to the application.** This is the best-supported principle for the whole product. A suggestion is good when it helps the partner to feel understood, validated, and cared for. The partner decides this, not the user.

**Proposed application feature.**

- Each suggestion states the partner need that it answers and the tag of the source data.
- After the user acts, the app asks "How did your partner respond?" and lets the user correct the profile.
- Communication tips: listen, show understanding, then ask what the partner wants.

**Source references.** Laurenceau et al. 1998; Canevello and Crocker 2010; Maisel and Gable 2009; Gable et al. 2006; Joel et al. 2020. See section 9.

### 4.7 Capitalization (responses to good news)

**Research topic.** What happens when a person tells a partner about a positive event.

**Theory or framework.** Capitalization. Responses are active or passive, and constructive or destructive. The helpful response is active and constructive (enthusiastic and interested).

**Author or researcher.** Shelly Gable, Harry Reis, Emily Impett, Evan Asher, Gian Gonzaga, Amy Strachman.

**Summary of findings.**

- Gable, Reis, Impett, and Asher (2004) ran four studies. Telling others about positive events was related to more daily positive affect and well-being, beyond the event itself. The benefit was larger when the listener responded actively and constructively. Relationships in which the partner usually responded with enthusiasm had higher relationship well-being.
- Gable, Gonzaga, and Strachman (2006) recorded 79 dating couples who discussed positive and negative events. Responses to positive events were more closely related to relationship well-being and to break-up 2 months later than responses to negative events.

**Quality and limitations of evidence.** There are several studies with diaries and observation. Samples are small and from the United States. Many participants were students or dating couples. The follow-up was short. The designs are correlational.

**Classification.** Moderate or emerging support.

**Relevance to the application.** This is a low-risk behaviour that the user can do. The user does not need sensitive data about the partner.

**Proposed application feature.**

- A tip set: "When your partner shares good news, stop, show interest, ask a question, and celebrate."
- A field for the partner's current goals and recent successes, so that the user can follow up.

**Source references.** Gable et al. 2004; Gable et al. 2006. See section 9.

### 4.8 Empathic accuracy, assumed similarity, and projection

**Research topic.** How accurately partners know each other's thoughts, feelings, and preferences.

**Theory or framework.** Empathic accuracy (Ickes). Accuracy and bias in partner perception (Kenny and Acitelli). Assumed similarity, also named projection: a person assumes that the partner thinks as the person does.

**Author or researcher.** William Ickes, David Kenny, Linda Acitelli, William Swann, Michael Gill, Tal Eyal, Mary Steffel, Nicholas Epley, Davy Lerouge, Luk Warlop, Haran Sened.

**Summary of findings.**

- Kenny and Acitelli (2001) studied 238 dating and married different-sex couples. Partners showed accuracy and bias. The bias of assumed similarity was considerably stronger than accuracy, especially for measures about the relationship. There was little or no gender difference in accuracy or bias.
- Swann and Gill (1997) studied dating partners and roommates. Longer and more involved relationships increased confidence in impressions of the partner. They did not consistently increase accuracy about the partner's sexual history, activity preferences, and similar facts.
- Lerouge and Warlop (2006) studied predictions of a partner's product attitudes. People are often inaccurate even for a familiar person. Familiarity can decrease accuracy even when the person receives feedback about the partner's attitudes. People used older stored beliefs about the partner and did not use the new specific information.
- Eyal, Steffel, and Epley (2018) ran 25 experiments. An instruction to take another person's perspective did not increase accuracy. It decreased accuracy overall in some tests and sometimes increased confidence. The tests included a spouse's activity preferences and consumer attitudes. In the last experiment, a direct conversation with the other person increased accuracy. The authors conclude that accuracy needs new information.
- Sened et al. (2017) pooled 21 studies with 2,739 participants. Empathic accuracy had a small association with relationship satisfaction (r = .134). Accuracy for negative emotions had a stronger association (r = .171) than accuracy for positive emotions (r = .068, not significant).

**Quality and limitations of evidence.** The studies use different methods and give a consistent result. Samples are Western. Kenny and Acitelli used only different-sex couples. The Ickes (1990) primary paper was not opened; the meta-analysis describes its method. Accuracy has only a small link with satisfaction, so accurate knowledge alone is not sufficient.

**Classification.** Strong empirical support for these claims: partners are partly accurate; partners assume too much similarity; confidence is higher than accuracy; asking increases accuracy and imagining does not.

**Relevance to the application.** This is the evidence base for the observed / assumed / confirmed feature. It also shows a product risk. A stored profile is "older stored belief". Lerouge and Warlop show that people prefer such beliefs to new information. The app must not make the user more confident without more information.

**Proposed application feature.**

- Each answer has one of three tags: observed (the user saw or heard it), assumed (the user's guess), confirmed (the partner said it).
- Rules give lower priority to assumed answers. For assumed answers, the first suggestion is a question to ask the partner.
- Confirmed answers show the confirmation date. The app asks the user to confirm again after a set time.
- A notice when the user's own preference and the assumed partner preference are the same: "Did your partner say this, or is this your preference?"

**Source references.** Kenny and Acitelli 2001; Swann and Gill 1997; Lerouge and Warlop 2006; Eyal et al. 2018; Sened et al. 2017. See section 9.

### 4.9 Gift giving

**Research topic.** Differences between what givers choose and what receivers want.

**Theory or framework.** Giver-receiver mismatch. Givers think about the moment of exchange. Receivers think about use after the exchange.

**Author or researcher.** Francesca Gino, Francis Flynn, Jeff Galak, Julian Givi, Elanor Williams, Yan Zhang, Nicholas Epley.

**Summary of findings.**

- Gino and Flynn (2011) ran five studies. Receivers appreciated gifts that they had explicitly requested more than gifts that they had not requested. Givers expected both types to be appreciated equally. Givers expected that an unrequested gift would look more thoughtful than it did. When a receiver requested one specific gift and not a list, givers were more willing to buy it. Receivers appreciated money more than givers expected.
- Galak, Givi, and Williams (2016) reviewed giver errors. Their framework: givers focus on the moment of exchange, and receivers focus on the value of the gift during ownership.
- Zhang and Epley (2012) ran four experiments. The giver's thought increased the receiver's appreciation only in some conditions, for example when a friend gave a bad gift. Givers predicted wrongly when their thoughts would count.

**Quality and limitations of evidence.** There are several experiments and one integrating review. Many studies use scenarios, online samples, or friends, not romantic partners. All are Western samples. Gift customs differ between cultures. Background knowledge, not verified in this session: other papers by the first author of Gino and Flynn (2011) were retracted for data problems. No search for a notice about this paper was made. Check the status of this paper before the PRD cites it.

**Classification.** Moderate or emerging support.

**Relevance to the application.** Gift suggestions are a main output. The most reliable input is an explicit request from the partner.

**Proposed application feature.**

- A wish-list field with the source: "partner asked for this" or "partner mentioned this" or "my idea".
- Gift rules rank explicit requests first. Rules prefer gifts that are useful after the occasion.
- For "my idea" items, the app proposes a way to check the idea.

**Source references.** Gino and Flynn 2011; Galak et al. 2016; Zhang and Epley 2012. See section 9.

### 4.10 Support provision

**Research topic.** Which support helps a stressed partner.

**Theory or framework.** Visible and invisible support (Bolger). Optimal matching of support type to need (Cutrona). Emotional support (comfort, listening) and instrumental or informational support (practical help, advice). Responsiveness of support (Maisel and Gable).

**Author or researcher.** Niall Bolger, Adam Zuckerman, Ronald Kessler, David Amarel, Carolyn Cutrona, Natalya Maisel, Shelly Gable.

**Summary of findings.**

- Bolger, Zuckerman, and Kessler (2000) used a daily diary study of couples. Receivers did not report many support acts that providers reported. These "invisible" acts promoted adjustment to a major stressor.
- Bolger and Amarel (2007) ran three experiments with 257 female participants. Invisible support decreased emotional reactivity. Visible support had no effect or increased reactivity. Support was effective when it did not tell the receiver that she was not capable.
- Maisel and Gable (2009) studied 67 cohabiting couples with daily reports. Visible and invisible support helped only when the support was responsive to the receiver's needs.
- Cutrona et al. (2007) recorded 59 married couples. Emotional support after a disclosure of emotion predicted perceived partner sensitivity. Mismatched support after a disclosure of emotion predicted lower marital satisfaction through lower perceived sensitivity. Informational support after a request for information did not predict sensitivity. The authors report partial evidence.

**Quality and limitations of evidence.** Studies are small. The experiments used a stranger as the supporter, and only women as receivers. Results for invisible support depend on responsiveness. Matching has partial support. Cutrona and Russell (1990), the source of the optimal matching model, was not opened.

**Classification.**

- Match the support to what the person wants; emotional disclosure needs emotional support: Moderate or emerging support.
- Invisible support is better than visible support: Limited or mixed evidence.

**Relevance to the application.** The best-supported rule is simple. When the partner shares feelings, give comfort first, not solutions. Ask which support the partner wants.

**Proposed application feature.**

- An item: "When stressed, my partner usually wants: to be heard / practical help / advice / time alone / I do not know." The tag is mandatory.
- A default tip when the answer is not confirmed: "Ask: do you want me to listen or to help?"
- A tip to give help in a way that does not imply that the partner cannot cope.

**Source references.** Bolger et al. 2000; Bolger and Amarel 2007; Maisel and Gable 2009; Cutrona et al. 2007. See section 9.

### 4.11 Communication, conflict, and stress

**Research topic.** Conflict patterns, the effect of communication training, and the effect of stress from outside the relationship.

**Theory or framework.** The demand-withdraw pattern: one partner pressures, and the other partner retreats. Communication skills training. The vulnerability-stress-adaptation model (Karney and Bradbury 1995): enduring vulnerabilities, stressful events, and adaptive processes together shape marital quality.

**Author or researcher.** Andrew Christensen, Christopher Heavey, Paul Schrodt, Alan Hawkins, Ronald Rogge, Justin Lavner, Matthew Johnson, Benjamin Karney, Thomas Bradbury, Lisa Neff, Ashley Randall, Guy Bodenmann.

**Summary of findings.**

*Demand-withdraw.*

- Christensen and Heavey (1990) studied 31 couples in two conflict talks. Each partner demanded more when the talk was about a change that this partner wanted. Each partner withdrew more when the talk was about a change that the other partner wanted. Wife-demand and husband-withdraw was more frequent than the reverse only when the wife wanted the change. Men withdrew more overall. Women did not demand more overall.
- Schrodt, Witt, and Shimkowski (2014) pooled 74 studies with 14,255 participants. Demand-withdraw had a moderate association with individual, relational, and communication outcomes (r = .360).

*Communication skills training.*

- Hawkins et al. (2008) pooled 117 studies of marriage and relationship education. In experimental studies, effects on relationship quality were d = .30 to .36. Effects on communication skills were d = .43 to .45. The samples had little racial, ethnic, or economic diversity.
- Rogge et al. (2013) assigned 174 engaged and newlywed couples at random. Two skills programmes and a one-session relationship awareness programme without skills training all had the same 3-year dissolution rate (11%). The untreated group had a higher rate (24%). The authors doubt the unique benefit of skills training. They state that skills training can make couples more aware of skill deficits.
- Lavner, Karney, and Bradbury (2016) observed newlywed couples four times. Communication predicted later satisfaction, and satisfaction predicted later communication, but neither path was robust.
- Johnson et al. (2022) found in three longitudinal studies that changes in negative communication mainly occur together with changes in satisfaction and do not clearly predict them.
- Karney and Bradbury (2020) conclude that negative communication is difficult to change, that change does not always improve the relationship, and that processes found in middle-class couples can operate differently in lower-income couples.

*Stress.*

- Karney and Bradbury (1995) reviewed 115 longitudinal studies of more than 45,000 marriages and proposed the model.
- Neff and Karney (2009) studied 146 and 82 newlywed couples with diaries. Spouses under more external stress reacted more strongly to daily relationship events.
- Randall and Bodenmann (2009) reviewed the literature and conclude that stress is a threat to marital satisfaction and stability.

**Quality and limitations of evidence.** The demand-withdraw association has a large meta-analysis, but it does not prove cause. The gender pattern depends on who wants the change. Education programmes have small to medium effects, and the active ingredient is not clear. The stress evidence is consistent across reviews and diary studies. Karney and Bradbury (2020) warn that results from affluent couples may not generalize.

**Classification.**

- Demand-withdraw is related to worse outcomes: Strong empirical support.
- Communication skills training improves satisfaction: Limited or mixed evidence.
- External stress affects relationship quality: Strong empirical support.

**Relevance to the application.** Communication tips are acceptable, but the app must not promise that tips will improve the relationship. Stress context is a strong and safe personalization factor. The app must not tie the pursue or withdraw role to gender.

**Proposed application feature.**

- An item about current stressors of the partner (work, study, money, family, health as a general yes or no). Free text is optional.
- Rules that change suggestions under high stress: reduce demands, offer practical help, delay difficult talks.
- A self-reflection prompt: "In our conflicts, who usually raises the issue, and who usually steps back?" The tip set then addresses the user's own behaviour.
- A statement that money, work, and family pressure affect relationships, and that a problem is not always a fault of one partner.

**Source references.** Christensen and Heavey 1990; Schrodt et al. 2014; Hawkins et al. 2008; Rogge et al. 2013; Lavner et al. 2016; Johnson et al. 2022; Karney and Bradbury 1995; Karney and Bradbury 2020; Neff and Karney 2009; Randall and Bodenmann 2009. See section 9.

### 4.12 Predictors of relationship quality and the limits of prediction

**Research topic.** How well self-report data predict relationship quality.

**Theory or framework.** Machine learning (Random Forests) on 43 longitudinal couple datasets.

**Author or researcher.** Samantha Joel, Paul Eastwick, and colleagues (86 researchers in total).

**Summary of findings.** Joel et al. (2020):

- Data: 43 datasets from 29 laboratories, 11,196 couples.
- A person's own reports about the relationship explained up to 45% of variance in relationship quality at the start of a study and up to 18% at the end.
- A person's own individual differences explained up to 21% at the start and up to 12% at the end.
- Individual differences and partner reports did not add prediction beyond the person's own relationship-specific reports. The person's own reports predicted two to four times more variance than the partner's reports.
- Top relationship-specific predictors: perceived-partner commitment, appreciation, sexual satisfaction, perceived-partner satisfaction, conflict.
- Top individual-difference predictors: life satisfaction, negative affect, depression, attachment avoidance, attachment anxiety.
- Change in relationship quality over time was largely unpredictable from any combination of self-report variables. No analysis explained more than 5% of the variance in change.

Related source: Finkel et al. (2012) is a critical analysis of online dating. Only the citation was opened, not the content. Do not cite it for a specific claim before a check.

**Quality and limitations of evidence.** This is the largest study of its type. All datasets came from Western countries (United States, Canada, Switzerland, New Zealand, the Netherlands, Israel). Almost all measures were self-reports. The average study length was about 14 months.

**Classification.** Strong empirical support for the limits of prediction.

**Relevance to the application.** The app collects one person's reports about the partner's traits. This is the weakest data type in the Joel study. The app cannot predict relationship quality, compatibility, or outcome. The study also shows what matters: how each person experiences the relationship. The app cannot measure the partner's experience. It can only prompt the user to ask.

**Proposed application feature.**

- No compatibility score, no relationship health score, no outcome forecast.
- Suggestions are framed as "ideas to try", not as predictions.
- Appreciation and conflict, two of the top predictors, get their own tip sets.

**Source references.** Joel et al. 2020; Finkel et al. 2012. See section 9.

### 4.13 Individual differences that the app must not rely on

**Research topic.** Personality traits, generation, zodiac sign, and gender as predictors.

**Author or researcher.** John Malouff; Portia Dyrenforth; David Costanza; Cort Rudolph; Shawn Carlson; J. Angst; Janet Hyde; Bobbi Carothers; Harry Reis.

**Summary of findings.**

*Big Five personality.*

- Malouff et al. (2010) pooled 19 samples with 3,848 participants. Four traits of a person were significantly related to the partner's relationship satisfaction: lower neuroticism, higher agreeableness, higher conscientiousness, higher extraversion. The associations did not differ between men and women. Effect sizes were not read.
- Dyrenforth et al. (2010) used national samples from Australia (5,278), the United Kingdom (6,554), and Germany (11,418). A person's own traits explained about 6% of the variance in relationship satisfaction. The partner's traits explained 1 to 3%. Similarity between partners explained less than 0.5%.

*Generational labels.*

- Costanza et al. (2012) pooled 20 studies with 19,961 people on work attitudes. Differences between generations were small and near zero in many cases. The authors conclude that meaningful differences probably do not exist on those variables.
- Rudolph et al. (2021) state that evidence for generations is scant. Costanza, Rudolph, and Zacher (2023) state that research has not found convincing evidence that distinct generations exist. They attribute observed differences to age or period effects. These studies are about work, not romantic relationships. No study of generations and partner behaviour was found.

*Astrology.*

- Carlson (1985) made two double-blind tests of the claim that natal charts describe personality. Only the one-sentence description was opened. The result was not read (section 8).
- Angst and Scheidegger (1976) tested 3,074 young men in Zurich. They found no correlation between zodiac sign and personality inventory scores.

*Gender.*

- Hyde (2005) reviewed 46 meta-analyses. Males and females are similar on most psychological variables. Hyde states that inflated claims of gender differences have costs in relationships.
- Carothers and Reis (2013) used taxometric methods. Psychological variables such as empathy, intimacy, and Big Five traits were dimensional. The authors conclude that average differences are not appropriate to diagnose an individual's psychological characteristics from sex.
- Kenny and Acitelli (2001) found little or no gender difference in accuracy or bias of partner perception. Hawkins et al. (2008) found no gender difference in the effect of relationship education.

**Quality and limitations of evidence.** The Big Five and gender evidence come from large meta-analyses and national samples. The generation evidence is from work psychology. The astrology evidence verified here is one old study at abstract level.

**Classification.**

- Big Five traits relate to relationship satisfaction: Strong empirical support, but the effects are small. A partner's traits explain 1 to 3% of variance.
- Generational labels predict individual behaviour: Popular advice without sufficient scientific validation.
- Zodiac sign predicts personality or compatibility: Popular advice without sufficient scientific validation.
- Gender predicts an individual's needs or personality: Popular advice without sufficient scientific validation. The gender similarities hypothesis has strong support.

**Relevance to the application.** No recommendation rule may use gender, orientation, generation, or zodiac sign as an input. Trait labels give almost no information for suggestions. Concrete preferences are more useful than trait labels.

**Proposed application feature.**

- Personality items ask about concrete behaviours ("likes large groups", "needs quiet time after work"), not trait types.
- Zodiac output is in a separate area with the notice "For entertainment only. Research does not support zodiac-based personality claims." No rule reads the zodiac field.
- The questionnaire text and suggestions use gender-neutral wording. The partner's pronouns are a display setting only.

**Source references.** Malouff et al. 2010; Dyrenforth et al. 2010; Costanza et al. 2012; Rudolph et al. 2021; Costanza et al. 2023; Carlson 1985; Angst and Scheidegger 1976; Hyde 2005; Carothers and Reis 2013. See section 9.

### 4.14 Gratitude and appreciation

**Research topic.** The function of gratitude between partners.

**Theory or framework.** Gratitude as an emotion that strengthens a bond (Algoe). A process model of appreciation and relationship maintenance (Gordon).

**Author or researcher.** Sara Algoe, Shelly Gable, Natalya Maisel, Amie Gordon, Emily Impett, Aleksandr Kogan, Christopher Oveis, Dacher Keltner.

**Summary of findings.**

- Algoe, Gable, and Maisel (2010) sampled the daily experience of both members of cohabiting couples. Thoughtful benefits predicted gratitude and indebtedness. Gratitude predicted more relationship connection and satisfaction on the next day for the receiver and for the giver. Indebtedness did not have this effect.
- Gordon et al. (2012) ran several studies. People who felt more appreciated by a partner were more appreciative of the partner. More appreciative people were more responsive to the partner's needs, more committed, and more likely to stay in the relationship.
- Joel et al. (2020) list appreciation among the top five relationship-specific predictors of relationship quality.

**Quality and limitations of evidence.** Methods include daily reports, observation, and longitudinal follow-up. Samples are from the United States and are small. The designs are mainly correlational.

**Classification.** Moderate or emerging support.

**Relevance to the application.** Appreciation is a low-risk action. It needs no sensitive data.

**Proposed application feature.**

- A prompt: "Name one thing your partner did this week that you appreciate. Tell your partner."
- A field: "Efforts my partner wants me to notice", with the tag.

**Source references.** Algoe et al. 2010; Gordon et al. 2012; Joel et al. 2020. See section 9.

## 5. Personalization factors (ranked)

The rank combines three things: strength of evidence, usefulness for suggestions, and low risk.

"Safe from a guess" means that a rule can act on an assumed answer without likely harm. "Confirm first" means that the first suggestion must be a question to the partner.

| Rank | Factor to capture | Supporting evidence | Classification | Safe from a guess, or confirm first |
|---|---|---|---|---|
| 1 | Source of each answer: observed, assumed, or confirmed, with date | Kenny and Acitelli 2001; Swann and Gill 1997; Eyal et al. 2018; Lerouge and Warlop 2006 | Strong empirical support | This is the control for all other factors. |
| 2 | Explicit requests and wishes of the partner (gifts, plans, changes) | Gino and Flynn 2011; Galak et al. 2016 | Moderate or emerging support | Confirmed by definition. Act on it. |
| 3 | Support that the partner wants under stress: listening, practical help, advice, or time alone | Cutrona et al. 2007; Maisel and Gable 2009 | Moderate or emerging support | Confirm first. Default when unknown: listen, then ask. |
| 4 | Current external stressors and load of the partner | Karney and Bradbury 1995; Neff and Karney 2009; Randall and Bodenmann 2009 | Strong empirical support | Safe from observation for low-risk help. Do not record health details. |
| 5 | What makes the partner feel understood, valued, and cared for | Laurenceau et al. 1998; Canevello and Crocker 2010; Joel et al. 2020 | Strong empirical support | Confirm first. |
| 6 | Efforts and qualities that the partner wants to be appreciated | Algoe et al. 2010; Gordon et al. 2012; Joel et al. 2020 | Moderate or emerging support | Safe from a guess. Sincere thanks has low risk. |
| 7 | Current goals, projects, and recent good news of the partner | Gable et al. 2004; Gable et al. 2006 | Moderate or emerging support | Safe from observation. An enthusiastic response has low risk. |
| 8 | Conflict pattern: who raises issues, who steps back, and when and how the partner prefers a difficult talk | Christensen and Heavey 1990; Schrodt et al. 2014; Carrère and Gottman 1999 | Strong (association); Moderate (start-up) | The pattern is safe from observation, for self-reflection. Preferences for timing: confirm first. |
| 9 | Profile of valued caring behaviours (words, time, help, touch, gifts, encouragement, support in difficult times) | Flicker et al. 2025a, 2025b; Mostova et al. 2022; Impett et al. 2024 | Moderate for a broad profile. Popular advice for one "primary language" | Confirm first. Use a mix, not one category. |
| 10 | Concrete favourites and dislikes (food, places, activities, sizes, allergies) | Lerouge and Warlop 2006; Swann and Gill 1997 | Strong evidence that guesses are often wrong | Observed: safe. Assumed: confirm first. Allergies: always confirm. |
| 11 | Things the partner wants to try; activities new to both | Aron et al. 2000 | Moderate or emerging support | Confirm first, or propose and ask. |
| 12 | Needs for closeness and for space after conflict or stress (no attachment labels) | Fraley et al. 2015; Simpson and Overall 2014 | Strong for dimensions. No evidence for ratings by a partner | Confirm first. |
| 13 | Topics the partner likes to talk about, and comfort with personal questions | Aron et al. 1997; Laurenceau et al. 1998 | Moderate or emerging support | Safe for easy topics. Confirm first for personal topics. |
| 14 | Important dates (birthday, anniversary, events) | No research evidence needed. Factual data | Not applicable | Observed or confirmed. A birthday with year shows age, which is sensitive personal information under RA 10173 (section 7). |

Factors to exclude from rules: gender, sexual orientation, generation, zodiac sign, Big Five type labels, attachment style labels. See sections 4.3 and 4.13.

## 6. What the app must not claim or do

| Restriction | Evidence |
|---|---|
| Must not predict break-up, divorce, or relationship success. Must not show a compatibility or health score. | Heyman and Slep 2001: accuracy decreased from 89.71% to 69.31% in cross-validation, and positive predictive value was 20.99% at a realistic base rate. Kim et al. 2007: failed replication. Joel et al. 2020: change over time was largely unpredictable, and partner-reported data added little. |
| Must not claim to know what the partner thinks or feels. | Kenny and Acitelli 2001: assumed similarity was stronger than accuracy. Swann and Gill 1997: confidence increased without accuracy. Eyal et al. 2018: imagining the other person's view did not increase accuracy; asking did. |
| Must not assign an attachment style, a personality type, or any diagnosis to the partner. | Fraley et al. 2015: attachment is dimensional. Fraley's ECR-R page recommends against classifying people. The measures are self-reports; no evidence was found for ratings by a partner. The app is not a clinical tool. |
| Must not give a "primary love language". | Flicker et al. 2025b: fewer than half of people had an identifiable primary language. Flicker and Sancier-Barbosa 2025; Impett et al. 2024. |
| Must not use gender or orientation in any rule or text. | Hyde 2005; Carothers and Reis 2013; Kenny and Acitelli 2001; Christensen and Heavey 1990 (the demand or withdraw role depends on who wants change). |
| Must not use generation labels in any rule. | Costanza et al. 2012; Rudolph et al. 2021; Costanza et al. 2023. |
| Must not present zodiac content as true. Must not use it in rules. | Angst and Scheidegger 1976; Carlson 1985 (description only). |
| Must not present itself as therapy or as a replacement for therapy. | EFT and behavioural therapy evidence is for therapist-delivered treatment of couples (Rathgeber et al. 2019; Bradbury and Bodenmann 2020). No evidence was found for a one-person app. |
| Must not promise that communication tips will improve the relationship. | Rogge et al. 2013; Lavner et al. 2016; Johnson et al. 2022; Karney and Bradbury 2020. |
| Must not quote the 5:1 ratio, bid percentages, or "over 90% accurate" as facts. | The primary sources for the ratio and the bid figures were not verified (section 8). The accuracy figures were not cross-validated (Heyman and Slep 2001). |
| Must not blame the partner or the user for problems that come from external stress. | Karney and Bradbury 1995; Neff and Karney 2009; Randall and Bodenmann 2009. |
| Must not present findings as proven for Filipino couples. | Joel et al. 2020 (Western datasets only); Henrich et al. 2010; Karney and Bradbury 2020. |
| Must not help the user to monitor, track, or control the partner. | Section 7. |

## 7. Privacy and ethical risks (brief)

A fuller privacy document will follow. This section is not legal advice.

### 7.1 Ethical risks

- **Surveillance and control.** The app holds a record about a person who is not a user. A controlling partner can use such a record to monitor that person. Freed et al. (2017) interviewed 40 professionals and 32 survivors of intimate partner violence in New York City. They describe the use of digital technology for abuse, stalking, and surveillance by partners. The app must not have fields for location, schedule tracking, contacts, passwords, messages, or the partner's social accounts. The app must not have "log your partner's behaviour" functions.
- **Labelling.** A stored label ("avoidant", "moody") can become fixed in the user's mind. Lerouge and Warlop (2006) show that people prefer stored beliefs to new information. Swann and Gill (1997) show that confidence increases without accuracy. The tags and the re-confirmation dates reduce this risk.
- **Secrecy.** The partner does not know about the record. The product can reduce this risk if it tells the user to ask the partner, and if it makes the profile easy to show to the partner.
- **Sensitive categories.** Free-text fields can hold health, religion, sexual life, or family history data. The questionnaire must not ask for these. A notice must tell the user not to enter them.
- **Device access.** Data in browser storage is readable by any person who uses the same browser profile. The partner can find it. Other people can find it. A "delete all data" control is necessary.

### 7.2 Republic Act 10173 (Data Privacy Act of 2012): what the text says

Source: the text of RA 10173 on the NPC website. The Implementing Rules and Regulations were not read.

- **Scope (Section 4).** The Act applies to the processing of all types of personal information and to any natural and juridical person involved in personal information processing. Section 4 then lists information to which the Act does not apply. The list has seven items, (a) to (g). They cover government officers and contractors, discretionary financial benefits from government, journalistic, artistic, literary or research purposes, functions of public authority, banks under certain laws, and personal information collected from residents of foreign jurisdictions under foreign law. The Section 4 list has no item for personal or household use.
- **Personal or household affairs (Section 3(h)).** The definition of "personal information controller" excludes "An individual who collects, holds, processes or uses personal information in connection with the individual's personal, family or household affairs." This is an exclusion from a definition. It is not in the Section 4 list.
- **NPC advisory opinions.** Advisory Opinion 2020-043 (about screenshots of a private conversation) states that a person who processes in connection with personal, family, or household affairs under Section 3(h)(2) is not considered a personal information controller, and that such processing is generally excluded from the scope of the Act "to a certain extent". Advisory Opinion 2025-010 (about private online conversations used in school discipline) states that processing that goes beyond purely personal, family, or household affairs may no longer fall within the exemption and must then be assessed under Sections 12 or 13.
- **Personal information (Section 3).** Information from which the identity of an individual is apparent, or can be reasonably and directly ascertained by the entity that holds it, or that would identify the individual when put together with other information.
- **Processing (Section 3).** Any operation on personal information. The definition includes collection, recording, organization, storage, updating, retrieval, consultation, use, consolidation, blocking, erasure, and destruction.
- **Sensitive personal information (Section 3).** Four groups: (1) race, ethnic origin, marital status, age, color, and religious, philosophical or political affiliations; (2) health, education, genetic or sexual life, and proceedings for an offense; (3) government-issued identifiers such as social security numbers, health records, licenses, and tax returns; (4) information classified by executive order or act of Congress.
- **Criteria for lawful processing of personal information (Section 12).** At least one must exist: (a) consent of the data subject; (b) necessity for a contract with the data subject; (c) a legal obligation of the controller; (d) protection of vitally important interests of the data subject; (e) national emergency, public order and safety, or functions of public authority; (f) legitimate interests of the controller or a third party, except where fundamental rights and freedoms of the data subject override them.
- **Sensitive personal information (Section 13).** Processing is prohibited except in listed cases. The cases include consent of the data subject that is specific to the purpose and given before processing, processing provided for by law, protection of life and health when the data subject cannot consent, certain non-commercial public organizations, medical treatment, and court proceedings or legal claims.
- **Consent (Section 3).** A freely given, specific, informed indication of will. It must be evidenced by written, electronic, or recorded means.
- **Rights of the data subject (Section 16).** To be informed that personal information is processed; to receive specified information before processing or at the next practical opportunity; reasonable access; correction of errors; suspension, withdrawal, blocking, removal, or destruction; indemnity for damages. Section 17 passes the rights to heirs and assigns. Section 18 gives a right to data portability. Section 19 limits the rights for research and for certain investigations.
- **Extraterritorial application (Section 6).** The Act can apply to acts outside the Philippines when the information is about a Philippine citizen or resident and the entity has a link with the Philippines.

### 7.3 Where the law is unclear for this product

- **The user.** A user who keeps notes about a partner for personal purposes appears to be within the Section 3(h)(2) exclusion. The NPC wording "to a certain extent" and "generally" shows that the exclusion has limits. The texts read here do not define those limits. If a user shares or uses the record beyond personal affairs, the 2025 opinion indicates that Sections 12 and 13 can apply.
- **The app provider.** The proof of concept stores data only in the user's browser. The Act does not address software that never sends data to the provider. An NPC advisory (2022-01) defines control as deciding what information is collected, or the purpose or extent of its processing. The app designs the questions. It is unclear whether this makes the provider a personal information controller when the provider never receives the data. This question needs a lawyer or a request to the NPC.
- **Later versions.** If a later version stores data on a server, uses analytics on answers, or adds accounts, the provider will process personal information about non-users. The partner cannot give consent through the app. Sections 12, 13, and 16 will then be directly relevant.
- **Sensitive information.** Age, marital status, religion, health, education, and sexual life are sensitive personal information. A birthday with a year shows age. A relationship status shows marital status. The questionnaire can touch these categories even without intent.
- **Data subject rights.** The partner is a data subject under the definition. The partner has no access to a record in another person's browser. The texts read here do not say how Section 16 rights apply when no controller exists.

## 8. Open questions and unverified items

### 8.1 Not verified in this session

These items come from background knowledge or from citations in other papers. They were not opened. Do not use them in user-facing text before a check.

- **The 5:1 ratio.** Background belief: Gottman reported about five positive interactions for each negative interaction during conflict in stable couples, in the 1994 book *What Predicts Divorce?*. The Gottman and Levenson (1992) and Gottman (1993) abstracts describe a "balance theory" but give no ratio.
- **Bid statistics.** Background belief: Gottman's books report that couples who stayed married "turned toward" bids much more often than couples who divorced (figures of about 86% and 33% are widely repeated). No peer-reviewed primary source was found.
- **The names of the Four Horsemen, Love Maps, and repair attempts.** Background belief: these come from Gottman (1994) and Gottman and Silver (1999). The verified papers name defensiveness, stubbornness, withdrawal, and negative start-up.
- **Accuracy figure in Gottman et al. (1998).** Only the first sentence of the abstract was opened. The figure of 60 couples in the prediction analyses comes from Heyman and Slep (2001).
- **Stanley, Bradbury, and Markman (2000),** a published critique of Gottman et al. (1998). The citation was found. The content was not opened.
- **Carlson (1985) result.** Background belief: astrologers matched natal charts to personality profiles at chance level. Only the one-sentence description was opened.
- **Brennan, Clark, and Shaver (1998).** Book chapter. Described through Fraley, Waller, and Brennan (2000) and Fraley's ECR-R page.
- **Bowlby; Ainsworth; Mikulincer and Shaver.** Books. Described through Hazan and Shaver (1987) and Simpson and Overall (2014).
- **Reis and Shaver (1988); Reis, Clark, and Holmes (2004).** Book chapters. Described through Laurenceau et al. (1998) and Cutrona et al. (2007).
- **Cutrona and Russell (1990).** Book chapter. Described through Cutrona et al. (2007).
- **Ickes et al. (1990).** The citation was found. The abstract was not opened. Described through Sened et al. (2017).
- **Aron, Aron, and Smollan (1992).** The citation was found. The abstract was not opened.
- **Chapman's book and Johnson's books.** Not opened. Described through the papers that test them.
- **Finkel et al. (2012).** Citation only.
- **Malouff et al. (2010) effect sizes.** Only the sample size and the direction of effects were read.
- **Implementing Rules and Regulations of RA 10173.** Not read.

### 8.2 Open questions

1. Does any study test partner-understanding tools or one-person relationship apps? None was found.
2. How accurate is a person's rating of a partner's needs, compared with the partner's self-report, in Filipino couples? No data was found.
3. Do the gift-giving results hold for romantic partners and for Filipino gift customs? Not tested in the sources read.
4. Do novel shared activities have a lasting effect, or only a short-term effect? Not verified.
5. Does the observed / assumed / confirmed tag change user behaviour? This is a product hypothesis. It needs a usability test.
6. Is the app provider a personal information controller under RA 10173 when data stays in the browser? This needs legal advice.
7. What is the current status of Gino and Flynn (2011)? Check for a correction or retraction notice before the PRD cites it.
8. Which validated scales can the app use? Fraley's page states that commercial use of the ECR-R needs permission. Check licences before any scale item goes into the questionnaire.

## 9. Full reference list

Tags: [Full text], [Abstract], [Excerpt], [Not opened]. See section 1.2.

### Research articles

- Algoe, S. B., Gable, S. L., and Maisel, N. C. (2010). It's the little things: Everyday gratitude as a booster shot for romantic relationships. *Personal Relationships, 17*(2), 217-233. https://doi.org/10.1111/j.1475-6811.2010.01273.x [Abstract]
- Angst, J., and Scheidegger, P. (1976). [Signs of the zodiac and personality]. *Sozial- und Präventivmedizin, 21*(1), 39-41. https://doi.org/10.1007/BF01994375 [Abstract; article in German]
- Aron, A., Aron, E. N., and Smollan, D. (1992). Inclusion of Other in the Self Scale and the structure of interpersonal closeness. *Journal of Personality and Social Psychology, 63*(4), 596-612. https://doi.org/10.1037/0022-3514.63.4.596 [Not opened]
- Aron, A., Melinat, E., Aron, E. N., Vallone, R., and Bator, R. (1997). The experimental generation of interpersonal closeness: A procedure and some preliminary findings. *Personality and Social Psychology Bulletin, 23*(4), 363-377. https://doi.org/10.1177/0146167297234003 [Abstract]
- Aron, A., Norman, C. C., Aron, E. N., McKenna, C., and Heyman, R. E. (2000). Couples' shared participation in novel and arousing activities and experienced relationship quality. *Journal of Personality and Social Psychology, 78*(2), 273-284. https://doi.org/10.1037/0022-3514.78.2.273 [Abstract]
- Babcock, J., Gottman, J., Ryan, K., and Gottman, J. (2013). A component analysis of a brief psycho-educational couples' workshop: One-year follow-up results. *Journal of Family Therapy, 35*(3), 252-280. https://doi.org/10.1111/1467-6427.12017 [Abstract]
- Bodenmann, G., Kessler, M., Kuhn, R., Hocker, L., and Randall, A. K. (2020). Cognitive-behavioral and emotion-focused couple therapy: Similarities and differences. *Clinical Psychology in Europe, 2*(3), e2741. https://doi.org/10.32872/cpe.v2i3.2741 [Abstract]
- Bolger, N., and Amarel, D. (2007). Effects of social support visibility on adjustment to stress: Experimental evidence. *Journal of Personality and Social Psychology, 92*(3), 458-475. https://doi.org/10.1037/0022-3514.92.3.458 [Abstract]
- Bolger, N., Zuckerman, A., and Kessler, R. C. (2000). Invisible support and adjustment to stress. *Journal of Personality and Social Psychology, 79*(6), 953-961. https://doi.org/10.1037/0022-3514.79.6.953 [Abstract]
- Bradbury, T. N., and Bodenmann, G. (2020). Interventions for couples. *Annual Review of Clinical Psychology, 16*, 99-123. https://doi.org/10.1146/annurev-clinpsy-071519-020546 [Abstract]
- Bunt, S., and Hazelwood, Z. J. (2017). Walking the walk, talking the talk: Love languages, self-regulation, and relationship satisfaction. *Personal Relationships, 24*(2), 280-290. https://doi.org/10.1111/pere.12182 [Abstract]
- Canevello, A., and Crocker, J. (2010). Creating good relationships: Responsiveness, relationship quality, and interpersonal goals. *Journal of Personality and Social Psychology, 99*(1), 78-106. https://doi.org/10.1037/a0018186 [Abstract]
- Carlson, S. (1985). A double-blind test of astrology. *Nature, 318*, 419-425. https://doi.org/10.1038/318419a0 [Excerpt: one-sentence description only]
- Carothers, B. J., and Reis, H. T. (2013). Men and women are from Earth: Examining the latent structure of gender. *Journal of Personality and Social Psychology, 104*(2), 385-407. https://doi.org/10.1037/a0030437 [Abstract]
- Carrère, S., Buehlman, K. T., Gottman, J. M., Coan, J. A., and Ruckstuhl, L. (2000). Predicting marital stability and divorce in newlywed couples. *Journal of Family Psychology, 14*(1), 42-58. https://doi.org/10.1037/0893-3200.14.1.42 [Abstract]
- Carrère, S., and Gottman, J. M. (1999). Predicting divorce among newlyweds from the first three minutes of a marital conflict discussion. *Family Process, 38*(3), 293-301. https://doi.org/10.1111/j.1545-5300.1999.00293.x [Abstract]
- Chopik, W. J., Edelstein, R. S., and Grimm, K. J. (2019). Longitudinal changes in attachment orientation over a 59-year period. *Journal of Personality and Social Psychology, 116*(4), 598-611. https://doi.org/10.1037/pspp0000167 [Abstract]
- Christensen, A., and Heavey, C. L. (1990). Gender and social structure in the demand/withdraw pattern of marital conflict. *Journal of Personality and Social Psychology, 59*(1), 73-81. https://doi.org/10.1037/0022-3514.59.1.73 [Abstract]
- Costanza, D. P., Badger, J. M., Fraser, R. L., Severt, J. B., and Gade, P. A. (2012). Generational differences in work-related attitudes: A meta-analysis. *Journal of Business and Psychology, 27*(4), 375-394. https://doi.org/10.1007/s10869-012-9259-4 [Abstract]
- Costanza, D. P., Rudolph, C. W., and Zacher, H. (2023). Are generations a useful concept? *Acta Psychologica, 241*, 104059. https://doi.org/10.1016/j.actpsy.2023.104059 [Abstract]
- Cutrona, C. E., Shaffer, P. A., Wesner, K. A., and Gardner, K. A. (2007). Optimally matching support and perceived spousal sensitivity. *Journal of Family Psychology, 21*(4), 754-758. https://doi.org/10.1037/0893-3200.21.4.754 [Abstract]
- Davoodvandi, M., Navabi Nejad, S., and Farzad, V. (2018). Examining the effectiveness of Gottman couple therapy on improving marital adjustment and couples' intimacy. *Iranian Journal of Psychiatry, 13*(2), 135-141. https://pmc.ncbi.nlm.nih.gov/articles/PMC6037577/ [Abstract]
- Driver, J. L., and Gottman, J. M. (2004). Daily marital interactions and positive affect during marital conflict among newlywed couples. *Family Process, 43*(3), 301-314. https://doi.org/10.1111/j.1545-5300.2004.00024.x [Abstract]
- Dyrenforth, P. S., Kashy, D. A., Donnellan, M. B., and Lucas, R. E. (2010). Predicting relationship and life satisfaction from personality in nationally representative samples from three countries: The relative importance of actor, partner, and similarity effects. *Journal of Personality and Social Psychology, 99*(4), 690-702. https://doi.org/10.1037/a0020385 [Abstract]
- Egbert, N., and Polk, D. (2006). Speaking the language of relational maintenance: A validity test of Chapman's (1992) five love languages. *Communication Research Reports, 23*(1), 19-26. https://doi.org/10.1080/17464090500535822 [Excerpt]
- Eyal, T., Steffel, M., and Epley, N. (2018). Perspective mistaking: Accurately understanding the mind of another requires getting perspective, not taking perspective. *Journal of Personality and Social Psychology, 114*(4), 547-571. https://doi.org/10.1037/pspa0000115 [Abstract]
- Finkel, E. J., Eastwick, P. W., Karney, B. R., Reis, H. T., and Sprecher, S. (2012). Online dating: A critical analysis from the perspective of psychological science. *Psychological Science in the Public Interest, 13*(1), 3-66. https://doi.org/10.1177/1529100612436522 [Not opened: citation only]
- Flicker, S. M., and Sancier-Barbosa, F. (2025). Testing the predictions of Chapman's five love languages theory: Does speaking a partner's primary love language predict relationship quality? *Journal of Marital and Family Therapy, 51*(1), e12747. https://doi.org/10.1111/jmft.12747 (online 2024) [Abstract]
- Flicker, S. M., Sancier-Barbosa, F., Clemons-Castanos, C., Field, S., Jackson-Zambon, S., Phelan, M., and Impett, E. A. (2025a). How many love languages are there? Examining Chapman's five love languages using a bottom-up approach. *Journal of Marital and Family Therapy, 51*(4), e70072. https://doi.org/10.1111/jmft.70072 [Abstract]
- Flicker, S. M., Sancier-Barbosa, F., and Impett, E. A. (2025b). Revisiting the five love languages framework: Toward a more flexible model of love expression. *Journal of Marital and Family Therapy, 51*(4), e70078. https://doi.org/10.1111/jmft.70078 [Abstract]
- Fornari, L., Janssen, T. W. P., Davidesco, I., Krabbendam, L., and van Atteveldt, N. M. (2026). Inducing interpersonal closeness: Effects on inter-brain synchrony and collaborative performance. *Psychophysiology, 63*(10), e70421. https://doi.org/10.1111/psyp.70421 [Abstract]
- Fraley, R. C. (2002). Attachment stability from infancy to adulthood: Meta-analysis and dynamic modeling of developmental mechanisms. *Personality and Social Psychology Review, 6*(2), 123-151. https://doi.org/10.1207/s15327957pspr0602_03 [Abstract]
- Fraley, R. C. (no date). Information on the Experiences in Close Relationships-Revised (ECR-R) adult attachment questionnaire. University of Illinois. http://labs.psychology.illinois.edu/~rcfraley/measures/ecrr.htm [Full text; opened 15 November 2026]
- Fraley, R. C., Hudson, N. W., Heffernan, M. E., and Segal, N. (2015). Are adult attachment styles categorical or dimensional? A taxometric analysis of general and relationship-specific attachment orientations. *Journal of Personality and Social Psychology, 109*(2), 354-368. https://doi.org/10.1037/pspp0000027 [Abstract]
- Fraley, R. C., Vicary, A. M., Brumbaugh, C. C., and Roisman, G. I. (2011). Patterns of stability in adult attachment: An empirical test of two models of continuity and change. *Journal of Personality and Social Psychology, 101*(5), 974-992. https://doi.org/10.1037/a0024150 [Abstract]
- Fraley, R. C., Waller, N. G., and Brennan, K. A. (2000). An item response theory analysis of self-report measures of adult attachment. *Journal of Personality and Social Psychology, 78*(2), 350-365. https://doi.org/10.1037/0022-3514.78.2.350 [Abstract]
- Freed, D., Palmer, J., Minchala, D., Levy, K., Ristenpart, T., and Dell, N. (2017). Digital technologies and intimate partner violence. *Proceedings of the ACM on Human-Computer Interaction, 1*(CSCW), 1-22. https://doi.org/10.1145/3134681 [Abstract]
- Gable, S. L., Gonzaga, G. C., and Strachman, A. (2006). Will you be there for me when things go right? Supportive responses to positive event disclosures. *Journal of Personality and Social Psychology, 91*(5), 904-917. https://doi.org/10.1037/0022-3514.91.5.904 [Abstract]
- Gable, S. L., Reis, H. T., Impett, E. A., and Asher, E. R. (2004). What do you do when things go right? The intrapersonal and interpersonal benefits of sharing positive events. *Journal of Personality and Social Psychology, 87*(2), 228-245. https://doi.org/10.1037/0022-3514.87.2.228 [Abstract]
- Galak, J., Givi, J., and Williams, E. F. (2016). Why certain gifts are great to give but not to get. *Current Directions in Psychological Science, 25*(6), 380-385. https://doi.org/10.1177/0963721416656937 [Abstract]
- Garanzini, S., Yee, A., Gottman, J., Gottman, J., Cole, C., Preciado, M., and Jasculca, C. (2017). Results of Gottman Method Couples Therapy with gay and lesbian couples. *Journal of Marital and Family Therapy, 43*(4), 674-684. https://doi.org/10.1111/jmft.12276 [Abstract]
- Gino, F., and Flynn, F. J. (2011). Give them what they want: The benefits of explicitness in gift exchange. *Journal of Experimental Social Psychology, 47*(5), 915-922. https://doi.org/10.1016/j.jesp.2011.03.015 [Abstract]
- Gordon, A. M., Impett, E. A., Kogan, A., Oveis, C., and Keltner, D. (2012). To have and to hold: Gratitude promotes relationship maintenance in intimate bonds. *Journal of Personality and Social Psychology, 103*(2), 257-274. https://doi.org/10.1037/a0028723 [Abstract]
- Gottman, J. M. (1993). The roles of conflict engagement, escalation, and avoidance in marital interaction: A longitudinal view of five types of couples. *Journal of Consulting and Clinical Psychology, 61*(1), 6-15. https://doi.org/10.1037/0022-006X.61.1.6 [Abstract]
- Gottman, J. M., Coan, J., Carrère, S., and Swanson, C. (1998). Predicting marital happiness and stability from newlywed interactions. *Journal of Marriage and the Family, 60*(1), 5-22. https://doi.org/10.2307/353438 [Excerpt: first sentence of abstract]
- Gottman, J. M., and Krokoff, L. J. (1989). Marital interaction and satisfaction: A longitudinal view. *Journal of Consulting and Clinical Psychology, 57*(1), 47-52. https://doi.org/10.1037/0022-006X.57.1.47 [Abstract]
- Gottman, J. M., and Levenson, R. W. (1992). Marital processes predictive of later dissolution: Behavior, physiology, and health. *Journal of Personality and Social Psychology, 63*(2), 221-233. https://doi.org/10.1037/0022-3514.63.2.221 [Abstract]
- Gottman, J. M., and Levenson, R. W. (2000). The timing of divorce: Predicting when a couple will divorce over a 14-year period. *Journal of Marriage and Family, 62*(3), 737-745. https://doi.org/10.1111/j.1741-3737.2000.00737.x [Abstract]
- Gottman, J. M., and Levenson, R. W. (2002). A two-factor model for predicting when a couple will divorce: Exploratory analyses using 14-year longitudinal data. *Family Process, 41*(1), 83-96. https://doi.org/10.1111/j.1545-5300.2002.40102000083.x [Abstract]
- Hawkins, A. J., Blanchard, V. L., Baldwin, S. A., and Fawcett, E. B. (2008). Does marriage and relationship education work? A meta-analytic study. *Journal of Consulting and Clinical Psychology, 76*(5), 723-734. https://doi.org/10.1037/a0012584 [Abstract]
- Hazan, C., and Shaver, P. (1987). Romantic love conceptualized as an attachment process. *Journal of Personality and Social Psychology, 52*(3), 511-524. https://doi.org/10.1037/0022-3514.52.3.511 [Abstract]
- Helgeson, V. S., and Van Vleet, M. (2019). Short report: Inclusion of Other in the Self Scale: An adaptation and exploration in a diverse community sample. *Journal of Social and Personal Relationships, 36*(11-12), 4048-4056. https://doi.org/10.1177/0265407519848491 [Abstract]
- Henrich, J., Heine, S. J., and Norenzayan, A. (2010). The weirdest people in the world? *Behavioral and Brain Sciences, 33*(2-3), 61-83. https://doi.org/10.1017/S0140525X0999152X [Abstract]
- Heyman, R. E., and Slep, A. M. S. (2001). The hazards of predicting divorce without crossvalidation. *Journal of Marriage and Family, 63*(2). https://doi.org/10.1111/j.1741-3737.2001.00473.x Full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC1622921/ [Full text. Volume and issue are from background knowledge]
- Hyde, J. S. (2005). The gender similarities hypothesis. *American Psychologist, 60*(6), 581-592. https://doi.org/10.1037/0003-066X.60.6.581 [Abstract]
- Ickes, W., Stinson, L., Bissonnette, V., and Garcia, S. (1990). Naturalistic social cognition: Empathic accuracy in mixed-sex dyads. *Journal of Personality and Social Psychology, 59*(4), 730-742. https://doi.org/10.1037/0022-3514.59.4.730 [Not opened]
- Impett, E. A., Park, H., and Muise, A. (2024). Popular psychology through a scientific lens: Evaluating love languages from a relationship science perspective. *Current Directions in Psychological Science, 33*(2), 87-92. https://doi.org/10.1177/09637214231217663 Preprint: https://doi.org/10.31234/osf.io/ajcfu [Abstract]
- Joel, S., Eastwick, P. W., Allison, C. J., Arriaga, X. B., Baker, Z. G., Bar-Kalifa, E., and others (2020). Machine learning uncovers the most robust self-report predictors of relationship quality across 43 longitudinal couples studies. *Proceedings of the National Academy of Sciences.* https://doi.org/10.1073/pnas.1917036117 Full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC7431040/ [Full text; the last part of the page was not read. Volume and pages were not checked]
- Johnson, M. D., Lavner, J. A., Mund, M., Zemp, M., Stanley, S. M., Neyer, F. J., and others (2022). Within-couple associations between communication and relationship satisfaction over time. *Personality and Social Psychology Bulletin.* https://doi.org/10.1177/01461672211016920 [Abstract]
- Karney, B. R., and Bradbury, T. N. (1995). The longitudinal course of marital quality and stability: A review of theory, method, and research. *Psychological Bulletin, 118*(1), 3-34. https://doi.org/10.1037/0033-2909.118.1.3 [Abstract]
- Karney, B. R., and Bradbury, T. N. (2020). Research on marital satisfaction and stability in the 2010s: Challenging conventional wisdom. *Journal of Marriage and Family, 82*(1), 100-116. https://doi.org/10.1111/jomf.12635 [Abstract]
- Kenny, D. A., and Acitelli, L. K. (2001). Accuracy and bias in the perception of the partner in a close relationship. *Journal of Personality and Social Psychology, 80*(3), 439-448. https://doi.org/10.1037/0022-3514.80.3.439 [Abstract]
- Kim, H., Capaldi, D., and Crosby, L. (2007). Generalizability of Gottman and colleagues' affective process models of couples' relationship outcomes. *Journal of Marriage and Family, 69*(1), 55-72. https://doi.org/10.1111/j.1741-3737.2006.00343.x [Abstract]
- Laurenceau, J.-P., Barrett, L. F., and Pietromonaco, P. R. (1998). Intimacy as an interpersonal process: The importance of self-disclosure, partner disclosure, and perceived partner responsiveness in interpersonal exchanges. *Journal of Personality and Social Psychology, 74*(5), 1238-1251. https://doi.org/10.1037/0022-3514.74.5.1238 [Abstract]
- Lavner, J. A., Karney, B. R., and Bradbury, T. N. (2016). Does couples' communication predict marital satisfaction, or does marital satisfaction predict communication? *Journal of Marriage and Family, 78*(3), 680-694. https://doi.org/10.1111/jomf.12301 [Abstract]
- Lerouge, D., and Warlop, L. (2006). Why it is so hard to predict our partner's product preferences: The effect of target familiarity on prediction accuracy. *Journal of Consumer Research, 33*(3), 393-402. https://doi.org/10.1086/508523 [Abstract, read from the SSRN version: https://doi.org/10.2139/ssrn.1099279]
- Maisel, N. C., and Gable, S. L. (2009). The paradox of received social support: The importance of responsiveness. *Psychological Science, 20*(8), 928-932. https://doi.org/10.1111/j.1467-9280.2009.02388.x [Abstract]
- Malouff, J. M., Thorsteinsson, E. B., Schutte, N. S., Bhullar, N., and Rooke, S. E. (2010). The Five-Factor Model of personality and relationship satisfaction of intimate partners: A meta-analysis. *Journal of Research in Personality, 44*(1), 124-127. https://doi.org/10.1016/j.jrp.2009.09.004 [Excerpt]
- Mostova, O., Stolarski, M., and Matthews, G. (2022). I love the way you love me: Responding to partner's love language preferences boosts satisfaction in romantic heterosexual couples. *PLoS ONE, 17*(6), e0269429. https://doi.org/10.1371/journal.pone.0269429 [Abstract]
- Neff, L. A., and Karney, B. R. (2009). Stress and reactivity to daily relationship experiences: How stress hinders adaptive processes in marriage. *Journal of Personality and Social Psychology, 97*(3), 435-450. https://doi.org/10.1037/a0015663 [Abstract]
- Raby, K. L., Verhage, M. L., Fearon, R. M. P., Fraley, R. C., Roisman, G. I., van IJzendoorn, M. H., and others (2022). The latent structure of the adult attachment interview: Large sample evidence from the collaboration on attachment transmission synthesis. *Development and Psychopathology, 34*(1), 307-319. https://doi.org/10.1017/S0954579420000978 [Abstract]
- Randall, A. K., and Bodenmann, G. (2009). The role of stress on close relationships and marital satisfaction. *Clinical Psychology Review, 29*(2), 105-115. https://doi.org/10.1016/j.cpr.2008.10.004 [Abstract]
- Rathgeber, M., Bürkner, P.-C., Schiller, E.-M., and Holling, H. (2019). The efficacy of emotionally focused couples therapy and behavioral couples therapy: A meta-analysis. *Journal of Marital and Family Therapy, 45*(3), 447-463. https://doi.org/10.1111/jmft.12336 [Abstract]
- Rogge, R. D., Cobb, R. J., Lawrence, E., Johnson, M. D., and Bradbury, T. N. (2013). Is skills training necessary for the primary prevention of marital distress and dissolution? A 3-year experimental study of three interventions. *Journal of Consulting and Clinical Psychology, 81*(6), 949-961. https://doi.org/10.1037/a0034209 [Abstract]
- Rudolph, C. W., Rauvola, R. S., Costanza, D. P., and Zacher, H. (2021). Generations and generational differences: Debunking myths in organizational science and practice and paving new paths forward. *Journal of Business and Psychology, 36*(6), 945-967. https://doi.org/10.1007/s10869-020-09715-2 [Abstract]
- Schrodt, P., Witt, P. L., and Shimkowski, J. R. (2014). A meta-analytical review of the demand/withdraw pattern of interaction and its associations with individual, relational, and communicative outcomes. *Communication Monographs, 81*(1), 28-58. https://doi.org/10.1080/03637751.2013.813632 [Excerpt. Volume and pages are from background knowledge, not from the page]
- Sened, H., Lavidor, M., Lazarus, G., Bar-Kalifa, E., Rafaeli, E., and Ickes, W. (2017). Empathic accuracy and relationship satisfaction: A meta-analytic review. *Journal of Family Psychology, 31*(6), 742-752. https://doi.org/10.1037/fam0000320 [Abstract]
- Shapiro, A. F., Gottman, J. M., and Carrère, S. (2000). The baby and the marriage: Identifying factors that buffer against decline in marital satisfaction after the first baby arrives. *Journal of Family Psychology, 14*(1), 59-70. https://doi.org/10.1037/0893-3200.14.1.59 [Abstract]
- Simpson, J. A., and Overall, N. C. (2014). Partner buffering of attachment insecurity. *Current Directions in Psychological Science, 23*(1), 54-59. https://doi.org/10.1177/0963721413510933 [Abstract]
- Spengler, P. M., Lee, N. A., Wiebe, S. A., and Wittenborn, A. K. (2022). A comprehensive meta-analysis on the efficacy of emotionally focused couple therapy. *Couple and Family Psychology: Research and Practice.* https://doi.org/10.1037/cfp0000233 [Excerpt. Some indexes give the issue year as 2024]
- Stanley, S. M., Bradbury, T. N., and Markman, H. J. (2000). Structural flaws in the bridge from basic research on marriage to interventions for couples. *Journal of Marriage and Family, 62*(1), 256-264. https://doi.org/10.1111/j.1741-3737.2000.00256.x [Not opened. Volume and pages are from background knowledge]
- Swann, W. B., Jr., and Gill, M. J. (1997). Confidence and accuracy in person perception: Do we know what we think we know about our relationship partners? *Journal of Personality and Social Psychology, 73*(4), 747-757. https://doi.org/10.1037/0022-3514.73.4.747 [Abstract]
- Waters, E., Merrick, S., Treboux, D., Crowell, J., and Albersheim, L. (2000). Attachment security in infancy and early adulthood: A twenty-year longitudinal study. *Child Development, 71*(3), 684-689. https://doi.org/10.1111/1467-8624.00176 [Abstract]
- Zhang, Y., and Epley, N. (2012). Exaggerated, mispredicted, and misplaced: When "it's the thought that counts" in gift exchanges. *Journal of Experimental Psychology: General, 141*(4), 667-681. https://doi.org/10.1037/a0029223 [Abstract]

### Books and chapters (not opened; details from background knowledge and from citing papers)

- Ainsworth, M. D. S., Blehar, M. C., Waters, E., and Wall, S. (1978). *Patterns of attachment.* Erlbaum.
- Bowlby, J. (1969). *Attachment and loss: Vol. 1. Attachment.* Basic Books.
- Brennan, K. A., Clark, C. L., and Shaver, P. R. (1998). Self-report measurement of adult attachment: An integrative overview. In J. A. Simpson and W. S. Rholes (Eds.), *Attachment theory and close relationships.* Guilford Press.
- Chapman, G. (1992). *The five love languages.* Northfield Publishing.
- Cutrona, C. E., and Russell, D. W. (1990). Type of social support and specific stress: Toward a theory of optimal matching. In B. R. Sarason, I. G. Sarason, and G. R. Pierce (Eds.), *Social support: An interactional view.* Wiley.
- Gottman, J. M. (1994). *What predicts divorce?* Erlbaum.
- Gottman, J. M., and Silver, N. (1999). *The seven principles for making marriage work.* Crown.
- Johnson, S. M. (2008). *Hold me tight.* Little, Brown.
- Mikulincer, M., and Shaver, P. R. (2016). *Attachment in adulthood: Structure, dynamics, and change* (2nd ed.). Guilford Press.
- Reis, H. T., Clark, M. S., and Holmes, J. G. (2004). Perceived partner responsiveness as an organizing construct in the study of intimacy and closeness. In D. J. Mashek and A. Aron (Eds.), *Handbook of closeness and intimacy.* Erlbaum.
- Reis, H. T., and Shaver, P. (1988). Intimacy as an interpersonal process. In S. Duck (Ed.), *Handbook of personal relationships.* Wiley.

### Legal sources

- Republic of the Philippines. Republic Act No. 10173, Data Privacy Act of 2012. National Privacy Commission copy: https://privacy.gov.ph/wp-content/uploads/2017/03/DPA-of-2012.pdf [Full text; sections 3, 4, 6, 11, 12, 13, 16 to 19 read]
- National Privacy Commission. Advisory Opinion No. 2020-043 (4 November 2020), on disclosure of screenshots of a private conversation. https://www.privacy.gov.ph/wp-content/uploads/2020/12/Redacted-Advisory-Opinion-No.-2020-043.pdf [Excerpt]
- National Privacy Commission. Advisory Opinion No. 2025-010 (23 September 2025), on private online conversations and photographs in school disciplinary proceedings. https://privacy.gov.ph/wp-content/uploads/2025/09/NPC-Advisory-Opinion-No.-2025-010_Redacted.pdf [Excerpt]
- National Privacy Commission. Advisory No. 2022-01, Guidelines on requests for personal data of public officers. https://privacy.gov.ph/wp-content/uploads/2022/08/NPC-Advisory-No.-2022-01-Request-for-Personal-Data-of-Public-Officers.pdf [Excerpt: definitions only]
