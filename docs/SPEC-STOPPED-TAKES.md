# SPEC-STOPPED-TAKES v1.0: what a stopped take counts as

Doc status: canonical — a take the player stops before its end: kept, judged up to the stop, and what it may change (2026-12-23)

Owner decisions of 2026-12-23 (all five rules approved). Before: Pause then Resume on a take going badly threw its notes away, and nothing learned from it.

## 1. The rules
1. **Every stopped take is kept:** its notes, where it stopped, what was wrong before the stop, with a mark. Nothing that reads takes can read it as a full one.
2. **No error before the stop** (an accident, the phone): kept, and nothing else changes.
3. **Practice, after errors:** the tempo stays, nothing is said, and a run of clean takes starts again wherever a rule asks for clean takes in a row.
4. **Three such stops in a row on one passage are one take that was not clean.** It goes through the module's own path, so the tempo reacts as after any such take. A take played to its end on the passage starts the count again.
5. **A check** (level test, a counted take of a promotion round): a stop after errors is a try, not clean. A clean stop is no try. **Reading at sight:** after the player's stop another passage comes.

Never: a stored pass, a level or a learned piece lowered; a note not yet due graded as missed; an id or a pass threshold changed.

6. **A player who simply stops** (2026-12-24): two bars in a row with notes due and no key played, and at least 4 seconds (GUESS), end the take as his own Pause does. Bars of written rest and a call he listens to do not count. Practice on a keyboard only; never in a check, in free time or in an improvisation. A piece's own screen does not have it yet.

## 2. How the part is judged
One pure module, `src/engine/stoppedTake.ts`; one hook in the take components, `src/ui/useStops.ts`; one way out for a screen, the `stops` prop (required by the type).

- The take component's own grader runs on the drill cut at the stop; the errors are the one count (SPEC-TAKE-VERDICT, `verdict/count.ts`). The piece coach counts on its own time limits (`piecePartErrors`), a coached chart in chords struck.
- **The part ends with the last key played**, not with the press on Pause: the silence before the press is the stop itself. A written note still open at or after that last onset leaves: it was not due, or it belongs to the chord being struck.
- **"After errors" is one error or more of the one count**, whatever its kind: another key, a note left out, a key added, and a note or a whole chord at the wrong moment (one error). There is no second, notes-only meaning. Unsteadiness the count does not count is no error, so stopping it changes nothing. Drums and the untimed find have no such count yet (SPEC-TAKE-VERDICT §5): there, what their graders find wrong or missing.
- The take made of stops is `not` by the verdict engine's own `stopped`. Its share right is the errors of all its stops over the notes played in them. It credits nothing (no axis, no left-hand part, no second hand).
- A bar of a piece that was not reached is no evidence, good or bad.

| Constant | Value | Why |
|---|---|---|
| `STOPS_AS_ONE` | 3 | **guess**: to calibrate on the kept stops |
| `STOPS_GAP_MS` | 2 h | the app's one session gap (`COLD_GAP_MS`): stops in two sessions are not in a row |
| match window past the last key | half a beat | the graders' own match window |
| `STOPS_MAX`, `STOP_NOTES_MAX` | 500 takes, 400 notes | room on the device |

## 3. Modules and rules
| Take | Kind | Broken by a stop after errors (rule 3) | Third stop (rule 4) or a try (rule 5) |
|---|---|---|---|
| Reading at sight, in practice | practice | as any drill; another passage comes after every stop of the player's | counted on the **exercise at its tempo**, not on the passage (below) |
| Drill list, path step, workout | practice | the item's clean takes in a row (`ladder.stopBreak`); it is warm now, so the next try is no cold check | `done`: ladder and tempo |
| Coach session (by key, by topic) | practice | as above, and the session's runs: the challenge, the climb past the target (`coachStopBreak`) | `done`, then the coach's next take |
| Free time and quarters stages | practice | none (they count clean takes, not in a row) | the stage's own take |
| Loop on a few bars, fingering run | practice | none | their own take |
| Piece: timed takes, from memory | practice | the visit, the run ladder, the earned part, a broken bar's clean takes, the challenge (`planStopBreak`) | `pieceTake`: it broke in the bar it stopped in |
| Piece: untimed wait pass | as before | none: it has no tempo | a pass left early was already kept and moves nothing (2026-12-13) |
| Coached chart | practice | as a piece | `recordRep` |
| Piece variant, lick to learn, Drum games, Groove off | practice | none | the screen's own take |
| Level test (every probe, reading and echo too) | check | – | the probe's try |
| Promotion round: counted take | check | – | the item's try |
| Promotion round: warm-up | nothing | – | – |
| My song, Transcribe: played back by ear | nothing | – | compared with a whole phrase; no tempo, no run |
| Take games (`TakeShell`) | nothing | – | only leaving ends them: the MIDI notes are kept |
| Voice | as before | – | Stop already grades what was sung |
| Improvisation, own chords, free comping | kept only | – | no written notes to judge the part by |

