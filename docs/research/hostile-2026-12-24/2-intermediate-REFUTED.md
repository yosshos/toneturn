# REFUTED: verdicts on the 20 findings (0.267.0, worktree hostile). Read-only. Code only, no runs except small vite-SSR calls of pure functions.

Root = C:\Users\user\Documents\Projects\ToneTurn\.claude\worktrees\hostile\src (short: src/).
Flat velocity, exact notes and the deliberately rough day-2 takes are the reviewer's script. Where that matters it is said.

| # | Verdict | Kind | Where | Fix / owner question |
|---|---|---|---|---|
| 1 | TRUE | bug (shared path) | src/engine/drills/chartDrills.ts:370, analyze.ts:1377-1399, leadMarks.ts, ui/ScoreView.tsx:2005, engine/perfMarks.ts:213 | Chart voicing drills get goal.dynamics 'voicing' (10-point "top voice" wording + written direction) or the wedge is drawn on the flagged note. 15 vs 10 = owner question |
| 2 | TRUE at 1371x738; other sizes only partly checked | bug | src/ui/ImprovTranscript.tsx:1452 (LiveLeadSheet), ScoreView.tsx:916-931 | pass the take's beat as cursorBeat/cursorSource so the follow-scroll runs, or fit the page to the room |
| 3 | PARTLY | design gap + wording bug | engine/levelTest (probe.ts pickAnchor/pickStep), ui/Drills.tsx:6459-6465 | see below |
| 4 | PARTLY | design | exercise "Today's lick on the blues" (rule con-density) | see below |
| 5 | PARTLY | content gap + design | engine/diagnose/rhythm.ts:112-117, expr.ts:323, axisGrade.ts:334-354 | see below |
| 6 | TRUE for the symptom, cause probable, "no way out" is false | bug (two level numberings) | ui/dailyPlan.ts:451, 1049-1058, engine/drills/keysRhythm.ts:506 | see below |
| 7 | PARTLY (the main claim is FALSE) | design / consequence of 1 and 3 | ui/dailyPlan.ts | see below |
| 8 | PARTLY | bug (label) + CANNOT TELL (count-in) | ui/ChartTake.tsx:104, engine/piece/chartTake.ts:40 | see below |
| 9 | PARTLY | design | engine/charts.ts:270-295 | see below |
| 10 | PARTLY | design / content gap | ui/ImprovTranscript.tsx:513 | see below |
| 11 | TRUE as a fact, deliberate | legal design | content/heads.ts:35 ('chart-only') | nothing to fix; wording |
| 12 | PARTLY | 2 bugs, G13 is FALSE | ui/Drills.tsx:6276-6281, engine/drills/generate.ts:548-563 | see below |
| 13 | PARTLY | bug (notation) | engine/drills/harrisLineDrills.ts:544,550 (dur 0.4 / 0.45) | see below |
| 14 | TRUE | wording, against owner rule | engine/drills/analyze.ts:1287,1319, i18n/measureText.ts, ui/Drills.tsx:5661 | see below |
| 15 | PARTLY | bug (two sources) | engine/practice/subMarks.ts:10-30, ui/Drills.tsx:2097 | see below |
| 16 | PARTLY (loop mechanism plausible, outcome CANNOT TELL) | bug risk | ui/App.tsx:2665, 4463-4470, 7064-7068 | snooze on accept and on pass |
| 17 | CANNOT TELL | - | - | needs a run |
| 18 | PARTLY | copy mismatch | content/openers.ts:571-578 vs the "How shall we begin" screen (s1-b8.png) | see below |
| 19 | PARTLY | content gap | ui/CommandPalette.tsx:56-64 | see below |
| 20 | PARTLY | design, overstated | engine/charts.ts, s3.log takes 9-12 | see below |

## 1. TRUE (bug, shared path)
- Chart chord drills flag the top note of every voicing as accent (chartDrills.ts:370). The chart drills never set goal.dynamics = 'voicing', so analyze.ts:1377-1399 uses the generic factor: "Accents N louder; aim 15 louder or more" (need = voicing ? 10 : 15).
- leadMarks.ts turns the accent into a written dynamic and "Bring out the top voice" only for voicing goals. For other drills accents are wedges. ScoreView.tsx:2004-2012 (perfOfEv) reads only the first note of a chord (refs[0], the lowest), while the legend (perfMarks.ts drillPerfKinds:213) scans all notes. Result: legend says "accent", no wedge on the staff (s2-r8.png confirms, s2-061-take30.png shows all green and a red verdict).
- Script factor: equal velocities. A human who does not lean on the top note by 15 also fails. A slower tempo cannot fix it.
- Reach: all chart/cadlib voicing drills, and the level-test probes (s2 takes 1, 2 forced Connecting chords down to Level 1; s1 takes 28, 30). The same accent factor also fails non-chord drills (s2 takes 28/29 rhythm cells "Accents 1/2 louder", s1 take 27).
- Mechanism "refs[0]" is from code plus the picture, no render run.
- Owner question: is 15 right for chart voicings? Plain bugs: the wording ("Accents" for a top voice), the invisible mark, and a pass/fail on it inside a level test.

