# Piece coach review


## Verdict

The pause principle is right and the free-tempo choice is the best idea in the design. The tempo ladder and the definition of “learned” are its weakest parts.

- **Keep** the principle: the coach leads, and a pause hands the run to the player. Its value is that practice stays inside the app, not that choice speeds learning.
- **Keep** “in my own time”, saving every stopped attempt, and never passing on a pause.
- **Keep** weakest place first with the way into it, and the cold start.
- **Change** “learned”. One clean take shows performance today. Test it cold on a later day.
- **Change** the ladder’s steps. Raising after one clean take and lowering “slightly” after a miss holds players where most takes fail.
- **Change** “Again, my run” so that it restarts near the break, not at bar 1.
- **Change** the microphone path. Its hearing errors are as large as the 5 % error budget.
- **Add** hands apart, a fingering prompt and a play-through mode. Little else.
- **Drop** the pause counter (“Pause 8”). Keep “furthest: bar 14”.

Each claim below is marked **Study**, **Tradition** or **Judgement**. Sources, sizes and limits are in the last section, with a note on what could not be checked.

## Changes, ranked by value to most players

The first three changes matter for every player. One test design fits nearly all of them: randomise the treatment by part within one player’s piece, and compare each bar’s tempo on the first cold take of the next day.

### 1. Judge learning on a later day

