# Hostile reviewer 4 (classical amateur): refutation pass, 20 findings

Read-only. Code = worktree hostile (0.267.0). Fixed-on-next = branch strip-merge (worktree next-merge), checked by git log and diff, not by running it.
Limit: findings 4, 11 to 19 got a lighter pass than 1 to 10 (cited rows below say what was and was not checked).

| # | Verdict | Kind | Where | Fixed on strip-merge | Fix / owner question |
|---|---|---|---|---|---|
| 1 | PARTLY | design gap (screen) | ui/Pieces.tsx:2861, engine/piece/touchLayer.ts:307, stages.ts:507-531 | no | grader DOES judge music; screen must say why a take does not count |
| 2 | TRUE | content bug | content/library/chopin-28-04.musicxml bar 16 (G alter=2 + turn); mutopia.ts:103 qa unchecked | no | alter 0 on that note, turn on the A#; refresh derived caches; guard test |
| 3 | PARTLY | design (min rule) + wording | testPlacement.ts:171 areaResult; ui/Drills.tsx:5703/6464 readBehind | wording yes (01b04fbdf); min rule no | owner: min vs weighted area level |
| 4 | PARTLY | routing | testPlacement / plan pick | in part (0f997a6f2, 10bb00001) | recheck after merge with a played Level 5 pianist |
| 5 | PARTLY | default + owner tags | ui/TrackPicker.tsx, registry/index.ts:421, styles.ts:291-305 | only for "New to this" (7c497c339) | owner: should shared-tag jazz-idiom steps reach a classical-only plan |
| 6 | PARTLY | design gap | engine/piece/stages.ts:409 (hands decided once at probe) | no | reopen hands apart after repeated failed timed takes; owner question |
| 7 | TRUE | render bug | ui/ScoreView.tsx bar width / minBar / scoreFitWidth | ScoreView changed (74 lines, drawScore opts.tight), not shown to fix | needs a screenshot on strip-merge |
| 8 | PARTLY | content gap (library generated before converter) | scripts/mutopia/toxml.py:521-527, overlay.py docstring, lyparse.py skip_markup; ScoreView spellIn | no | regenerate or overlay slurs and fermatas; spelling needs PieceNote to keep the XML name |
| 9 | TRUE symptom, cause corrected | bug | engine/piece/take.ts:166 flexOf drops graces; rubato.ts flexJudge | no | pass graces to flexJudge, reuse drills/grace.ts |
| 10 | PARTLY | design + content | rubato.ts RIT_MAX, coach.ts phraseEnds; challenge.ts:950 | no | slurs (finding 8) feed phrase ends; tempo asks are the frozen pass rule |
| 11 | PARTLY | frozen rule + wording | analyze.ts:1390 (accent 15), timing SD vs 25 ms headline | top-voice wording yes (84a85588c, 26b006676) | owner: two timing rules disagree |
| 12 | TRUE as quoted, by rule | frozen pass rule | coach.ts:663 LEARN_RUNS=1, 95 % accuracy | no | owner decision only |
| 13 | PARTLY | bug lead, cause unproven | Pieces.tsx:1942 (strip: most wrong bar, ties lowest) vs :2283 (errorBar first) | no | one picker for both |
| 14 | CANNOT TELL | | ui/crossCreditModel.ts:104 | no | need the day's credit rows |
| 15 | PARTLY | plan | drills/plan.ts levelKeys (fifths-up, C first) | keys of level and ladder order yes (8a0f25e64, d0de4288c) | recheck |
| 16 | CANNOT TELL | | keysFirst.ts:248, 475 | no | need the exact drill id |
| 17 | PARTLY | design | touch lines gated by level | no | legend / say-once |
| 18 | PARTLY | copy | opener | yes (fdc7863da) | duration estimate: owner |
| 19 | CANNOT TELL | | | | ABRSM figures not verifiable offline |
| 20 | TRUE | UI bug | d1a-052-take9.png | partly (3c0ecc0fa, 26b006676) | box must grow with text |

## Evidence by finding