## 2. TRUE at the reviewer's size (bug)
- LiveLeadSheet passes cursor only to the overlay line, not cursorBeat/cursorSource to ScoreView, so the follow-scroll never runs. A page is 8 bars = 4 systems of 2 bars; at 1371x738 the room shows one system ("Lines 1 of 4"), bars 3-8 stay hidden until the page flips.
- Wide (width >= 900) uses per=8; short (height < 940) without fills uses per=4. The defect appears whenever the room shows fewer systems than the page holds; a phone shows two systems. Other sizes were not measured.
- Same component in stage improvisation (ui/ImproTake.tsx:173) and ui/Charts.tsx:651. No test covers in-page follow.

## 3. PARTLY
True:
- Chord melody Level 6 came from one left-hand-alone part variation (k-tex ... pL, 11 notes). The probe ranker does not exclude part-alone variants and chord melody has no right-hand-required gate. Design gap.
- Comping Level 8 came from four k-montuno takes (unit anchor a1 = montuno alone). The probe ignores the style focus; only the classical/jazz track filter exists. The script plays montunos a human cannot (his own limit).
- Connecting chords Level 1 is a consequence of finding 1.
- About 2.5 takes per unit is the spec; one-take sub-areas are by spec (borderline gets a confirmation take).
- Result sentence "Sight-reading is behind: Level 5; the other areas reach Level 8" (ui/Drills.tsx:6459-6465): m = the BEST other area (only Comping is 8; Time and Solo 6, Technique 3, Harmony 1, By ear 2). Owner decision 2026-12-17, but the text reads as if all others reach 8. Wording bug.
Cannot tell:
- "240 notes is Level 4" and "one shell a bar is Level 5" are content-tier judgements, not provable from code.
Wording to change: "chose Jazz" (the probe never reads it), "decided by one take" (by spec, with confirmation only when borderline).

## 4. PARTLY
- The take was "Today's lick on the blues" with rule con-density. Its aim is to place the day's lick. "The lick ... was not heard" is correct for that aim: the script improvised and never played it. So "scored as a beginner on a chorus the app calls all right" is half true: the exercise measured the lick, not the chorus; but "Not yet" plus "Vocabulary: just starting" on a clean 57-note chorus is harsh. Design.
- Second half (Improvisation page "First steps, placed by the test" vs "toward Level 5"): not checked, CANNOT TELL.

## 5. PARTLY
(a) Straight eighths against a swung lick: the expected off-beat is at 2/3, straight is about 1/6 beat = 109 ms early at 92 BPM; his 117 ms matches. The app names "Gm7" and never says swing because the straight-vs-swung line (engine/diagnose/rhythm.ts:112-117) fires only for even-eighth items (>= 75% equal intervals) with >= 6 paired points; "Enclose every 3rd" has mixed rhythm. Real content gap, shared diagnose path.
(b) The 67% take was graded as x-swing-light (expr.ts:323 light = 0.6; axisGrade.ts:334-354 fixed band 55-65%). "Too heavy" is right for a light variant. But the app's own swing is 2/3 everywhere (band.ts:154,229, licks.ts:653, analyze.ts:875 uses a tempo-aware swingBand), and the first swing variation offered is the light one. The band is not tempo-aware (take at 52 BPM). From my own knowledge (not code): at slow tempi swing is usually 2:1 or heavier, so 55-65% at 52 is musically questionable.
- "Contradicts itself" is fair for the drummer/lick vs grading. "Under a triplet-swing sign": no such sign is visible in s3-049-take40.png; CANNOT TELL whether the brief said "light swing".
- Owner question: should the first swing variation be the triplet one, and should the band follow the tempo like swingBand?