- **What.** “Learned” means the whole piece clean at the target as the first take of a later day. For each bar keep two tempos: reached today, and kept on the next cold take. Schedule by the kept tempo. End a visit after two clean takes, return later in the session, and count the clean take on return.
- **For whom.** Everyone. Most for the 10-minute player and the exam player.
- **Why.** **Study:** gains inside a session often do not last ([Soderstrom & Bjork 2015](https://pubmed.ncbi.nlm.nih.gov/25910388/), a review). [Duke, Simmons & Cash 2009](https://doi.org/10.1177/0022429408328851) tested their pianists the next day. In [Simmons 2012](https://doi.org/10.1177/0022429411424798), 24-hour gaps between sessions gave fewer errors than 5-minute or 6-hour gaps. **Judgement:** three clean takes in a row is the surest way to inflate today’s result. With enough attempts, one clean whole-piece take also arrives by luck.
- **Cost.** Low. The scheduler reads a different number. “Learned” arrives a day later, which some players will dislike.
- **Test.** For every bar, compare the tempo reached with the tempo on the next cold take. If the gap is small, skip this change.

### 2. Choose the ladder’s success rate on purpose

- **What.** If a clean take raises the tempo by *u* and a miss lowers it by *d*, the ladder settles where the chance of a clean take is *d / (u + d)*. With +4 % and −2 % that is one clean take in three. Three in a row is then rare, so visits run long and end on a miss. Make the ratio a parameter. A miss that lowers by three times the raise gives about 75 % clean takes. So does “two clean to go up, one miss to go down”, at about 70 %.
- **For whom.** The discouraged beginner, the child and the anxious player gain most. Advanced players can keep a harder setting.
- **Why.** **Judgement** plus arithmetic. The rule is the standard staircase method of psychophysics (Levitt 1971, from memory, not re-checked). I infer your step sizes from the wording, so check the logs. **Study, weak:** a best difficulty exists but depends on the player and the task ([Guadagnoli & Lee 2004](https://experts.mcmaster.ca/scholarly-works/1313883), a framework, not an experiment). The “85 % rule” ([Wilson et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579)) was derived for two-choice classification, so 85 is not a number for piano.
- **Cost.** None on screen. One parameter in the engine.
- **Test.** Log the real share of clean takes at the working tempo. I expect under 50 %. Then randomise targets of 50, 70 and 85 % and compare kept tempo, session length and return the next day.

### 3. Let “Again” restart near the break

- **What.** The harm in stop-and-restart is the return to bar 1, not the stop. The first bars get ten plays, the last bars one, and the break is rehearsed each time. On a pause, the player’s own button becomes “Again from bar 12”: the phrase start one or two bars before the furthest point. “From the top” stays one step away. When one bar has stopped three runs, the coach’s offer and the player’s restart point are the same place, and only the size of the unit differs.
- **For whom.** Everyone. Most for the perfectionist and the returning player.
- **Why.** **Study, small:** in Duke, Simmons & Cash 2009 the share of correct attempts predicted the next-day result; practice time and number of repetitions did not. As I recall the paper, the best players stopped at an error, located it, slowed down and repeated until it held. I could confirm that detail only through summaries. **Tradition:** starting from later points is common studio advice; I checked no named source. The rest is **Judgement**.
- **Cost.** Low. It needs phrase starts, which the parts already give.
- **Test.** A/B the button. Measure plays per bar across the piece, and stops at the same bar on the following run.

### 4. Hands apart, and a fingering prompt

- **What.** A second kind of “smaller unit”: one hand is judged, the other is silent or played by the app. Offer it when errors sit in one hand, or when hands together fails twice at the smallest unit. When a bar’s tempo has not risen for two sessions, show a fingering and ask the player to check his own. The app cannot see fingers; a ceiling that does not move is its best signal.
- **For whom.** Beginners, children, returning players, older hands.
- **Why.** **Tradition:** near-universal in beginner teaching; [Chang](https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.7.html) makes it the main tool for hard passages. **Study:** thin and old (Brown 1928 and 1933, not opened). As I recall, Duke’s best players put hands together early. So offer it, and never make it a required stage.
- **Cost.** Medium. A new judging mask. On screen it is a form of the coach’s one recommendation, not a fourth button.
- **Test.** Randomise the offer on stuck bars. Compare sessions until the bar reaches the part’s tempo hands together.

### 5. A play-through mode for the late stage

- **What.** Once all parts are open, add takes where stopping is the only failure. Note errors are shown afterwards, not during. The early stage keeps stop-and-fix.
- **For whom.** Exam and performance players, the perfectionist, the anxious player, the jazz player.
- **Why.** **Tradition and review:** musicians need to practise recovery, not only prevention ([Kruse-Weber & Parncutt 2014](https://www.frontiersin.org/articles/10.3389/fpsyg.2014.00777/full), a conceptual review without an experiment). **Judgement:** your offer “play to the end, through the mistake” is this mode in embryo. Make it a stage.
- **Cost.** Low. It reuses the test logic with a different pass rule.
- **Test.** Count stops per whole run in the weeks before “learned”, with and without the mode.

### 6. Facts about the music instead of a pause counter

- **What.** Drop “Pause 8”. Show “Furthest: bar 14. Bar 12 stopped 5 of 8 runs.” Let playing be the choice: starting at the restart point means “Again”, starting at the marked bar accepts the offer. Buttons remain for touch. At 70 cm the label is “Bar 17” with a bracket on the score.
- **For whom.** Everyone. Most for children and anxious players.
- **Why.** **Judgement.** A count of pauses measures the player’s behaviour and reads as blame, whatever the wording. A bar number is about the piece. Hands on the keys are the best input the player has.
- **Cost.** Medium. The app must follow where a take starts. It already hears every note.
- **Test.** Share of pauses followed by leaving the session, before and after.

### 7. A separate rule for microphone players

- **What.** Do not apply 95 % to microphone takes. Judge continuity, timing and the notes the detector is sure of. Mark a wrong note only when confident. Add “I played that right”.
- **For whom.** Microphone players only, but for them it decides whether the coach is usable.
- **Why.** **Study:** the best piano transcription models reach about 97 % note-onset accuracy on clean benchmark recordings ([Kong et al.](https://arxiv.org/pdf/2010.01815)), about 88 % on recordings unlike their training data ([Edwards et al. 2024](https://arxiv.org/html/2402.01424v1)), and less with noise ([Kim & Lerch 2024](https://arxiv.org/html/2410.14122v1)). **Judgement:** the detector’s error is as large as the 5 % budget, so correct takes will be marked wrong. False blame loses a player faster than anything else here.
- **Cost.** Medium.
- **Test.** Record players on MIDI and microphone at once. Count takes that the two judge differently.

## The players, one by one

The design serves the experienced adult who practises alone best, and fails the child alone, the rusher and the microphone player. Each row assumes a real session of 20 to 30 minutes. All of it is **Judgement** unless a source is named.

| Player | Helps | Annoys or fails | Change |
| --- | --- | --- | --- |
| Adult beginner, easily discouraged | The free first pass. “In my own time”. No scolding. | Fails: the ladder keeps him missing most takes. Percentages read as grades. The session opens cold on his worst place. | A 75 % success setting. Show the tempo in beats, not percent. Label the cold take “a check, not counted”. |
| Child of 9 to 12, parent beside | A clear next step that the parent can read aloud. | The strip’s wording is abstract. The parent starts coaching against the coach. | A one-line summary for the parent: the bar, and what to say. |
| Child of 9 to 12, alone | Auto-start keeps him playing. | Fails: he presses “Again” for the whole session. Seven children filmed over three years practised almost only by playing through, and their errors were ignored or patched in passing ([McPherson & Renwick 2001](https://findanexpert.unimelb.edu.au/scholarlywork/1369064-a-longitudinal-study-of-self-regulation-in-children%27s-musical-practice)). | The coach leads longer. After three stops in one bar the offer is the only filled button. Short visits. |
| Returning player, reads well, weak technique | Parts open fast. “In my own time”. | Fails: every bar opens at 60 % and then hits the same ceiling. The cause sits in the fingers, which the app cannot see. | Hands apart. The fingering prompt. One-bar units at the target tempo. |
| Perfectionist | A pause costs nothing. | Fails: the design now blesses a stop at every slip. Runs never finish, so the last bars starve. | Restart near the break. After two early stops with few errors, “play to the end” becomes the filled offer. Play-through mode. |
| Rusher who never goes back | The 80 % cap. Being sent to the broken bars. | Fails: he does not pause, so the pause design never meets him. He raises the tempo by hand. | The coach still leads after finished takes. Bar estimates come from clean takes only. Show the kept tempo, the one number he cannot rush. |
| Advanced classical, performance or exam | Weakest bar first. The challenge take. | Annoyed by four-bar parts, auto-start and the 55 % start. Fails: nothing follows “learned”: no voicing, pedal, memory or pressure. | His own parts and tempos. Play-through mode. Hearing his own take back. Dynamics shown, not graded. |
| Jazz player, written arrangement | Click practice on hard figures. | Fails if swing is judged on a straight grid, and if a changed voicing or fill counts as wrong notes. | Timing limits set by style. An option that added notes are not errors. Click on beats 2 and 4. |
| 10 minutes a day | The session opens on the weakest place. Auto-start. | Fails: free pass, ladder and three in a row can spend all ten minutes on one part. “Learned” in one sitting is out of reach. | Two or three short visits per session. Progress shown as kept tempo from day to day. Daily spacing suits him (Simmons 2012). |
| ADHD or performance anxiety | Momentum from auto-start. Free pauses. A challenge take that costs nothing. | Counters, the waiting screen, being judged on every take. For the anxious player every take is a test. | Takes plainly marked “not counted”. Shorter visits with more change. Play-through as rehearsal for pressure. |
| Older player, slower or painful hands | “In my own time”. No forced tempo. | Fails: the target tempo itself may be wrong for him. Auto-start is too quick. Repetition blocks are long. | His own target tempo, and “learned” at that target. Longer gaps. The app never asks for more repetitions. |
| Microphone | Rhythm and continuity are still heard well. | Fails: false errors. Bar estimates are noisy. | Change 7. |

## What is missing, and what to leave out

Nine practices belong in the coach, and most of them need no new screen. They are ranked by value.

| Practice | Stage | How | Kind of evidence |
| --- | --- | --- | --- |
| Next-day check | Every stage | Change 1 | Study |
| Hands apart | First reading, and stuck bars | An offer, as a smaller unit | Tradition; studies thin |
| Fingering prompt | When a bar’s ceiling stops moving | A line of text and a fingering on the score | Judgement |
| Play-through | After all parts are open | Change 5 | Tradition and review |
| Listening to a model | Before the first reading | Already there; make it the default first step | Study: hearing a model improved rhythm and tempo gains in 60 school wind players ([Henley 2001](https://bearworks.missouristate.edu/articles-coal/277)) |
| Hearing his own take back | Late stage, after a finished run | Replay the notes you already hold | Tradition |
| Starting from the end | While parts are opening | A scheduler bias toward later parts; no screen | Tradition |
| One-bar units at the target tempo | Once a bar holds at 70 to 80 % | The form the challenge take should have | Tradition (Chang); one unchecked study |
| Dynamics, phrasing, pedal | After “learned” | Show the loudness curve; do not grade it | Judgement |

Leave these out:

- **Rhythmic variants and blocked chords.** Both are useful, and each needs its own mode and judging rule. Give them as a text hint on a stuck fast bar, for advanced players only. I found no controlled study of either, without an exhaustive search.
- **Mental and silent practice.** It works best mixed with playing and is weaker alone (**Study:** [Bernardi et al. 2013](https://publicatt.unicatt.it/handle/10807/42500), 16 pianists). The app cannot hear it. A tip at most.
- **Singing a voice, tracking memorisation, playing for someone.** Good teaching, wrong tool. Each adds a feature most players never open.
- **More counters, streaks or percentages.** The design’s pressure risk is already here.

## The remaining questions

### The principle, and where the coach insists

The principle is right, but its defence is adherence, not faster learning. **Study:** across 52 experiments with 2,061 participants, giving learners a choice looked moderately helpful (g = 0.44) and shrank to g = 0.11 after correction for publication bias ([McKay et al. 2022](https://doi.org/10.15626/MP.2021.2803)). **Study:** players misjudge what works. Twenty-five trained pianists played faster two days later after random-order practice, yet believed fixed order had served them better ([Abushanab & Bishara 2013](https://pubmed.ncbi.nlm.nih.gov/23508339/)). So the player decides, and the coach keeps offering with the player’s own data.

**Judgement:** the coach insists only on the record: a test is a test, and a stopped attempt never passes. It leads more for a child alone and in the early stage of a piece. It leads less for advanced players and in the late stage, where it becomes an analyst.

### Repeating a run and stopping at each error

Stopping helps when a local fix at a lower tempo follows it. It trains the mistake when the same bar breaks again at the same tempo after a restart from the top. “Is there progress?” is too coarse. **Judgement:** measure five things.

- The share of stops that fall in one bar.
- The same wrong note repeated, as against scattered errors.
- A wait before the spot, even when the notes are right.
- Plays per bar across the piece today.
- The furthest bar, run by run.

Triggers: three stops in one bar bring the spot offer. Two early stops with almost no errors bring “play to the end”. Scattered errors bring “slower”. Waits without wrong notes bring “in my own time”.

### Free tempo after the ladder has begun

Free tempo is useful when the problem is knowing the notes: waits and the same wrong pitch at any speed. It does not help a bar that is clean when slow and breaks only when fast; that bar needs small units at tempo. **Study, self-report:** slow practice is near-universal among instrumentalists ([Allingham & Wöllner 2022](https://journals.sagepub.com/doi/10.1177/03057356211073481)). In the [companion study](https://doi.org/10.1177/03057356221129650), players themselves said that slow and fast playing can differ in technique.

**Judgement:** too much is two clean free takes in a row, or a free pace that does not rise. The way back is right. Add a middle step: no click, but steady, with evenness judged, because a free take can hide the wait before a hard note. One conflict needs a rule: “a little under his free pace” may be below the ladder’s tempo. Treat that click as a detour tempo and leave the ladder’s number alone.

### Other reasons players leave measured practice

**Judgement** throughout.

| Reason | Bring inside, or leave alone |
| --- | --- |
| Distrust of the judge after a false error | Inside: show what was heard and let him overrule it |
| Thinking before the next take | Not a pause event. Fit the auto-start to his own gaps |
| Hands apart, or working out a fingering | Inside: change 4 |
| Wanting a different passage from the coach’s | Inside: he taps bars on the score, judged as usual |
| Tired of the click | Inside: the steady no-click step |
| Playing for pleasure, exploring sound, first sight-reading, warm-up, tiredness or pain | Leave alone. A free-play state that records time only |

Expressive work should stay mostly unmeasured. Show it; do not grade it.

### The ladder and its numbers

Raising the tempo after clean takes is defensible and unproven. **Study:** 60 school wind players showed no difference between gradual, at-tempo and alternating patterns over six practice trials (Henley 2001). One dissertation reportedly found alternating tempos better for piano scales (Donald 1997, cited by Allingham & Wöllner; not checked). **Study, mixed:** random order has a medium effect in laboratories and a weak, disputed one in applied settings ([Czyż et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11349744), [a 2025 reflection on the debate](https://link.springer.com/article/10.1007/s10648-025-10043-1)). In music, ten clarinettists gained little and unevenly from interleaving ([Carter & Grahn 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027)). Your scheduler already mixes; add no randomness for its own sake.

**Judgement** on the numbers:

- 55 % and 60 % are fine as first guesses, and you already replace them with the player’s free pace.
- Keep the 80 % cap for whole parts, and allow one-bar units at the target inside it.
- A percent of tempo is not equal difficulty across pieces. Steer by the share of clean takes.
- At 95 %, a 16-note part allows no error and a 60-note part allows three. Allow at least one in every part, or count errors per bar.
- Feedback after every take can stay. A pooled analysis found no reliable gain from giving it less often ([McKay et al.](https://www.scapps.org/jems/index.php/1/article/view/2529)).

### Risks

**Judgement.**

- **Gaming.** Pausing before the end of a bad take is now legal, and harmless only if stopped attempts feed the bar estimates. A single lucky pass can mark a piece “learned”. A free take can be made clean by crawling.
- **Hidden lack of progress.** A climb inside each session that resets overnight looks like progress every day. The kept tempo exposes it.
- **Pressure.** The pause counter, percent of target shown as a grade, and three in a row.

### The screen at 70 cm

Two buttons and a quiet third is the right number, with the wrong default. **Judgement:** after a pause the run belongs to the player, so his action needs no button: playing is “Again”. The strip then carries one visible offer and the quiet “in my own time”. Labels need two words at most, with the place marked on the score. After a finished run that was not clean, waiting for a choice is right.

## Three things I am least sure about

1. **Whether honouring “Again” costs learning compared with a forced detour.** The evidence for stop-and-fix is one correlational study of 17 experts. Data: randomise by part between “offer” and “detour first”. Compare kept tempo the next day, and whether the player is still using the app after 30 days.
2. **The right success rate for the ladder.** 75 % is my guess for discouraged players, and nothing I read fixes a number for piano. Data: the randomised targets of change 2, split by player type.
3. **Whether a gradual ladder beats alternating slow work with one-bar units at tempo.** The two studies point different ways and neither used real pieces over days. Data: randomise parts within one piece. Compare days to target and kept tempo.

## Evidence checked

The evidence on piano practice is small: most music studies here have 10 to 30 participants, one session and a next-day test. I read abstracts or summaries unless a row says “full text”.

| Source | Size and design | Used here for | Limits |
| --- | --- | --- | --- |
| [Duke, Simmons & Cash 2009](https://doi.org/10.1177/0022429408328851) | 17 advanced pianists, a three-bar passage, one session, next-day test | Accuracy of attempts predicted the result; time and repetitions did not | Correlational. One passage. Read through a [research summary](https://www.structural-learning.com/research-briefings/practise-the-hard-bit), not the full paper |
| [Soderstrom & Bjork 2015](https://pubmed.ncbi.nlm.nih.gov/25910388/) | Narrative review of motor and verbal learning | Same-session performance is a poor guide to learning | A review; little of it is music |
| [Simmons 2012](https://doi.org/10.1177/0022429411424798) | 29 music majors, a keyboard sequence, gaps of 5 minutes, 6 hours or 24 hours | 24-hour gaps gave fewer errors | A short sequence. Read through other papers’ accounts |
| [McKay et al. 2022](https://doi.org/10.15626/MP.2021.2803) | Meta-analysis, 52 experiments, 2,061 participants | Learner choice: g = 0.44 uncorrected, 0.11 corrected | Laboratory tasks. Silent on motivation to return |
| [Abushanab & Bishara 2013](https://pubmed.ncbi.nlm.nih.gov/23508339/) | 25 trained pianists, within-subject, two-day retention | Random order won at retention; players believed the opposite | Short melodies, speed as the measure |
| [Carter & Grahn 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027) | 10 clarinettists, within-subject, next-day test; full text | Interleaving gave a small, uneven advantage | Tiny sample; raters disagreed |
| [Czyż et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11349744) | Meta-analysis, 34 studies | Random practice: medium effect on transfer | Applied results weaker; the reading is [disputed](https://link.springer.com/article/10.1007/s10648-025-10043-1) |
| [Henley 2001](https://bearworks.missouristate.edu/articles-coal/277) | 60 school wind players, six practice trials | A model helped; tempo pattern made no difference | Very short practice; not piano |
| [Allingham & Wöllner 2022](https://journals.sagepub.com/doi/10.1177/03057356211073481) | Online questionnaire of instrumentalists | Slow practice is near-universal; source for Donald 1997 | Self-report. The page would not open; read through search excerpts |
| [McPherson & Renwick 2001](https://findanexpert.unimelb.edu.au/scholarlywork/1369064-a-longitudinal-study-of-self-regulation-in-children%27s-musical-practice) | 7 children aged 7 to 9 at the start, filmed over three years | Children’s practice was almost all play-through | Seven children |
| [Bernardi et al. 2013](https://publicatt.unicatt.it/handle/10807/42500) | 16 pianists, within-subject | Mental practice is weaker alone and useful when mixed | A memorising task |
| [Guadagnoli & Lee 2004](https://experts.mcmaster.ca/scholarly-works/1313883) | Theoretical framework | Best difficulty depends on player and task | Not an experiment |
| [Wilson et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579) | Theory and simulations | About 85 % accuracy is best for two-choice classification | Not a motor skill |
| [McKay et al., feedback frequency](https://www.scapps.org/jems/index.php/1/article/view/2529) | Pre-registered meta-analysis | No reliable gain from less frequent feedback | Mixed tasks, wide uncertainty |
| [Kruse-Weber & Parncutt 2014](https://www.frontiersin.org/articles/10.3389/fpsyg.2014.00777/full) | Conceptual review | Practising recovery from errors | No experiment |
| [Kong et al.](https://arxiv.org/pdf/2010.01815), [Edwards et al. 2024](https://arxiv.org/html/2402.01424v1), [Kim & Lerch 2024](https://arxiv.org/html/2410.14122v1) | Benchmarks of piano transcription | Note-onset F1 of 96.7 % on clean data, 88.4 % on unfamiliar recordings, lower with noise | Benchmarks, not a phone in a living room; your detector may differ |
| [Chang, Fundamentals of Piano Practice](https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.7.html) | Teaching text | Hands apart; small units above tempo | Tradition, not a study |

Not checked, and marked so where used: Levitt 1971 on staircase methods; Brown 1928 and 1933 on hands apart; Donald 1997 on alternating tempos; and the detailed list of strategies in the full text of Duke, Simmons & Cash 2009.
