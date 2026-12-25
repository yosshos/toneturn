# Refutation round, reviewer 3 (advanced), 0.267.0
Checked against the hostile worktree (0.267.0) and strip-merge HEAD 2f2826e7e (read-only). Paths are under src/. "SM" = strip-merge.
Replays used the real functions through vite SSR (scripts in ..\3-check\). No suites run.

| # | Verdict | Kind | Where | Fixed on SM | Fix / owner question |
|---|---|---|---|---|---|
| 1 | PARTLY | design weakness + display | engine/progressView.ts ~1664 (courseView), progressModel.ts:116,144; ui/Drills.tsx ~6021-6030 | no | Owner: placed course level ignores repertoire (never placeable) and says "placed by the test" with 5 areas at 4-8? Also: part 2 result view must save without the Done press |
| 2 | TRUE in effect (headline wrong) | design + wording bug | drills/takeSpots.ts:666-688; diagnose/cases.ts:117 (LINE_LIVE empty), diagnose/rhythm.ts:112 | no | Name only the flagged off-beats; switch the swing line on; say "straight" in the brief. Owner: grade swing or not |
| 3 | PARTLY | design + unproven | ui/dailyPlan.ts:446; engine/workingLevel.ts (PLACED_REVIEW = 2) | no | Day-1 reading dose got a low wanted tier: cause CANNOT TELL |
| 4 | PARTLY | design | improv block ladder; repertoire stage item | no | Improv block did include improvised takes on day 3 |
| 5 | TRUE, same cause as round 2 #1 | bug | drills/dimColours.ts:252; drills/analyze.ts:1377-1399 | no (batch K2 pending) | Add k-dimcol and the Building-chords probe to K2's scope |
| 6 | TRUE, same cause as round 2 #2 | bug | ui/ImprovTranscript.tsx (LiveLeadSheet does not pass cursorBeat/cursorSource to ScoreView) | no (no hit for cursorBeat in SM) | Same fix; also covers the improvisation level test |
| 7 | PARTLY | design + render bug | ruleCards result; ImprovTranscript | no | Left hand in treble staff = render bug (see 6/20). "No time/swing/phrase feedback" is a design gap |
| 8 | PARTLY | design | level-test item picks | no | Facts match the diary; owner question: keys in the test (memory keys-per-level, deep check owed) |
| 9 | PARTLY | design (wording) | engine/ruleCards.ts:735-743, 756 (poolOf) | no | "Of yours" means the app's lick pool; reword or accept own lines. Rest after a rest is NOT a miss (see below) |
| 10 | PARTLY/TRUE | frozen pass rule + wrong headline | drills/analyze.ts ~1290-1333; takeSpots.ts | no | Owner: IOI evenness limit (~6 % CV) vs onset SD limit 25 ms disagree about 2.8x. Headline must name the failing factor |
| 11 | TRUE (probable cause) | bug | engine/path.ts:2283 testOutSession; ui/App.tsx:3100,7067 | no | Guard empty `qs` (no question = no screen), and do not offer promote when the unit has no topic/lesson steps |
| 12 | CANNOT TELL | ? | ui/App.tsx:4506 | - | No blank page in adv.log; see below |
| 13 | PARTLY TRUE | bug | drills/colorDrills.ts (ct-phrase last chord); stdKey spelling | no | G7sus4 voiced as Gm7: TRUE (replayed). Key-signature spelling of C#/F# as D♭/G♭: likely, same family as round 2 #12 |
| 14 | FALSE as "wrong notes"; content gap | content | content/standards/l5-l8.ts:130-135 | no | Chart has plain A7, F7, B♭7 so the page prints natural 9/13; he played altered |
| 15 | TRUE (cause not traced) | bug / design | ui/DrillTake.tsx ~392 (ChordChart shows symbols on a by-ear item) | no | Hide symbols until Show notes on ear items |
| 16 | TRUE (facts), design | design | tempo ladder / hard-spot return | no | Owner: cap repeats of one item per block |
| 17 | PARTLY | bug (false positive) | drills/touch.ts:514-528 | no | Add noise floor / minimum count |
| 18 | PARTLY | design | opener / level test | no | A way exists (the level test); first screens are beginner |
| 19 | TRUE | content gap | content/standards/canon.ts (46 missing, 6 partial of 80) | no | Content pipeline |
| 20 | PARTLY | wording + display | several | no | Details below |

