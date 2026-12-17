# Audit: daily workout + level test vs "never re-spec after content changes" (2026-12-17, read-only)

## A) Daily workout

Files: src/ui/dailyPlan.ts (792; daPlan/planOf/matrixSource/vocalSource), src/engine/dailyAllocation.ts (643; allocate),
src/engine/drills/select.ts (pickBudget/needOf), src/engine/drills/keyMatrix.ts (matrix shape; :169 filters keyOnly rungs),
src/engine/drills/todayPlan.ts (classic fallback), src/engine/workout2.ts (classic), src/ui/App.tsx:4208 (daPlan call + round),
src/ui/sessionRound.ts planBlockRound (promotion round). Spec: SPEC-DAILY-ALLOCATION v16.5 (+15 reviews); SPEC-DAILY-WORKOUT
(2026-11-22 matrix, partly superseded). No spec mentions sub-areas for the workout except SPEC-PRACTICE-BY-SUBAREA §10 line 773/800
("drill blocks inherit the sub-area gate and K(L)").

### Layers
1. Allocation: by AREA (areaMap AREA_MAP[course][i].da = share per style group, floor, host). Weekly count per area (7/3/1 from pace),
   owed = count - weekDone, priority = owed/daysLeft + 0.3*lag + daysSince. lag = (median area level - area level)/2. Data-driven over
   areaMap; area level comes from progressView (one engine).
2. Inside an area: cells = (rung x key) from keyMatrix, opened by the offer gate (canOffer, NEEDS edges via needsEdges) and, on piano, by the
   sub-area gate (pianoGatesOf -> subGate: level <= subLevel+1, contentTier + STEP_SUB). pickBudget ranks cells by needOf:
   0.45 gap + 0.35 staleness + 0.20 week-short - 0.3 recent + 0.35 due; one cell per EXERCISE (group = c.rung) per round; at most 1 new cell.
3. Promotion round (da-round block): planBlockRound over area rows (areaRound.ts) = the area closest to promotion, area granularity.
4. Doses (Time/Touch), warm-up rotation, concept line, review (workout2.reviewMinutes), coach tilt, game block (ear/voice).

### Is it data-driven? Mostly yes for content, no for the owner's unit.
Content-proof: step moves between levels, new steps in an existing family/sub-area flow through areaMap/STEP_SUB/contentTier/offer gate with no
workout code change (golden tests aside). Pace presets are data (presetsOf).
NOT content-proof / not the owner's model: the workout never reasons about SUB-AREAS. Sub-area enters only as an opening gate on piano.
Guitar and bass have no sub-areas (rungSubOf falls back to block). So: weakness per sub-area, closest-to-promotion per sub-area, and
weekly sub-area coverage do not exist in the workout; only per-area (cover log is area ids: noteCover/weekCover) and per-exercise need.

### Hard-coded content references (file:line)
- dailyPlan.ts:167 CHAIN_INSTS course->instrument (keys/guitar/bass).
- dailyPlan.ts:299 DOSE_FAMILY = { time:'k-rhythm', touch:'control' } (family ids).
- dailyPlan.ts:300 WARM_ROTATION: keys/guitar ['harmony','comping'], bass ['lines','time'] (area ids).
- dailyPlan.ts:382 doseOn: course==='keys' && areaTier.time >= 3 / touch >= 3 (course, area ids, level number).
- dailyPlan.ts:199 fallback area 'technique'; :288-294 'improv' for licks, 'repertoire' excluded; :393-411 host strings 'improv'/'repertoire'/'sight'.
- dailyPlan.ts:555,572,576 voice: 'range' warm axis and floor.
- dailyPlan.ts:624 side = ['improv','repertoire'] (session order).
- dailyAllocation.ts:20 DA_COURSES = keys/guitar/bass/voice; :30 JAZZ style list; :55-72 presetsOf minutes/sessions per course; :118 doseKinds by course;
  :206-233 tilt hard-wired to areas 'improv' and 'technique'; :259 WEEK_KEY_BONUS 0.25; DOSE_MIN 4/3, CONCEPT_MIN 2.