1. Replay (real analyzeTake, chunkDrill, touchVerdict level 5, no pedal data): the loud whole-piece takes FAIL zones (pp not softer than p) and hair (bars 17-18 diminuendo), learnOk false; the bars 7-8 typewriter take fails only lengths. So "bare notes pass" is false: music is graded (Pieces.tsx:1174 text, stages.ts music streak needs clean and touch.ok at chunk/spot/join tempo >= 0.8 x target). True that the screen said only "Clean ... Let's try something harder": the touch sentence shows once per visit (touchLayer.ts:307 fadeTouch) and only when the next task is the same passage (Pieces.tsx:2861). Take 54 was a warm-up kind; why no sentence = CANNOT TELL.
2. Source check: Mutopia Chop-28-4.ly bar 16 reads gss'4\turn with posScriptA and posAccidental, both layout hacks (shift turn and the ## to the left). ksnortum ks4.ily (CC BY-SA engraving) has the turn on the A#, then plain g'4. Mutopia PDF (Peters 1879 typeset) and the IMSLP SCORE engraving (PMLP02344) both show: turn sign with a double sharp below it, then a plain G quarter with no accidental, F# dotted eighth, E sixteenth. Exact note: G5, natural (key signature F#), quarter, beat 3 of bar 16; the turn and ## belong to the A#4 quarter before it (lower auxiliary G##). Library has G alter=2 = A5 (MIDI 81) with <turn/>. Limit: no raw 1879 scan fetched (IMSLP gated), so "two independent sources" = ksnortum engraving plus IMSLP/Mutopia typeset, not two scans. Count: of 176 Mutopia .ly files only Chop-28-4 uses the accidental hack (01MorningPrayer only offsets dynamics). Non-Mutopia pieces (40+) not checkable this way. His played G was marked wrong three times (hands.jsonl rows 40-42, "G5 for A5").
3. areaResult takes the lowest level over the area's units. His Technique descent: Fingers 7 to 6 to 4 to 1 to 0, Independence 0 to 2, Level 0 five-finger "Almost". Scales 7 and Arpeggios 7 were measured, minimum wins. "Level -" screen is by design. readBehind text says other areas reach Level m (maximum of others): wrong wording when ear is 3; fixed by 01b04fbdf. Min rule unchanged.
5. TrackPicker pre-ticks Jazz (defaultTracks ['jazz'], registry/index.ts:421); Classical is added, never swapped. Items in his plan are tagged "shared" in styles.ts:291-305 (k-sharm-72 6th chords, scales-27 locrian, k-modes-8 dorian, k-indep-1, k-keyx-5, fingers-13), so stepInTracks(.., ['classical']) is true. "5 against 4" (k-rhythm-6) is shared rhythm from the Time Level 8 placement, not jazz: that part of the finding is false. strip-merge unchanged in styles.ts; tracks.ts adds core only for the level test.
6. Hands apart is decided once, at the untimed probe: s.hands = acc < 0.8 or kind spot. His untimed reads were clean (63 notes), so it was never required; later failed takes (29, 23 of 86 wrong, 41 mistakes) do not reopen it, and pause has no hand choice. Own script contributed (clean probe), design gap real.
7. d2/inv1-0.png and d1b/score-3.png: semiquavers cross barlines, hairpin overlaps f at Chopin bar 17. Renderer layout (ScoreView fit width and minBar). Strip-merge changed ScoreView (66 insertions) incl. a tight option; no evidence either way.
8. Count over 136 Mutopia-sourced scores (source .ly vs installed .musicxml, rough regex): 88 with slurs in source and 0 in XML; 53 with fermata and 0 in XML; ornaments lost in 2 of 61; dynamics lost 0 of 57; articulation 1 of 51; text words (Largo, espressivo, stretto, smorz.) dropped by lyparse skip_markup, <words> in 2 of 360 XML files. Cause: toxml.py now writes slurs and fermatas but installed files were generated earlier (overlay.py says so; SPEC-CONTENT-GAPS.md:544). A# for B flat is real: XML holds Bb4 but PieceNote stores midi only and ScoreView spellIn re-spells by key (all library pieces with off-key accidentals). Invention 1: scanChecked.ts says "Ornament signs are not written out; dynamics, slurs and Czerny's fingering not carried over": declared. Clementi 36/1: source itself has no dynamics or slurs.
9. Replay of flexJudge+acceptFlex on his takes: exactly two "added" errors (beats 43.9 and 75.9) in every take containing bars 11 and 19: the written B grace before A (graces at beats 44 and 76). take.ts:166 flexOf maps notes to {beat,pitch,hand} and drops graces, so a played grace counts as an added note. Typewriter takes that skipped graces got 0. His own explanation (phrase-end broadening) is wrong. At least 17 of 40 flexible pieces carry graces (chopin-28-04, 28-07, 28-15, 66, mazurka-33-1, clair-de-lune, grieg-54-3, liszt-consolation-1 and 4, mendelssohn-30-6, schubert-d780-3, d899-3, d935-2, schumann-15-02/05/07, tchaikovsky-37a-01).
10. Row 44 (take 23, bars 12-19 at 64): jitter 0.081 > max 0.07, fails. Phrase-end windows empty: the library Chopin has 0 slurs, boundaries [0] only, so the RIT_MAX 0.3 allowance never applies. "Too fast for now, back to 54" is challenge.ts:950; 64 and 67 are the 114 % and 120 % margin (frozen). "Last chord not played" not supported: it sits one beat after the previous group.
11. Scale take 59 replay: 58 notes, 10 notes beyond 25 ms, but app timing SD 14.8 within limit 25, verdict "not" via "LH uneven (9.4 %)" in my replay; his screen said "beat 4 came 26 ms late": headline names a single note beyond 25 ms while the SD rule passes. Two rules disagree (same as advanced review finding 10); pass rules frozen. "Accents 15 louder" is the top-voice flag (analyze.ts:1390), reworded on strip-merge (84a85588c).
12. LEARN_RUNS = 1 (coach.ts:663), accuracy 95 % (errorsAllowed 29 of 598). Quoted text is exactly the rule: frozen, owner only.
13. Picture d1b-046-take28.png: strip says "Bar 9 needs work", button "Bar 10". Strip picks the most wrong bar by count, ties lowest (Pieces.tsx:1942); the button picks res.errorBar first (Pieces.tsx:2283). Two pickers can name two bars. Not replayed; cause = lead.
14. Not replayed. Closing page screenshot d1b-167-closing.png confirms the page names areas ("Practice done, Time, What's next, Technique, Sight-reading, Harmony & voicings") and not the piece; the "6 of 30" arithmetic would need the credit rows.
15. levelKeys gives 12 keys per level, fifths-up, so C comes first; whether the plan stays on C is decided by the key ladder (8a0f25e64 "keys of the learner's level only", d0de4288c). Not replayed.
16. Replay of the drill id from the log gives right-hand thirds (59 62 60 64 ...), while the screenshot d1a-043-during.png shows a single-note right hand: the two do not match, so I cannot name the cause. Need the exact id and seed.
17. Not examined in code beyond the gate (touch lines from the piece level, pp/mp steps at Level 7).
18. Opener copy changed on strip-merge (fdc7863da). The 38 vs 24 min estimate not examined.
19. ABRSM tempi not verified; no source available offline.
20. d1a-052-take9.png: the result text runs out above and below the box ("Bumps at thumb crossings (2); aim at most 1" overlaps the top edge, "check at Level 7" the bottom). Also "1 of 58 off the beat. 2 are allowed" beside "Almost" (the Almost comes from the bumps) and 14 coloured early/late notes. TRUE.