## Evidence by finding

**1.** Replayed courseView('keys') with a fake store. Part 1 only (technique 8, touch 0, time 6, harmony 4, byear 8, reading 6) gives placed 0: majorityLevel needs a strict majority of all counted areas and repertoire counts (isCounted) although the level test never places it; unplaced areas count as -1. With both parts placed the result is 6. In the diary part 1 was saved ("Start practicing" pressed, adv.log 197-201) and part 2 stopped at its result view (take 101): the placement is written only when the Done button runs writeLevelTest (Drills.tsx ~6128). So "13 of 18 at Level 8" is an unsaved result view, and Level 0 is the part-1-only state. The hero text "First steps, placed by the test" with five areas at 4-8 is misleading.

**2.** Swing 0.63 puts the off-beat 0.13 beat late: about 95 ms at 82, 162 ms at 48. Those are the flagged notes (8 of 18). The 20 ms lay-back is not flagged. The headline "Every note came late (about N ms)" takes a median over flagged notes only, so it is false (on-beat notes are green in the pictures). Swing is graded as grid time unless the item has `:sw`; the swing diagnosis exists but is shadow only. His calibration was done.

**3.** Technique/harmony blocks sit within PLACED_REVIEW = 2 of the placement, by design. Comping missing because part 2 was unsaved. Reading day 1: a five-finger LH piece means wanted tier 0-1 (replay of sightDrill); day 3 was kr-meter, consistent with tier 6. Cause of day 1 not proven.

**4.** Day 3 had improvised takes ("Drone: play two bars, rest two", takes 72-73) and the Aunt Hagar's stage item. The block starts at the bottom of the ladder because improvisation was never placed (part 2 unsaved). Weak spot: the stage item ramps tempo 60 to 255 with a constant pass.

**5.** dimColours.ts:252 flags the top voice as accent; the generic need is 15. New beyond round 2: k-dimcol, the Building-chords probe in the level test, the workout drop 74-70-67.

**6.** Same cause as round 2 #2. SM changes ImprovTranscript only for rest-bar marks.

**9.** lick-three counts distinct licks found from poolOf (his pool, else the whole library): his own invented lines cannot match, as he guessed. guide-target (ruleCards.ts:291, atChange 266) judges the note within 0.25 beat of the change or held across it; a rest at the change is NOT judged. So "starting a phrase after a rest is a miss" is false. Pass is 0.8; 22 of 28 is 0.786, a near miss.

**10.** Replayed analyzeTake on day-3 scale takes (ids 9, 16-18): verdict "almost", timingFail, reason LH IOI evenness 4.6-7.6 % against about 6 %, onset SD 9.4-11.5 ms against limit 25 ms. The headline names the first note beyond the 25 ms window ("Bar 1, beat 2 came 26 ms late"), not the failing factor. The two timing rules disagree by about 2.8x. Pass rules are frozen: owner question. "Timing spread 6 ms; aim under 45 ms" = Almost fits this.

**11.** testOutSession builds questions only from topic/lesson steps of the current unit; on a drill-based course unit `src` is empty, so the lesson opens with zero questions and the controller reads `question.kind` of undefined. The crash line 418 is the answerReady effect in the file; the TypeError position is approximate. Not run in a browser: probable cause. Same code in SM.