- select.ts SELECT_WEEK=2, SELECT_NEW_MAX=1, needOf weights (0.45/0.35/0.2/0.3/0.35); keyMatrix.ts:169 `block !== 'K' && !keyOnly`.
- areaMap.ts AREA_MAP: the da table (shares/floors/hosts) is a data table, fine, but the family->area map is still family-based (LEVEL_HOME moves),
  while sub-areas (STEP_SUB, 823 steps) are a second table: two layers (subAreas.ts header says so; promotion chunk to delete the list).
- keyOnly sub-area rungs (subRungs.ts, B3a) are invisible to the workout: a sub-area whose content is only keyOnly never gets workout time.

### Feature checklist (workout)
| Feature | State |
| weakness | area: lag (median based). cell: needOf gap. sub-area: NO |
| closest to promotion | area only (da-round via areaRound); cell `due` +0.35. sub-area: NO |
| weekly sub-area coverage | NO (weekly count is per area; key round coverage exists only in the By key session, keyRound.ts) |
| time budget | yes (allocate: floors, edge share, largest remainder, sums to T) |
| cold/retention (sessions >= 2h) | NO in workout. Cold gap lives in measure/sessionsAdapter COLD_GAP_MS (pass rule). Workout reviews: closed cells due by FSRS (cellDue) in days; the week is calendar-day based (weekCover by day, ISO week) - contradicts sessions-not-days for selection |
| lead rotation | NO in workout (leadRotate only in keyCoach for By key). Track lead (leadTrack) is a different thing |
| variation | NO (grep: no pickVariation/rankAxes in dailyPlan, Workout.tsx, dailyAllocation) |
| tempo engine | indirect (cells' targets / startBpm; drillStart); no explicit tempo-ladder step in plan |
| style focus | yes (focusOf, style groups, tracks, lead weights, rest-style rungs) |
| hands-free | the run, not the plan (Workout.tsx runs blocks); plan is neutral |
| spiral two axes | partly: pickBudget one cell per exercise a round, week key bonus; no by-topic rotation inside the workout |

### Left out of the owner's summary but decided
areas share by style/track; floors; pace presets (daily/3x/1x) and weekly counts; Time/Touch doses; warm-up rotation; concept line; review minutes; game block;
AI tilt +/-10%; teacher section; comeback day; piece links bonus; key of the week; coach "reasons" line; classic fallback; sight dose; round block;
cooldown/plateau (cool); placed-below start; owner-uses-drills-piece: workout unused since 12-12 pending rebuild; daGolden to be rewritten with the rebuild.

### Verdict A
The skeleton is generic; the owner's intended unit (sub-area) is missing. A new spec is needed but small: SPEC-DAILY-WORKOUT-BY-SUBAREA: sub-area as the
planning unit under each area (need = level gap vs area, closeness to promotion, weeks since visited, weekly quota from the pace), driven only by
the sub-area registry + subLevel, replacing DOSE_FAMILY / WARM_ROTATION / 'improv'-'technique' special cases by registry fields (host, dose, warm).

## B) Level test

Files: src/engine/drills/levelTest.ts (921), levelTestWrite.ts, levelTestMigrate.ts, Drills.tsx:4739-4860 (runner), testPlacement.ts, ladderFacts.ts,
voiceLevelTest.ts (separate), SPEC-LEVEL-TEST v2.14 (1132 lines, 11 review rounds).

### Where we are
- Fixed, hand-authored STRANDS: pianoStrands/guitarStrands/bassStrands/drumStrands built from ~301 literal `r('<levelId>', <key>, {family: startLevel,...})`
  rungs (HANDS, TOUCH, CHORDS_JAZZ, COMP_*, REHARM, EAR, READING, METER, LINES ...). StrandId union is a hard-coded 30-id list (levelTest.ts:13);
  STRAND_TITLE :35.
- Adaptive in one dimension only: per strand a bracket search over a fixed ordered list: start at step 2, clean = climb 2+ (nextStep), miss = bisect,
  "almost" retried once; budget 4 takes (5 if >= 10 steps), STRAND_TAKES=4 (levelTest.ts:792-835). Key is fixed per rung (rotating keys written by hand);
  tempo is the level's own tempo (no tempo engine); no variation engine (key/hands/octaves not varied by a staircase over parameters).
- Result is per FAMILY start level (`places`: family -> level number, hand-typed per rung) and per AREA placedTier = median of strands (SPEC 4.3).
  No sub-area result. Test does not read the sub-area registry (STEP_SUB) except to file Solo vs Comping (levelTest.ts:301 inSolo) and contentTier to order merges (:291).
- Takes per strand today: 2-5; strands per piano learner ~8-9 (hands, touch, chords, comp, solo, reading, ear, meter, lines) so ~25-35 takes; guitar/bass similar.
- v2 "smart adaptive, sub-area, multi-extraction, borderline retake" is a memory item (level-test-v2-after-subareas, 12-12), not built, not specced.

### Hard-coding (file:line)
levelTest.ts:13 StrandId list; :35-70 titles; :72-290 every rung literal (HANDS :72, TOUCH, TOUCH_MIC :120, CHORDS_JAZZ :130, REHARM :147, CHORDS_CLASSICAL,
COMP_JAZZ :170 ...); the `places` objects (family names + level numbers, e.g. 'k-sharm': 26); pianoStrands :309-345 section composition by track; guitarStrands :475,
bassStrands :611, drumStrands :721; TOUCH_FAMILIES :889, MIC_BLIND_FAMILIES :891; STYLE_CHECK_RUNGS :737; Drills.tsx:4739 strandsFor call.

### What breaks when content changes
- Step moves level: the rung still points at the id, but `places` numbers (family start levels) are stale and the strand order (a hand-sorted list; mergeRungs
  sorts by contentTier only for track merges) can become non-monotone; tests levelTestByDifficulty/levelTestCoverage catch some (every family placed, every step reachable)
  but not "rung tier matches contentTier ordering".
- New step: never tested unless someone adds an `r(...)`; coverage test only checks FAMILIES are placed, not sub-area x level.
- New sub-area: no strand; its level never measured; area placedTier ignores it.
- Reordering inside a level: nothing adapts.

### Verdict B
Not content-proof, not the owner's design. Needs SPEC-LEVEL-TEST-ADAPTIVE (new, as the 12-12 memory demands): generic over SUB_AREAS x contentTier; per sub-area
a staircase over generated probes; takes through the tempo engine (tempo/step.ts, start.ts, drillStart) and the variation engine (variation/rank.ts rankAxes: key, hands,
range, motion) with the open-level rule; occasional challenge take; result written as sub-area level evidence (not family starts); confidence-based stop.
Keep v2 rules: start one below known, median placedTier, "Placed" hollow, no silent lowering, test-only rows. Run spec-check.

## Sweep tests to make both content-proof (names are proposals)
1. wo-fixture-move: build a fake catalogue where step X moves from level 3 to level 5 in sub-area S; the workout plan for a learner at sub-area level 3 stops offering it and offers it at 4/5 with no code change (compare plans through the offer gate only).
2. wo-fake-subarea: register a fake sub-area (STEP_SUB + SUB_AREA + KNOWN_EMPTY) with 3 steps; assert the workout reaches it within a week (coverage >= 1 visit) at 20 min x 5 sessions.
3. wo-weekly-coverage: simulate 4 weeks x N paces; every open sub-area visited >= once/week at pace >= 3x20, min visits never below the DA table; weakest sub-area visited more than strongest.
4. wo-no-literals: static sweep of dailyPlan.ts/dailyAllocation.ts for family ids ('k-', 'control') and level numbers; allow-list shrinks to zero.
5. wo-rotation: 14 sessions with 2 open exercises in a sub-area: no exercise leads 2 sessions running unless tempo-build or hierarchy-gate exception.
6. wo-cold: sessions < 2h apart do not count as a new retention visit.
7. lt-fixture-move / lt-new-step / lt-fake-subarea: same fixtures through the adaptive test; assert every sub-area x open level is reachable, test places a synthetic learner of known ability per sub-area within +-1 level (simulated learner sweep, e.g. 200 learners), takes per sub-area <= 4 (mean ~2.5), and borderline learners get an extra take.
8. lt-generic: no literal level id or family name in the engine file (static check), strands derived from registry.
9. lt-engines: every test take's tempo comes from tempo/step.ts and every variation parameter from rankAxes (spy), none hard-coded.
10. Shared: one fixture builder (fakeCatalogue()) used by tests 1,2,7 so a content change breaks the test, not the spec.

## C) SPEC-TRACKS v0.7 (piano: Classical / Jazz tracks, level per track) vs style focus

Workout: partly on tracks. dailyAllocation.axesOf (tracked courses) averages the learner's tracks' share columns and weights them by leadTrack (~70% lead);
tracks come from tracksOf (dailyPlan.ts:597). Leftover style-focus weighting on piano:
- dailyPlan.ts:436 focusOf(c.s, c.course) and :587-588 styleGroupOf(focus.main / also) feed the group; for piano it only picks the pace preset group and axesOf's group list ("a pop main reads as default jazz track", dailyAllocation.ts axesOf).
- dailyPlan.ts:349 jazzFirst({focus}) -> keyIndex.ts:663 (focus.main === 'jazz') and ds.emphasis==='jazz' (Drills.tsx:878, 977, 1070): the ladder order / matrixTierOf jazz-first is still a style, not a track, switch; shapeKey includes it and `focus` (keyMatrix.ts:140).
- dailyPlan.ts:364 block H style rungs `tier==='rest'` (style outside focus = exposure only) and improvStyleFor (dailyPlan.ts:407): style focus, not track.
- dailyAllocation.ts:30 JAZZ list, styleGroupOf, and the non-tracked branch (0.7 main + 0.3 also) still serve guitar/bass/voice (OK until they get tracks).
- aiTilt/tilt areas hard-wired 'improv'/'technique' (dailyAllocation.ts:206-233): piano classical track has no improv -> daTiltPlan returns null (works, but by accident of area absence).
Level test: pianoStrands(tracks) already filters rungs by itemInTrack and drops jazz-only sections for a classical-only learner (levelTest.ts:309-345) = on tracks. Leftovers:
styleStrand/STYLE_CHECK_RUNGS (:737-765) and 'style' strand (:35 area) are style-based (guitar/bass/drums); levelTestWrite/Migrate import TRACK_IDS/tracksOf from styleFocus.ts (module named style-focus, content tracks). SPEC-TRACKS §table: "Level test: per track; S part tested once" - built as filtering, but results are family starts / area placedTier, not "level per track per sub-area" (V sub-areas gated by byTrack in subGate). Flag: placedTier has no track dimension.

## D) Warm-up today (file:line) and a one-engine proposal

Rule (owner Q42, 2026-12-06): declared warm-up = WARM_SHARE 0.8 of tempo reached, at least one mark under the next take, redo once after a miss, then the measuring take at last finishing tempo.
Already shared core: tempo/step.ts:62-64 WARM_SHARE + warmBpm; drills/warmUp.ts (warmUnder, warmUpBpm :32, warmRedoBpm, warmMissed, WARM_REDOS, measureBpm, MEASURE_TAKES). That file lives in drills/, not tempo/ (tempo/step.ts only holds the share).
Users (all call warmUnder / warmBpm - good):
- drills/coach.ts:1054, 1106, 1143 (family coach: session warm take, side warm-up, resume).
- drills/exerciseGroup.ts:183 (exercise-group list run).
- drills/keyCoach.ts:798, 852 (key session; "a return re-enters a notch under it, without a warm-up" :152 = a second path: RETURN_SHARE 0.9 re-entry instead of warm-up).
- piece/bps.ts:1463-1468 (+ cfg warmResume :157/:245, warmTo :268, :1633): piece coach declared warm-up run = warmUnder(R,R); but piece start tempo otherwise via tempo/start.ts pieceSlowStartBpm :108 (PIECE_SLOW_SHARE) - a separate warm-ish start.
- roundRun.ts:138-159 (promotion round: one own warm-up, never redone; differs from coach rule WARM_REDOS=1).
- takeDetail.ts:230 (display only, warmBpm(bpm)).
- tempo/arc.ts:451 comment only; arcComboStart arc.ts:368 (combination first take "under the expected settled tempo", start.ts:142 reason WARM_SHARE; a guess, not warmUnder).
- ladder.ts:606-653 (records warmBpm/warmN/warmAt; cold pass excuse WARM_EXCUSE_SHARE) - the measurement side, must stay in sync.
Warm-up-like but NOT the engine: tempo/start.ts RETURN_SHARE 0.9 notchUnder :32-43 (return start, evidence first), tempo/drillStart.ts (first timed tempo of drill/key item), repeatStartBpm :104, pieceSlowStartBpm :108, ornStartBpm :138; workout block kind 'rubato'/'warmup' (workout2.ts:43-45; dailyPlan warm block = rubato of matrix cells, a block, not a tempo rule; warmup block = review); voice: vocal warm-up (Range/SOVT; dailyAllocation vocalWarm) is a different thing (not tempo); Vocal.tsx:393 warmupItems.
Net: the TEMPO arithmetic is already one function (warmBpm/warmUnder). What is not one: (a) its home (drills/warmUp.ts, outside tempo/, so the tempoEngineSweep allowlist does not cover it), (b) the POLICY - when a warm-up is played, how many, how it lowers - lives in 5 state machines: coach.ts, exerciseGroup.ts, keyCoach.ts, bps.ts, roundRun.ts, each with its own redo count and its own "skip when returning" rule, (c) the Drills list runs / games / licks / Encore / Pieces.tsx / ScaleRotation / handsFree have their own start (tempo/start.ts) with no warm-up. arcComfortStart does not exist by that name (arc.ts has arcComboStart, arcStartRec, noteArcStart).

### Proposal: warm-up engine (tempo/warm.ts)
1. Move warmUp.ts into src/engine/tempo/warm.ts (re-export from drills/warmUp.ts for one release, then delete: no old layer). Contents: `warmPlan(ctx) -> { takes: number[] }`.
2. One pure API: `warmStart({ reached, lastEnd, target, marks, session: 'first-of-session'|'return-in-session', kind: 'timed'|'rubato'|'piece-run' }) => { bpms: number[], maxTakes }` — first take a notch under the last session's tempo for the item (min of 0.8*reached, one mark under next); each non-clean take lowers by the same missBpm rule; stop after maxTakes (2) and then the measuring take at lastEnd (measurement never moves with warm-up, frozen pass rules untouched). `warmDone(verdicts)`/`warmNext(state, verdict)` as the state step so the 5 machines only call it.
3. Policy in ONE table: who warms (first take of an item in a session >= COLD_GAP_H after its last take = the existing isCold), who skips (a return inside the same session: RETURN_SHARE start), redo count (replace WARM_REDOS=1 / round "never redone" by one constant, or document the round exception).
4. Callers keep their own state but delegate: coach.ts, exerciseGroup.ts, keyCoach.ts, bps.ts (warmResume), roundRun.ts, and add the list runs / Today blocks that currently have none. The workout's 'rubato' warm block asks the same engine for the item's warm tempo.
5. Guards: extend tests/tempoEngineSweep.test.ts (no warm share arithmetic outside tempo/); one sweep over all modules: for a learner whose last session ended at T, every module's first take is <= 0.8T and one mark under its next take; a miss lowers the next; the measuring take is unchanged; golden of the five state machines unchanged (V2-DA-1 style).
Risk: ladder.ts pass-cold logic (WARM_EXCUSE_SHARE) and spiralSweep depend on the exact warm tempo; keep numbers identical in the move, change policy later.