## Wording to change before the owner reads them
- 1: not "bare notes pass". Say: the loud, dry run fails the music layer (zones, hair) but the screen says only "Clean".
- 2: say the note is G5 natural; A5 comes from a Mutopia layout hack (G##).
- 3: not "makes no sense". Say: Technique = lowest unit (Fingers or Independence 0), plus wrong wording "other areas reach Level 8".
- 5: remove "5 against 4" (shared rhythm, not jazz).
- 9: cause is the two written grace notes (bars 11 and 19), not phrase-end broadening.
- 10: drop "my last chord was counted as not played"; keep "rubato allowed" has no phrase ends because the score has no slurs.
- 13, 14, 16: mark as unproven.

## Routing
- Fixer: 2 (content), 9 (flexOf graces), 13 (one bar picker), 20 (box), 7 (render, after screenshot on strip-merge).
- Content: 8 (regenerate library with slurs and fermatas), spelling in PieceNote.
- Owner: 3, 5, 6, 11, 12.

---
# Routing (main session, 12-25 early morning)
- New pieces fixer (own worktree from strip-merge): 2, 9, 13, 1 (words), 20 (box), 7, and 8 as preparation only.
- Owner questions: 3, 5, 6, 11, 12 (memory feature-backlog). Unproven, not reported as faults: 14, 16, 19.
