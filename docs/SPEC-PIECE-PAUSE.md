# SPEC-PIECE-PAUSE v0.1: the pause, the player's own time, and the mark "Holds"

Doc status: draft — what a pause and a finished take offer in the piece coach, the two keys that answer, practice in free time, and the mark "Holds"; approved in words by the owner, waiting for his look at the pictures (2026-12-24)

Sources: two outside reviews (`docs/research/PIECE-COACH-REVIEW-A-2026-12-24.md`, `-B-`), the owner's approval of 2026-12-24. Drawings: `#/dev/pausemock?s=<state>`. **Nothing here is built.**

**The principle.** The coach leads. A pause hands the run to the player: from then on the coach changes no bars and no tempo, it only offers. It stays firm in one thing, the record: a stopped try never passes, a test is a test.

**Not in this spec (not approved):** the tempo ladder, the pass shares, the level tests.

## 1. Stage 1: the strip

### 1.1 The two buttons
| | Left button = lowest key | Right button = highest key |
|---|---|---|
| Whose | the coach's offer | the player's own way |
| Pause, a break in the middle | **Bar 17 and the way into it** | Again from bar 13; beside it, quieter: From the top |
| Pause, a break near the top | **Bar 3 and the way into it** | Again from the top (one button) |
| Pause, no offer (§1.4) | – | **Again from bar 13** |
| After a take in his own time | With the click, ♩61 | **Again, in my own time** |
| After a whole run that was not clean | **Bar 17 and the way into it** | The whole piece again |
| After the coach's detour, clean | – | **My run, from bar 13** |
| Waiting, automatic start off | **Bars 16–17, ♩61** | In my own time |

Bold = the filled button. **The meaning of a side never changes; only the fill does.**

**Hebrew.** A keyboard does not mirror, so the pair keeps its physical places in both languages: the offer at the left, his own way at the right. Written right to left the pair would have turned over, and the lowest key would have meant "the offer" in English and "again" in Hebrew. On a pause the offer stays the filled one, at the far left of the Hebrew strip. On a phone the pair stands side by side for the same reason, never one over the other.

### 1.2 "Again" starts at a phrase
- **Where:** the nearest phrase start at least one full bar before the bar of the break. A break in the first bar of a phrase starts from the phrase before it, because the way in is what broke.
- **What a phrase start is:** the bar after a written slur's end (`plan.phraseEnds`), or the first bar of a section. Only 11 of the 361 piano pieces have slurs that give phrases, so for the rest it is the first bar of the coach's own part (`segment()`, about 4 bars, cut at repeats and sections). The button names a bar, never "the phrase".
- **Written repeats:** the pass he was in. The words name the printed bar.
- **A run from bar 13 is not a whole run.** It is evidence for its bars only. It never gives "Learned" or "Holds", and it does not count in the whole run's clean takes in a row. Once such a run reaches the end clean, the offer is "From the top".
- After the coach's detour his run goes on from the same bar, and the line says so ("then your run again, from bar 13, ♩84").
- **A drill** has no phrases: its one button is "Again".

### 1.3 A fact about the piece
No count of pauses, anywhere. One line at most: "Furthest: bar 21", from the second pause of a visit on, and only when it is further than this stop. A better fact takes its place ("The slips are in the left hand").

### 1.4 Which offer (one pure function, `engine/piece/pauseOffer.ts`)
The first line that fits. Every number is a **guess** (calibration: §6).

