# Piano product audit 2026-12-22: merged findings and status

Reports: beginner-he.md, intermediate-he.md, advanced-he.md (18 personas).

| # | Finding | Fix (shared path) | Status |
|---|---|---|---|
| 1 | Placed level ignored in what is offered; no level shown after the test | one working level, floor = placed - 2, shown as placed | building |
| 2 | Minor reading passages carried the major signature | ladder key = relative major, mode filter | live 0.260.1 (done) |
| 3 | Score too small on wide screens | one size rule from 1024 px | building |
| 4 | By key slow load, page hangs, voice popup on the first workout | measure in production, then fix | building |
| 5 | Beginner: 0 of 98 items passed in 25 sessions (each returns only every 7-8 sessions, below target) | spiral: an item at target with checks owed returns every 2-3 sessions, first take cold at target; pass rules untouched | done, not released |
| 6 | Daily workout serves the other track's drills | stepInTracks inside keyMatrix | done, not released |
| 7 | Up to five different "what next" pointers | one next-step source (engine/nextStep.ts) | done, not released |
| 8 | Return after 14 and 90 days identical | long-gap step: cold checks, step-down by gap, re-test offered | done, not released |
| 9 | Level 4 to 5 takes about 3 months; level invisible meanwhile | progress inside the level | APPROVED (keep the requirement, show progress inside the level) |
| 10 | Fading marks fill the bar at the moment of success | light review mark | with #9 |
| 11 | Level test starts at the bottom for strong players, about 46 min | an "advanced" self-report option | APPROVED ("advanced" option starts at level 5) |
| 12 | Touch capped at 4 (balance has content L1-4 only); nothing beyond L8 | skip a sub-area whose content ends; content later | owner asked to check content: ladder L5-8 exists in SPEC-LEVELS-BY-COMBINATION 4.1/4.3 but steps never built (balance@5-8, dynamics@8 = GAP); APPROVED: 5 levels being built (skip rule only until then) |
| 13 | Key session flat at T6-T8 from day 3 | challenge policy: rotating rungs were shut out; a new item opens at the learner's level | done, not released |
| 14 | Improvisation and repertoire: two level sources | working level (#1) | with #1, verify |
| 15 | Promotion round may never compose in Reading L4-5 | extend roundComposable.sim | next |
| 16 | English / raw sub-area names in Hebrew, bidi | one label function | next |
| 17 | Barry Harris, blues, altered scales tagged shared for classical-only | tag jazz | done, not released |
| 18 | Minor texts and content holes (see reports) | - | later |

## Status 2026-12-22 evening

- #1, #3, #4: in 0.261.0. #6, #17 and the level part of #7: building. #12 (Touch L5-8): building. Exercise glyphs + side menu hidden during a take + "Too hard" on the look page: building.
- Next after them: #5 (return spacing), #8 (return after a break), #9 + #10 (progress inside the level), #11 ("advanced"), #13, #15, #16.

## Hostile review (owner-approved 2026-12-22; run AFTER all of the above is live)

1. Reviewers get the live app only: no specs, no CLAUDE.md, no earlier findings, none of our opinions. Role: a pianist looking for a reason to cancel. One each: beginner, intermediate, advanced; jazz and classical; and one sceptical piano teacher.
2. One task: prove it does not work. Compare with competitors and official syllabi, not with our rules.
3. A separate agent tries to refute every finding; only survivors reach the owner.
4. An outside eye: a screenshot pack + neutral prompt the owner gives to ChatGPT.
5. Must cover what the first round missed: piece coach mid-take, licks, games, promotion round at 6-8, pieces / reading / by ear over time, and whether a newcomer understands the exercise glyphs without the legend.

## Owner finds the audit missed

- 2026-12-22: By key shows a required key as an EMPTY ring until it is fully passed (SPEC-PRACTICE-BY-SUBAREA 4.5, five all-or-nothing marks): no progress per key. The first audit could not see the screen (slow load) and the intermediate one praised it. Proposal sent as an image (ring that fills, "N clean takes left", one bar for the level, no marks on keys not needed). APPROVED by the owner 2026-12-22 (docs/mockups/key-progress-rings.html). Build with #9 / #10, next free slot, from the one progress source. The hostile review checks every state mark in the app for "how far am I".

## Owner practice 2026-12-22 evening (0.261.0)

- **Free take, one hand graded, both staves drawn** (`fingers:five:0:R`, five takes in a row): stored acc 1, wrong 17, n 17, then clean with wrong 0. The 17 extra notes are most likely the shown-only left hand played along (inferred from the count, no trace of those takes). `rubato.ts analyzeFree` counts them as wrong. Fix: notes that match the shown-only hand are never wrong, timed or free; one line says which hand is graded now.
- **Contradictory line** "17 of 17 notes right; aim all 17": `missWhy.ts` (`counted`, right = n, bad = extra notes). With every written note right it must name the extra notes. Sweep: never `n of n` with a not-clean reason.
- **Repertoire card unclear**: the owner asked again whether the Clementi counts for Level 2. It does (stored record at 2, with the Minuet in G). The card must say it by name on the piece itself: counts for Level 2, how many of how many, what is missing.
- **Finger drills held at 63-65** (target 54, all clean, 13 minutes, two keys): the return notch and small climb cancel out; related evidence (Hanon No. 6 at 69 in sixteenths, scales) did not raise the entry. In work.
- **Piece coach wastes the wide screen**: whole part in view, full width. In work.
- **Saved level test shared by all scopes**: the improvisation test offered "Continue" on the piano test, and Start dropped it (it did: the owner lost his unfinished piano test). Fixed in code, unreleased.
- **Level test results flash past** (2.6 to 4.6 s), and the improvisation check failed him for a lick he did not know was asked. In work.
- **Why the audits missed these**: they read code, ran simulations and looked at still screenshots. The hostile review must PLAY in real time through a virtual MIDI keyboard: a full level test in every area, a piece, a drill session of 15 minutes, By key and the daily workout, and judge pace, reading time, clarity of the task and boredom.
- **Lesson sheet over its own lesson** (a key played during a quick lesson): fixed in code (App.tsx miniOpen), unreleased.
- **Rule card "Today's lick" could never pass** (stages v2, v3): no lick was picked or given to the grader. In work, with a sweep over all rule cards.
- **Improvisation exercise screen unclear** (stage 0a, drone): he played the left-hand root only, twice, and got "Rule broken: Inside the changes (0/1)". Nothing said to improvise with the right hand, the bars to improvise are drawn as whole rests (standard notation for improvising is slashes), the 2 + 2 is only in the title, and the rules block is jargon. An empty line must say "no right-hand notes", never a broken rule. Mockup A / B sent 2026-12-22, waiting for his choice; applies to every improvisation stage.
- **Scores flicker** in Drills and improvisation on 0.261 (new). Suspected: size and scrollbar feed each other. In work, blocks 0.262.
- **Improvisation entrance overloads a beginner** (owner): the level test first, then Vocabulary with most items above his level, and the first real exercise far down. Wanted: one next step, a short path of first steps, later levels folded. First steps with the RIGHT HAND ONLY over the band: 3rds only, then 3rds and 7ths, later the left hand. Cause of the left hand in the first exercise: SPEC-LH-COMP-AXIS default 1 (roots when nothing is learned) applied to every stage from Level 0. The 3rds-and-7ths rule exists only as an extra rule from Level 2 (pool-37). Proposal picture sent 2026-12-22 (scratchpad impro/entry.png), order of steps still needs sources and his OK.
- **Solo piano is hard to find**: it is a topic chip in Drills (Bass, Left-hand harmony, Harmonize a melody, Chord melody), between Comping and Improvisation; the owner did not know it exists.
- **No metronome in the improvisation drone**: the click stopped for a band that has no drummer. Fixed in code (DrillTake bandKeepsTime, tests/bandClick.test.ts), unreleased.
- **Improvisation steps inside a level** (owner): rules, order, rhythm values and tempo must come from research, not a quick list. The rules exist (CONSTRAINTS, 22 from Level 1), but as rotating extra rules, not graded, none at Level 0, with no order. Research started 2026-12-22.
- **k-sharm-7 (triads on every degree, arpeggiated)**: owner asks why it is Harmony and why the rhythm feels like 3 over 4. Facts: Level 0, right hand, triplets in 4/4, one triad a beat, 21 beats, opened at 30 (written start 50, target 90). Its sister, broken 3rds (k-sharm-3), sits in Technique, Scales. Proposal waiting for his OK: k-sharm-7 / -8 move to Technique, Scales (blocked triads stay in Harmony, nobody loses a pass); the first version in 3/4, one note a click, triplets from Level 2. Sweep Level 0-1 for other triplet or slow-click exercises.
- **Repertoire Level 2**: one more piece (2 of 3) AND one Level 2 etude (Czerny 599 No. 89 is one). He believes only the etude is left: the card must say both.
- **Left-hand roles out of Improvisation** (owner 2026-12-22, as decided 2026-12-15): Improvisation = right-hand line over the band, left hand rests or doubles; a left-hand part under an improvised right hand = Solo piano. 60 of the 63 stages carry a left hand today, and `hands` is part of the item ids: needs a small spec (stages right hand only, the two-hand takes move to Solo piano, no pass lost). SPEC-LH-COMP-AXIS and docs/research/IMPROV-STEPS to be amended.
- **The half-beat click under triplets** and **a session that ends in Insights after one take**: the first fixed in code (timeline.ts beatParts, tests/slowClickParts.test.ts), the second in work.
- **68 of the 112 improvisation rules are never drawn** (`challenge` rows, checked in code): to open with the new path, after his approval.
- **Variations on learned pieces (touch, feel) are never met** (owner asked, 2026-12-22): built, but no `pv:` record exists in any account. Offered only on a finished piece's page; the workout, By topic and By key never use them; with no Touch or Time level a learner sees only 'accent on beat 1' and the swing stays hidden. Fix after the current bugs: level fallback from the course level, and a place in the daily workout and in By topic Touch and Time.
- **Session ends in Insights after one take**: merged (drillReturn.ts, stepSession.ts). Cause: the 'Left: C' link in the area's level bar. Open: the coach's start and end pages show a large 0% (against the no-zeros rule); after a reload in the middle the end returns to Drills; the list result page was never looked at.

## Open question for the owner, found 2026-12-23 at night (daGolden, 220 plans changed)

- Cause, bisected: 58daac0d6 (the daily matrix holds only the learner's tracks), not live in 0.261. The tempo and improvisation merges change none of the five sampled plans.
- **Hole:** a new jazz-only piano learner loses the harmony block (27 plans; its minutes go to reading). `cadences-1` (I-IV-V-I, Level 0) is tagged classical by its family row, while SPEC-HARMONY-ORDER puts it first for everyone. The Level 0 steps that stay shared (`k-sharm-7`, `-8`) are not offered there.
- **Question:** are the two Level 0 cadences (`cadences-1` major, `cadences-11` minor) shared by both tracks? Recommended: yes; the cadences from Level 2 stay classical. It amends "functional cadences are classical", so it waits for the owner.
- Accepted as intended: `cadences-3` leaves the jazz and pop plans (more keys of `k-cadlib-27` instead); other changed plans were only sampled.
- daGolden is NOT re-recorded until the answer: its CI shard stays red (it does not block a release).

## After 0.262: improvisation, right hand only (branch worktree-agent-a0b8e3e19ee094440, 8d8a83635)

- Built, not merged: held back so that the played run and the release are the same code. On merging: tsc, gate, designConformance, improvTestResult e2e in Hebrew and at 390, then a played take with and without comping.
- It also fixes: an improvised line with no written left hand was graded all wrong (by the code, hand-rule takes already had this).
- Owner questions: (1) the Solo piano row over an improvised line still uses the improvisation ids, so a pass there counts for Improvisation: should it count for Solo piano only? (2) k-solo-11 / k-solo-12 ("Comp and solo") are still listed under Improvisation - Lines: move them to Solo piano? (3) names of 4q, 6e, 7f are the agent's wording.
- Found, not fixed: triplets pass "double-time a bar" (8c); a bar crowded with accidentals is cut at the right edge of the written-out line; the comping detector has met synthetic takes only.
- Left over from the display merge: LevelTestSummary.tsx uses two raw buttons over the design ceiling (5d1dca516); four pieceCursor e2e specs time out before the score, cause unknown; the improvisation sheet at 390 scrolls 18 px during a take.

- Outside review (ChatGPT), owner reminded 2026-12-23: make the pack from the live app right AFTER the release that carries the morning fixes (score lines, piece tempo, Toni), and BEFORE the hostile review. About 30 wide screenshots (1371 x 738 at 140 %, the owner's own screen) with a few in Hebrew and at 390, in one file, plus a neutral prompt that states no opinion of ours and no known fault.

## Outside review from 51 pictures, 2026-12-23 (docs/audit-piano/outside-review-2026-12-23.md)

Not a blind test of the signs: the reviewer says it knew the project from before. "Continue where I stopped" and the First steps etude on Today came at least partly from the invented learners: check with a truly new and a true Level 3-4 learner before changing.
- Accept: one result strip and one way to go on, the same words and place after every take, in every module (rank 1, 2, 5); the state and the timing of the take said once and never contradicted: no count-in choice when there is no click, no "Try freely" on a screen that starts by itself (3); the hand that is not asked drawn wholly pale, stems and beams too, and "Right hand only" by the score (4); one percentage for one take, 69 and 70 (8); "Sight-reading, Sight-reading", "Subdivision" twice; 12 and 10 exercises on By key (6); English area names in Hebrew stay (owner rule 2026-12-19), no change.
- Design question for the owner: finger numbers in sight-reading: teaching steps yes, the level test and the look page no or only at a change of position (7).
- Later, with a mockup: Today and Drills say one thing first, the rest folded (6, 10); the phone result uses the whole screen (9).
- Already so, but not visible in a picture: the drills and the piece coach go on by themselves without a click. The reviewer could not know, which means a learner may not know either: say it.