**Reading at sight, rule 4 (the coordinator's interpretation, to be told to the owner).** The rule says "on one passage", and a reading passage never comes twice, so stopping would never have a consequence there. Its stops are therefore counted per exercise and tempo step. Everything else is counted per passage.

## 4. Edge cases
| Case | Rule |
|---|---|
| Stop in the count-in, or before the first note | nothing to keep, no effect |
| Leaving the screen, closing the page in a take | practice: kept, no effect. A check: rule 5, as `runLeave` (leaving is no way out of a miss). The round is then left with that try in it: failed |
| The theory sheet (About) in a take | kept, no effect; a check has no such sheet |
| The keyboard disconnected | kept with `lost`, never the player's stop: no effect, in a check too |
| The app in the background | the take goes on as before; the page being closed is leaving |
| "Too hard" and "Stop here" in the level test in a take | the take is ended first; after errors it is the probe's try (one try, never two) |
| Pause on the third stop | the paused screen is as on any Pause: nothing is said. Resume shows the result of the take first ("Not yet", "3 stopped tries count as one take: C instead of D, bar 3", the count of all three), then the next take counts in at its tempo |
| Left on that Pause, by any way in the app (End session, Back, the menu; in a drill the page closed too) | the take is recorded first: the third stop made it, leaving does not unmake it |
| Reload | the count is on the device (`storage/stopCounts.ts`) |
| A new tempo on the same passage | still the same passage |
| A fresh passage under the same item | by ear: another passage, its own count (a stop replays the same call). Reading: §3 |

## 5. Where it is kept
- The device: `takeTraces` list `stops` (`StopRecord`, with the notes), in the calibration export.
- The per-take detail: verdict `stopped`, accuracy empty, `d.st` the mark, `d.pl` the notes. The same upload, no migration.
- A trace of kind `stopped` with `st`, for the drills whose full takes leave one. `TAKE_KIND.stopped` is all false, so no pool reads it.
- Not in My recordings: that is the learner's shelf of takes.

## 6. Acceptance
- [x] The pure rule: kept, cut, counted, reset, session gap, every way out (`tests/stoppedTakes.test.ts`)
- [x] Each host kind: the drill's item, the coach, the piece plan, the level test, the round (`tests/stoppedTakesHosts.test.ts`)
- [x] Every take component reports its stops (`tests/stoppedTakesGuard.test.ts`)
- [x] Played in the app: three stops, the paused screen, the result with Resume, the tempo after it; a drill and a piece, both languages, 1371 and 390 px (`e2e/play/stops.play.ts`)
- [x] The tempo of a player who stops bad takes does not run away from that of one who plays them out (`tests/stoppedTakesSim.test.ts`)

**Measured 2026-12-24** (8 simulated players of one skill, tempo asked ÷ their own speed; `unseen` = the app before this spec):

| | plays out | one accident in five | stops bad takes | stops bad takes, unseen |
|---|---|---|---|---|
| One item on its ladder, 40 min | 1.17 | 1.17 | 1.12 | 1.25 |
| By topic, days 4 to 10 | 1.01 | 1.03 | 1.06 | 1.26 |

Day by day the stopping player goes 0.88, 0.98, 1.09, 1.11, 1.09, 1.06, 1.04, 1.01, 1.08, 1.05: it rises with the others and does not go on rising. With three as the number, stopping still wins about 5 % of tempo by topic and loses 4 % on one ladder. A simulation, not a player: the number stays a guess until real stops are read.