**12.** Nothing blank in adv.log; the picture 000408-drv shows an empty main area with the Practice nav lit (route drills). The code keeps yesterday's day until 04:00 while its run is unfinished (App.tsx:4506), so a plain date flip is not the cause I can find. Decide by: a clock-faked test at 23:59 to 00:01 in a running workout, and the console error at that time.

**13.** Replay of k-ctone ct-phrase: last chord named G7sus4 (iv 0,5,7,10 = G C D F), sounding LH G, RH G B♭ D F = Gm7. Real bug in the voicing of the sus chord. Spelling: Stella A7 pictured with D♭ and G♭ for C# and F# (his picture 233242); not re-replayed.

**14.** Content check: Stella sections use plain A7, F7, B♭7. roles() gives natural 9/13 on a plain dominant, so the page printed G B C# F#; he played ♭9/♭13 and the marks went red, "B missing". His altered voicings are what the owner's 2026-12-08 rule would call for into a minor target (A7 into Cm7, F7 into Fm7), so the real issue is the chart content (Real Book style carries A7♭9, from my knowledge only; checkLog says the chords were not verified). The claim "wrong notes" is wrong; "the chart should carry the altered symbols" is right.

**15.** Picture 223219-now: chord names Dm9 G7alt Cmaj9 D♭7♯11 Cmaj13 are shown in the grid before Ready, with "Show notes" separately. Leak confirmed visually.

**17.** touch.ts:514-528: a late-after-crossing mark needs a deviation jump of 20 ms or more at a crossing, two such notes in a take; bump needs velocity 12 % over neighbours and 6 units. With 10 ms random jitter a jump of 20 ms or more happens about 8 % of crossings, so two in a take is common. The rule fires on noise. The "comfort zone" and "groove fingerprint" claims not examined.

**19.** canon.ts: 46 missing, 6 partial, 28 present of 80. The app's own table knows Misty and Valentine are partial.

**20.** Verified from the diary: "Down to Level 5" beside "Next Level 7" (take 100), and Almost with wrong notes inside the allowance (the headline shows the first spot, see 10). Not examined: the A♭/F♯ approach rule, the low C on the treble staff.

## Wording to change before the owner reads
- 1: drop "13 of 18 at Level 8 after saved parts"; say part 2 was never saved.
- 2: "Every note came late" is not what the page says for his 8 of 18; say the off-beats are flagged.
- 9: not "a rest is a miss".
- 12: "midnight as the cause" is unproven.
- 14: not "wrong notes"; say "the chart has plain symbols".

---
# Routing (main session, 12-25 night)
- Grading fixer: 5 and 6 joined to K/K2 and L; 7 (left hand in the treble), 2 and 10 (headline, straight said), 9 (wording) = Q, R, S.
- Plan fixer: 1 = 20 and 21; 11 = 22; 12 = 23; 15 = 24; 3 (reading) = 25; 16 = 26 (numbers).
- Engine agent (W6): 13 = 6; 14 = 7; 17 = 8.
- Backlog 15-18; owner questions listed in memory feature-backlog.

# Numbers for the owner's questions (12-25 night, from the plan fixer)
Repertoire in the course level, with (now) / without: reviewer 3 part 1 only 0/4, both parts 6/8; jazz all at 4: 4/4; jazz 5 5 4 4 4 3 3 2 2: 3/4; jazz 5 5 5 4 4 3 3 3 2: 3/4; jazz 6x5 2x4: 2/6; classical 5 5 5 4 3 3 3: 3/4; classical 6x4 3x3: 3/6; jazz 5 areas at 5, four open: none/5.
Repeats of one item, 80 simulated learners: most in a block 36 (9-minute block, clean half the time); median of the maxima 14 (30 min), 19 (60 min). At Levels 4 and 6 every next day opened with an item of the day before (weekly quota not simulated).
Content gaps for the levels build: jazz Comping 3 and 4 (no swing comping), jazz Bass 3, classical Building chords 5. 79 steps carry two different areas (list in the agent's report).