| When | Offer |
|---|---|
| No error before the stop, or the last two tries each went further with no more errors | none: his own button is filled |
| At least 2 errors, 4 in 5 of them in one hand (stage 2) | that hand alone, on those bars |
| This bar stopped him before in this visit, or holds most of this try's errors | the bar and the way into it |
| Stops in 3 different bars, each with no more errors than the pass allows | play to the end, through the mistake |
| Errors in 3 bars or more | a little slower (one step of today's own-tempo control) |

"A little slower" sets his own tempo as the − button does today. The ladder's number is not touched.

### 1.5 The two keys
- They answer **only while the strip waits for a choice**. Never in a take, a count-in or a countdown.
- **Every other key, and the pedal, is free** and starts nothing. Space presses the right button, as Resume does today.
- **A press counts alone:** nothing held, and nothing played for 1.2 s before it (`GoOnGate`, `GO_ON_QUIET_MS`). A run up to the top of a 61-key keyboard presses nothing.
- **Which keys:** the range the app already learns per keyboard (`fgZones`, `rangeFor`; the words `BRIEF.range`, "Press your highest key, then your lowest."). Until it is learned, 21 and 108 answer, which are the ends of an 88-key piano. On another keyboard the strip asks for the two keys once, in place of the marks. An octave shift asks again, as today.
- **A piece that uses the key itself:** that button has no mark and answers to touch only.
- **The marks:** a small keyboard with its end key filled, and the words "Lowest key" / "Highest key". They name themselves, so no legend is needed. Drawn only with a piano on MIDI.
- **The key mark names its button to a screen reader too** ("Again from bar 13, highest key").

**The conflict with "fingering slipped".** Today it is the lowest key twice within 4 s after a take (`slipMarkAt`). Proposal: **the two lowest white keys together** (within 80 ms, guess). It is never one key alone, so it cannot press a button, and it works in every state. The question "Fingering OK? Top key = yes · bottom key = no" keeps the keys for its 3 s; the strip's marks appear when it closes. The double press is deleted with its words (`BRIEF.slipMark`, `BRIEF.retrain`).

### 1.6 In my own time
- **Where offered:** a quiet word on a pause and on a whole run's result; beside the next card after a finished take (the automatic start stays when he does not touch it); the right button while the strip waits.
- **The take:** no click, no moving line, the place waits for him. Stop is always there. No marks can be cleared in the middle of it.
- **Judged:** the notes, the stops, and his own pace (`WaitJudge`, `freeTempo`). Never his evenness.
- **Its result:** "2 of 9 notes wrong · about ♩70 · a stop before bar 17". The filled button is always his own time again, also after two clean ones. The click is offered beside it, at the ladder's own number.
- **It earns** what a free pass earns today (its notes, the bars' first tempo), never a tempo or a pass. A pace of ♩70 without a click does not move the ladder.
- **The bars:** those of the take before it; on a pause, the bars of the coach's offer.

### 1.7 The automatic start can be off
- **One place:** the strip while it waits, a quiet word "Automatic start: off". Pressing Pause during the countdown opens the same strip with "Automatic start: on". Nothing is added to the ordinary strip.
- One remembered setting of the learner (`autoStart`, on by default, synced), read by the one loop between takes (`piece/between.ts`, `useHandsFree`), so every module follows it.
- Waiting is not practice time (the clock stops as on a pause). A rest question, a level test and a promotion round are unchanged.

## 2. Stage 2
| | What | The rule | Reused |
|---|---|---|---|
| 6 | **One hand alone** when the errors sit in one hand | an offer, never a step he must pass. Same bars, same tempo, the other hand grey. One clean take, then both hands again. Never evidence for the two hands' tempo | the hands stage's grey hand, `takeRole`, `pauseOffer` |
| 7 | **To the end**, once every part is open | stopping is the only failure. No marks while he plays; the errors are shown after. It never lowers a tempo. A run that is clean by today's rule counts as it always does | `continuityOf` (stops), the whole-run task |
| 8 | **Hear my run** | a quiet word after a whole run. The kept notes, or the recorded sound with a microphone. The score follows, with no marks and no verdict | My recordings (`getTake`, `unpackNotes`, `getTakeAudio`) |
| 9 | **One bar at the target tempo** | offered when the bar holds at 80 % of the target (guess) and breaks above it. A challenge take: a miss costs nothing, the ladder's number does not move | the challenge (`Task.bps.chal`, `chalWindows`) |
| 10 | **Microphone: an unsure note is no error** | an attack was heard and its pitch was not clear: the note leaves the count on both sides. It stays black on the score. Over 20 % unsure, the take does not count and lowers nothing | `pianoMic.ts` gains the third answer; `MAX_UNSURE` of the acoustic drums |

A few notes instead of a bar (9) needs tasks measured in beats; today they are whole bars. First version: one bar with one beat of lead-in.

## 3. Two marks: Learned and Holds
- **Learned:** as today. One clean run of the whole piece at the target. It gives the celebration and the credit.
- **Holds / מחזיקה:** the same run again on a later day, as the first thing played of the piece that day and at least 2 h after its last take (`isColdAt`). It gives no credit and no level.
- **Played before it:** today the log holds timed takes only, so a free pass or a stopped try before the run would go unseen. The plan gets one time stamp, "last played", set by every take of any kind. Listening does not count.
- **Not clean:** nothing changes and nothing is said about it. The result is an ordinary one. It is offered again on another day.
- **Never a gate, never lost.** The first "Holds" is stored (`rep.holds`, earliest of two devices), because the log has a cap.
- **Nothing says that a piece is not checked.** Learned alone looks complete. There is no "not yet", no empty mark, no share.

**The offer.** From the day after "Learned", on Today and on the piece's page: "Clean once more, and it holds". One piece at a time, the one learned longest ago; "Not now" rests it 7 days (guess). It does not wait for "Keep it in my repertoire", which goes on to bring the spaced reviews.

**The three places**
| Place | Learned | Holds |
|---|---|---|
| Repertoire row, My pieces | the ringed check, "Learned" | a check in two rings, "Holds" |
| The piece's page | the date, and the offer in the same card | "Holds · ♩112 · 24 Dec", under it "Learned 22 Dec" |
| Today | the offer card | after 8 weeks without a run: the same card, the mark stays |

The legend says: "Holds: clean again on a later day, before practicing it". "Fully learned" (ornaments and touch) stays a mark of its own beside it.

**What it replaces.** The word "Kept" / "נשמרת" and the pill "Refresh" / "לרענון", which today takes the place of "Learned" on the row: an earned mark that vanishes. The states `kept` and `refresh` stay as ids inside (the teacher's snapshot reads them). A piece that is `kept` when this ships gets "Holds" once, so nothing falls.

## 4. The code
| Part | Touched | Deleted |
|---|---|---|
| Strip | `ui/kit/result.tsx` (the pair), `ui/Pieces.tsx` (`pause`, `resume`, `pauseBar`), `ui/DrillTake.tsx`, `ui/RubatoTake.tsx`, `ui/ChartTake.tsx`, `ui/TakeShell.tsx` | the Resume / End session bars; the "Again" at the top of a paused screen (it is said once, on the strip); clearing the marks on Pause |
| Keys | new `engine/twoKeys.ts` (pure) on `GoOnGate`; `ui/anyNote.tsx`; `ui/FingerCoachCard.tsx` (range) | `slipMarkAt`'s double press |
| Restart | new `restartBar(plan, bar)` beside `pauseOffer`; the task from it to the end, his own as `pieceOwnTask` | – |
| Stops | `engine/stoppedTake.ts`, `ui/useStops.ts`, `storage/stopCounts.ts` | in practice: `STOPS_AS_ONE`, the tally, the held take (§5) |
| Own time | `ui/WaitMode.tsx`, `piece/waitTake.ts`; in drills `RubatoTake` | – |
| Marks | `piece/repState.ts`, `ui/PieceMarks.tsx`, `ui/RepShelf.tsx`, `ui/PieceDone.tsx`, `ui/ClassicalLibrary.tsx`, `piece/teacherMarks.ts` | the words Kept and Refresh |

**Specs amended when built:** SPEC-STOPPED-TAKES (rule 4 in practice), SPEC-FINGERING §3.4 and §14.3 (the slip mark), SPEC-REPERTOIRE-READING §2.7 (the shown words), SPEC-PIECE §2.10 (the offer).

## 5. A stop no longer counts as a miss
In practice, "three stops after errors = one take that was not clean" goes (owner 2026-12-24). A stop is still kept, still breaks a run of clean takes, and marks the bar it broke in for the offer. In a level test and a counted round take nothing changes.

**The cost, measured** (`stoppedTakesSim`, 8 simulated players, tempo asked ÷ own speed): without the rule a player who stops his bad takes reached 1.25 on one item and 1.26 by topic; one who plays them out, 1.17 and 1.01. So the tempo asked of him can rise above what he holds. The offers are meant to bring him to the end, and "Holds" shows the truth a day later. The simulation runs again with the offers before the build is merged.

## 6. Completeness (the spec-check list)
| | |
|---|---|
| Step 0, the size of the change | no threshold is tuned. One rule is removed on the owner's word (§5). Safety nets: the cold take that opens a session, the reviews, "Holds" |
| Evidence and pass (1–6) | unchanged. Own time, one hand, to the end and one bar add no way to pass |
| Courses (7) | piano first. Guitar, bass, drums and voice get the strip without key marks. Ear has no takes of this kind |
| Input (9) | MIDI: all. Microphone: the same strip by touch, no key marks, item 10. None: own time needs a keyboard; the word is not shown |
| Day 1 (10) | no fact line, no key question before the first waiting strip |
| Returner (11) | "Learned" and "Holds" stand; the Today card offers one run |
| Reload, two devices (14) | a reload on a pause opens the piece at its next task, as today. `rep.holds` and `autoStart` sync |
| Gaming (15) | pausing before the end of a bad run: never a pass, §5. Crawling in own time: earns no tempo. A lucky clean run: "Holds" needs a second one on another day |
| Held back wrongly (16) | none: no gate is added |
| Numbers (17) | §1.4, 80 ms, 7 days, 80 % are guesses: read from the kept stops (`takeTraces` `stops`) and the two calibration accounts after 4 weeks. 1.2 s, 2 h, 20 % are the app's own numbers |
| Display (18, 19) | drawn at 1371 and 390 px, English and Hebrew |

| Module | Pause strip | Own time | Automatic start | Marks |
|---|---|---|---|---|
| Piece coach, coached chart | yes | yes | yes | yes |
| Key session, by topic, drill list, licks, workout blocks | yes, "Again" only | yes | yes | – |
| Encore, piece variants | yes, "Again" only | – | yes | – |
| Reading at sight | another passage comes, as today | – (the passage would be known) | yes | – |
| Level test, counted round take | unchanged | – | unchanged | – |
| Games, My song, transcribing | unchanged | – | unchanged | – |

**Tests:** `restartBar` (middle, first bar of a part, near the top, repeats); every line of `pauseOffer`; the two keys (alone, held, in a run, in a take, in a countdown, unknown range, a piece that uses the key, the neighbour pair); own time never raises a tempo; no stop lowers one in practice; "Holds" (same day, after a free pass, after 2 h past midnight, slower than the target, two devices, granted to `kept`); a sweep that no screen shows a count of pauses. Simulated players: one who stops everything, one who never stops, one who stays in own time, one who improves.

## 7. Open questions, each with its default
1. **Any key during the countdown.** The approved strip says "Any key: now". A player who tries a note there starts the count-in. Default: it stays. Alternative: only the pedal, Space and touch.
2. **The slip mark** as the two lowest white keys together. Default: yes.
3. **A free pace under the ladder's number** ("about ♩50", the click at ♩61). Default: the click is offered at his pace for that one take, and the ladder keeps its number.
4. **"Holds" at a slower tempo than the target.** Default: no; the same run as "Learned".
5. **Learned by microphone with unsure notes.** Default: yes up to 20 %, as long as the notes that were heard are clean.