## 6. TRUE symptom, probable cause
- Day 1 and day 2 the Time dose opened k-rhythm-6 "5:4, 5:3 and 7:4 between the hands" (keysRhythm.ts:506). Its content tier is 9 and countsTowardLevels is false (checked by script): it is outside the level ladder 0-8, while Time's tier-6 steps are k-rhythm-3/12/13, -4, -23.
- The dose's level = family currentLevel by FAMILY NUMBER (dailyPlan.ts:1049-1058, "no new ceiling" on hub levels). Family level 6 happens to be the 5:4 step. Two numberings (family level vs area/content tier) meet in the dose; I did not run the start written for Time to prove it, so "probable".
- The app's own order is the reviewer's order (L2 = 3:2 and 4:3 first); the dose skips to the top of the ladder.
- Day 1: the script cleared 5:4 (10 of 11 clean, "level target 100%"), so "for four minutes" was the block length. Day 2: takes were deliberately rough (11 planned mistakes per take, his script), so "played badly 10 times" is his own choice; the coach did go slower and to other keys ("Back to a hard spot").
- "No way out offered" is FALSE: the block card shows "Skip this block" and "End workout" (s3.log line 49).
- Fix: dose reads the level by tier (or its content tier is capped at the area's placed tier). Bug, shared path (all hub doses: Time and Touch).

## 7. PARTLY, main claim FALSE
- "Ignores the test": FALSE. The blocks follow the test levels: Harmony at Level 1 (consequence of finding 1), Technique Level 3, Time at Level 6. The test is what is wrong (findings 1 and 3), not the workout.
- "Improvisation, 8 min ... not one improvised note": the card says "Improvisation · Comping", and the content was k-harrisline hl-ands (comping rhythm: the 3rd on every "and"), which is one of the Comping unit's own anchors (a5). So the label "Improvisation" over a comping drill is a labelling/design issue; "Comping never came" is wrong by label. 17 takes of one lick is partly his script repeating.
- Style focus is not consulted by the workout items I saw; CANNOT TELL.
- Sight-reading (five-finger LH at placed L5), "What's next" note finding, no by-ear block: not verified against the plan; by ear was not tested, so no dose is consistent.

## 8. PARTLY
- TRUE: REASON['missed-change'] = "two changes in a bar" (ui/ChartTake.tsx:104) is used for any change that got no chord (chartTake.ts:40, 167), including one chord a bar and a take with no notes. Mislabel. The following "Next: bars 1-2 without the click" is the same fault's next step.
- "flat 9 of D7(b9) missing" after 3rd+7th: the chord symbol asks for b9 in the check (w.missing, ChartTake.tsx:254). Whether the task text should say so: design; CANNOT TELL.
- Count-in 96 vs 48: ChartTake uses NO_COUNT_IN and the take clock counts in (ChartTake.tsx:220); a half-time count-in would explain it, not proven. CANNOT TELL.

## 9. PARTLY
- At 92 BPM and up the swing drummer plays snare comments every other bar and on beat 2 of bars 2 mod 4, and a crash at the top of each chorus from the second chorus on (engine/charts.ts:270-295). "The same bar 32 times of 32, no fill" is FALSE for 120 BPM in code; he measured one chorus (no crash in chorus 1) and may have counted only ride/kick.
- Bass: "one note a beat, a few skips" (band.ts:72) is what a walking bass is; "four quarters in 28 of 32 bars" matches. "Stiff" is his guess. Variation is thin, not absent. Design.

## 10. PARTLY
- Open play is "no rules: does not count toward your level" by design (ImprovTranscript.tsx:513). The two takes got different counts (115 vs 100, then 65 vs 118), so "the same page" is overstated. The learning gap (no "what to do next" after a free solo) is a fair content gap.

## 11. TRUE, deliberate
- Standards are 'chart-only': "Never a melody" (content/heads.ts:35). Owner rules: public domain only, US law, no Claude-composed music. Autumn Leaves is not PD. Not fixable by code. "Low Road Blues offered first": not verified.

## 12. PARTLY
- (a) TRUE bug: key chip shows "C major" over C phrygian and C mixolydian (ui/Drills.tsx:6276-6281 prints the probe key and major/minor only, ignores the scale type). Level-test probe chip only.
- (b) TRUE: chip "B-flat major" on B-flat chromatic (same bug). Starting on A-sharp is spellChromatic (generate.ts:548-563, owner 2026-12-18 "sharp going up, first note by the next one"): the named tonic should win. Musical bug, fix without asking.
- (c) FALSE: G13 with shell G-F-B is deliberate (chartDrills.ts:135, owner 2026-12-07/08); a 1-7-3 shell under a G13 symbol is ordinary practice and the 13th is an allowed tension. Drop it.

## 13. PARTLY
- (a) TRUE bug: hl-ands writes dur 0.4 (the other comp hits 0.45) at beat+0.5 (harrisLineDrills.ts:544,550). The engraver prints that length literally: eighth rest, dotted 16th, 32nd rest. Fix in the shared engraver (snap a swung or short duration to the notated value), not per drill. Any drill with a shortened dur is affected.
- (b) After You've Gone: the accent on every melody note follows from finding 1 (top note = melody note). "Promises RH the chord and prints one note": the title says "RH melody", the subtitle says "RH the chord"; CANNOT TELL which was meant.

## 14. TRUE (wording, against the owner's diagnostic-feedback rule)
- The strings exist: analyze.ts:1287,1319 "Timing unsteady (SD N ms)", measureText.ts "Swing uneven", "Crescendo uneven", "No crescendo". Also ui/Drills.tsx:5661 "up to Level n — its prerequisite is at Level n" reads as a contradiction with the same number twice. Wording bug. Owner rule 2026-11-29: name what the learner actually did.

## 15. PARTLY
- s1-e2.png shows "Scales: Start here: Level 1 steps" and "Arpeggios: Start here: Level 1 steps" next to cards marked "Now" at L7 and L8. subMarks.ts:10-30 prints "start" when the sub-area has no level (subLv null, Drills.tsx:2097) while the cards' "Now" comes from another source (the family start). Two sources disagree. TRUE on the picture; why the sub-area level was still null is not proven (test not yet written?).
- "Minutes: 5" after 48 minutes of testing: CANNOT TELL (test time may be excluded by design).

## 16. PARTLY
- The offer shows while rc.promote holds and the key is not snoozed (App.tsx:2665); its primary button does not snooze (7067), and a passed test-out only ticks steps (4463-4470) without snoozing. So a repeat loop is plausible. Whether the unit advanced after 18 passes: CANNOT TELL; 18 presses were his script.
- Fix: snooze 'promote:<unit>' when the offer is accepted and when the test-out passes.

## 17. CANNOT TELL
- Week 51 / month 92 on day 1 vs 96 / 137 on day 2: the day-2 increase is the same 45 in both, so the figures are consistent; the day-1 gap (41) needs the week and month definitions and the clock shift. "93% quality" needs a run. Needs a run with the real progress data.

## 18. PARTLY
- Copy (content/openers.ts:571-578): "I play well" gives "A short taste, then a level test". The next screen (s1-b8.png) says "Find my level: About 45 minutes in 3 parts; stop after any part. The path moves to where you are." So the copy and the screen disagree. The "stop after any part" line softens his "45 minutes" complaint; his claim must say it. Whether the taste exists in some states: CANNOT TELL.
- Other points (goal never asked, 30 min set, "Play any key" and the microphone): not checked.

## 19. PARTLY
- Search (ui/CommandPalette.tsx:56-64) indexes screens, settings, topics, the singing songbook, lessons, glossary. No standards, no licks. So "autumn leaves" can only return a lesson, "licks" only the Encore nav entry. TRUE, content gap.
- Hebrew under Swing Low: the sub-line is deliberately the title in the other language plus the credit (line 62). Deliberate, but odd for an English user.

## 20. PARTLY
- Lick against a click only: not checked in code; "no button to hear it" not checked.
- Jazz blues in F, takes 9-11: tempo goes 115, 109, 104 (down each time), then "We'll come back" and the next key D at 115 (the stage's own start tempo). "Failure answered with something harder" is overstated: tempo falls three times; the move to another key is the owner's miss-moves-on rule. Seven rules at once: not verified.

---
# Routing (main session, 12-24 night)
- Read in code by me: 1 (accent flag on every chord top + ScoreView reads the first note only) confirmed. 2: the cursor is not passed to ScoreView, reproduction asked. 6: cause NOT proven, reproduction asked.
- Grading fixer (addbd9f75c6fcec1d), second batch K-O: findings 1, 2, 8, 13a, 14.
- Plan fixer (a19d2bdcc891721ec), second batch 12-18: findings 6, 12, 3 (wording only), 15, 16, 18, 7 (title only).
- OWNER questions for the morning: (1) may a top voice that is not louder fail a chord drill or a level-test item; (3) test levels from a style the player did not choose (montuno) and from one-hand variations; (5) first swing variation 55-65 % while the band and licks are 67 %.
- Feature backlog, not bugs: 9 band variety, 10 what to do next after a solo, 19 search finds standards and licks, 20 chords behind licks (unchecked).
- Dropped or unproven: 11 (public domain, deliberate), 12c G13, 17, 8 count-in 48 against 96.
- OWNER ANSWERED 12-24 night: yes to all three. (1) and (5) to the grading fixer as K2 and P; (3) to the plan fixer as 19. "Low levels" read as 0-3 by the main session.
