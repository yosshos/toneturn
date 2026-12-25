# SPEC-PIECE-PAUSE v0.3: the pause, the player's own time, and the mark "Holds"

Doc status: draft — what a pause and a finished take offer in the piece coach, the two keys that answer, practice in free time, and the mark "Holds"; pictures and rules approved by the owner, both red-team rounds answered, ready to build, not built (2026-12-24)

Sources: two outside reviews (`docs/research/PIECE-COACH-REVIEW-A-2026-12-24.md`, `-B-`), the owner's decisions of 2026-12-24, the red team's two rounds. Drawings: `#/dev/pausemock?s=<state>`. **Nothing here is built.** Numbers marked **guess** are read again from real use after 4 weeks (§8).

**The principle.** The coach leads. A pause hands the run to the player: from then on the coach changes no bars and no tempo, it only offers. It stays firm in one thing, the record: a stopped try never passes, a test is a test.

**Decided by the owner:** one key rule everywhere (§2) · a pause never lowers the tempo, and after three stops in one place the tempo does not rise either until a clean take is finished (§3) · a slipped fingering is the two lowest white keys together (§2.4) · "Holds" only at the target tempo (§6).
**Not in this spec:** the tempo ladder's steps, the pass shares, the level tests.

## 1. The strip

### 1.1 The two buttons
| State | Left = lowest key = the coach's offer | Right = highest key = his own way |
|---|---|---|
| Pause, a break in the middle | **Bar 17 and the way into it** | Again from bar 13; beside it, quieter: From the top |
| Pause, a break near the top | **Bar 3 and the way into it** | Again from the top (one button) |
| Pause, no offer (§1.4) | – | **Again from bar 13** |
| Countdown after a take | the next card; it starts by itself | In my own time |
| Waiting, automatic start off | **Bars 16–17, ♩61** | In my own time |
| After a take in his own time | With the click, ♩61 | **Again, in my own time** |
| After a whole run that was not clean | **Bar 17 and the way into it** | The whole piece again |
| After the coach's detour, clean | – | **My run, from bar 13** |
| The workout's part is over (§5) | **On with the workout** | Again from bar 13 |

Bold = the filled button. **A side never changes its meaning; only the fill moves.** The pair keeps its physical places in Hebrew too, because a keyboard does not mirror. A button that stands alone keeps its own side. On a phone the pair stands side by side, never one over the other.

### 1.2 "Again" starts at a phrase (`restartBar`)
- **Where:** the nearest phrase start at least one full bar before the bar of the break. A break in the first bar of a phrase starts from the phrase before it, because the way in is what broke.
- **The bar of the break:** the bar of the last error before the stop; with no error, the bar he stopped in.
- **A phrase start:** the bar after a written slur's end (`plan.phraseEnds`), a section's first bar, else the first bar of the coach's own part (`segment()`, about 4 bars). Only 11 of the 361 piano pieces have slurs that give phrases, so the button names a bar and never says "phrase".
- **Inside the task, in playing order.** The search never leaves the bars of the take he paused: a take of bars 9–16 goes back to bar 9 at most, and then there is one button. Written repeats are played out in order.
- **A repeat is named.** Where the printed bar comes twice in the piece as played: "Again from bar 13, 2nd time" (`repeatLabel`).
- **What the new run is:** evidence for its own bars only. It never raises the whole run's tempo, never counts in the whole run's clean takes in a row, never gives "Learned" or "Holds". When it reaches the end clean, the offer is "From the top".
- **From a challenge** it starts at the base tempo (`bps.chal.base`), and it is no challenge.
- **A drill** has no phrases: its one button is "Again".

### 1.3 A fact about the piece
No count of pauses, anywhere. One line at most: "Furthest: bar 21", from the second pause of a visit on, and only when it is further than this stop. A better fact takes its place ("The slips are in the left hand").

### 1.4 Which offer (`pauseOffer`, one pure function)
The first line that fits. All numbers are guesses.

| When | Offer |
|---|---|
| No error before the stop, or the last two tries each went further with no more errors | none: his own button is filled |
| At least 2 errors, 4 in 5 of them in one hand (stage 2) | that hand alone, on those bars |
| This bar stopped him before in this visit, or holds most of this try's errors | the bar and the way into it |
| Stops in 3 different bars, each with no more errors than the pass allows | play to the end, through the mistake |
| Errors in 3 bars or more | a little slower: one step of today's own-tempo control. The ladder's number stays |

### 1.5 Nothing is lost
- **The marks stay on the score on a pause, in every module.** Today a pause clears them (`clearMarksNow`). "Clear marks" stays as the one way to clear.
- **A reload brings the same strip back.** A small record on the device: what was played, the task's bars, the restart bar, his tempo, the marks, the time. It is good for 2 h, one session, and goes when a take starts.

### 1.6 The automatic start can be off
- One quiet word on the strip while it waits: "Automatic start: off". Pause during the countdown opens the same strip with "Automatic start: on" and the coach's card filled, so Space twice is a pause and then on with it. The ordinary strip gains nothing.
- One synced setting (`autoStart`, on by default), read by the one loop between takes (`piece/between.ts`, `useHandsFree`). A rest question, a level test and a promotion round are unchanged.

## 2. The keys

### 2.1 One table
"Free" = he may play it, and it starts nothing. Lowest and highest: with a learned range (§2.3).

| State | Lowest key | Highest key | Any other key | Pedal | Space |
|---|---|---|---|---|---|
| A take, a count-in | music | music | music | music | Pause |
| A take in his own time | music | music | music | music | Pause |
| A take that is ready, or was not heard | starts it | starts it | starts it, as today | free, as today | starts it, as today |
| The brief before an untimed pass | starts it | starts it | starts it, and is its first note, as today | free, as today | starts it, as today |
| A first meeting, a reading look | free | free | free | starts it, as today | as today: only on the Start button |
| Countdown after a take | start now | In my own time | start now | start now | Pause |
| Paused, and every other strip that stands | the left button | the right button | free | free | the filled button |
| "Fingering OK?" (its 3 s) | no | yes | closes the question, as today | a tap: yes, as today | yes, as today |
| "Which hand?" | left | right | free, as today | free, as today | free, as today |
| A rest question | as today | as today | as today | as today | as today |
| Level test, counted round take | as today | as today | as today | as today | as today |

- **Space and Enter are one:** on a strip that stands, both press the filled button. While something runs or counts down, Space pauses, in drills too (today it starts the next take there).
- **A press the strip has taken goes nowhere else.** Today every listener gets every note, and a wait pass already listens during the countdown: the highest key would open "In my own time" and be its first wrong note. The strip therefore listens first and claims the press and its release; `WaitMode` and every other listener skip a claimed press. A key that starts a wait pass from the countdown stays its first note, as today.
- **No learned range, or no keyboard on MIDI:** no marks, and no key answers for the two buttons. Any key still starts the coach's take in the countdown.
- **Without key answers** the instrument's own start signal (§6b) starts the coach's take on a waiting strip, as today. On a pause it does not. A microphone never starts anything.
- **Reading at sight:** the right button is "Next passage".
- **A piece that uses the end key itself:** that button has no mark and answers to touch only.

### 2.2 When a press counts
- **On a strip that stands, 1.2 s of quiet come before every press of an end key,** not only after the take: nothing held, and no key pressed or let go in that time. `GoOnGate` cannot be used as it is: once its quiet has passed it goes on saying yes until a key is let go, so the second note of a slow scale would count. `twoKeys` starts its quiet again at every press and every release.
- **The button lights as the key goes down and acts when it comes up.** It must be a short press (up to 0.6 s, guess), with no other key from its start to its end. Another key puts the light out and nothing happens. So neither a legato nor a detached scale to the top of the keyboard presses anything.
- **In the countdown,** after the tail of the take (as today), the highest key and all others act at once; the lowest key and its white neighbour wait as in §2.4.
- **The marks:** a small keyboard with its end key filled, and the words "Lowest key" / "Highest key". They name themselves. The countdown card says "Other keys: now". On a phone it says only "Starts by itself."

### 2.3 Which keys are the end keys
- **Never assumed.** With no learned range there are no marks and no answers.
- **The question** stands on a waiting strip with a MIDI keyboard whose range is not known, in the place of the fact line: "To use the piano here, press your highest key, then your lowest." The buttons work by touch meanwhile. Unanswered, it goes with the strip and does not come back by itself for that keyboard; Settings keeps its button.
- **Always the pair twice:** highest, lowest, then "Once more", highest, lowest. Each press alone, as in §2.2, and both times the same two keys, at least 24 half steps apart (guess). Someone practicing on the pause would otherwise teach it a wrong range. Settings, which takes any two presses today, uses the same steps.
- **Rejected** when any note already heard from that keyboard since the app opened lies outside the pair.
- **Dropped at once** when a note outside a stored range arrives, or the octave shift changes. The marks go, and the keyboard is a new one again: the question comes on the next waiting strip.
- **Stored by the keyboard that sent the note.** Today the range is saved and read under the chosen device or the first in the list (`FingerCoachCard.tsx`, `Drills.tsx`), which is wrong with two keyboards, and a note does not carry its device. `midi.ts` knows the name where it binds each input and will hand it on; there it also keeps the lowest and highest note heard from each.
- The same exact end keys answer "Fingering OK?" and "Which hand?". The wider zones (`answerZones`, up to 5 keys in) go.

### 2.4 "Fingering slipped" = the two lowest white keys together
- It replaces the double press of the lowest key (`slipMarkAt`, the words `BRIEF.slipMark`, `BRIEF.retrain`).
- **A press on either of the two waits** until its release or 80 ms (guess), whichever is first. The other one inside that time makes the pair, in either order, and **the pair wins**, in the countdown too.
- **The lowest alone** is then the lowest key. **The neighbour alone** does nothing until the time is over; after it, it is any other key: free on a pause, start now in the countdown.
- The pair means something only where a fingering can be marked today; elsewhere it does nothing.

## 3. Three stops in one place: the tempo rests
This replaces "three stops after errors = one take that was not clean" in practice (owner 2026-12-24).

- **A stop never lowers a tempo.** It is kept, it breaks a run of clean takes, and it is counted for its place.
- **A place is two neighbouring written bars at most.** Three stops are in one place when their bars lie within one written bar of each other, wherever the tries began: 17, 18, 17 is one place; 17, 18, 19 is not. The first and the second time through a repeat are the same bar.
- **In a row:** each stop within 2 h of the one before (`STOPS_GAP_MS`, the session gap the count uses today). A take played to its end over the place starts the count again, clean or not, as today.
- **At the third stop** every ask of the coach over bars that touch the place is capped: the whole run, a wider run, a bigger step. A challenge over it is not served.
- **The cap** is the highest tempo the coach asked at those three stops (for a challenge its base tempo). His own + and − stay his: the cap binds the coach, not him.
- **Released only by** a clean take, with the click, played from its start to its end, that holds the whole place, at the cap or faster. It has no other end: not a new day, not a new session. His run from bar 13 counts. A take in his own time, one hand alone or a stopped take does not.
- **One pure place, `engine/tempo/stopCap.ts`,** for pieces and drills. It reads the stops and the takes after them, so there is no second state that could disagree.
- **Stored with what it belongs to.** A piece: `plan.stops` (today `at`, `from`, `to`, the last 20) gains the bar and the asked tempo. A drill: the same list on its item. Stops that hold a live cap, or belong to a count that is still open, are never trimmed. Two devices join their lists by time.
- **Reading at sight** has no bar that comes back. Its place is the exercise at its tempo step, as `countKey` has it today, and its stops stand in the item's own list. The device's separate count (`storage/stopCounts.ts`) goes with step 6 of §9.
- **Takes with no plan and no item** (drum games, Groove off, the rule steps, the loop on a few bars, the fingering run, piece variants): the stop is kept and nothing more. They have no tempo that climbs by the coach.

**Where a piece's tempo is written,** and what the cap does there:

| Place | Cap |
|---|---|
| `balanced.ts` `taskOf`: every take of the scheduler, and the spoken line that announces it | **yes** |
| `coach.ts` `nextTask`: the review run of a learned piece, and the new "Holds" run | no: their tempo is what they test |
| `stages.ts` `memoryTask`: from memory, at the target, at his own wish | no |
| `stages.ts` `unmetFirst`: the untimed stages | no click, nothing to cap |
| `balanced.ts` `pieceOwnTask`: his own tempo | no |

The challenge has to be held back inside the scheduler: a task whose challenge was only removed no longer matches the scheduler's take and would count as evidence alone. Drills clamp in two places today for a fingering stop (`clampToStop`), and the coach run has a tempo of its own; all three read `stopCap` in step 6.

In a level test and a counted round take nothing changes: a stop after errors is a try.

## 4. In my own time
- **Where:** the right button in the countdown and on a waiting strip; a quiet word on a pause and after a whole run.
- **The take:** no click, no moving line, the place waits for him. The bars are those of the take before it; on a pause, those of the offer.
- **Judged:** the notes, the stops and his own pace (`WaitJudge`, `freeTempo`). Never his evenness.
- **Its result:** "2 of 9 notes wrong · about ♩70 · a stop before bar 17". "Again, in my own time" is the filled button, also after two clean ones. The click beside it stands at the ladder's number, or at his pace when that is slower: then it is one take at his pace, and the ladder keeps its number.
- **One recording path.** The model exists: a wait pass that is left early (`onPreLeft`) writes its detail row and its minutes and saves the plan as it was. Own time uses that path, for a finished take too.

| Written | Never touched |
|---|---|
| the detail row, the practice minutes, the marks on the score, "last played" (§6.3) | the reading stages (`recordPre`), the flow, the ladder, a bar's first tempo (`freeStartBpm`), a pass, the three-stops cap |

In a drill it goes beside the item's own free stage (`withStageTake`), never through it.

## 5. Inside a workout
- **A waiting strip, a pause and a take in his own time hold the part** (`holdTake`). Today only a running take and the spoken line do, so the workout would leave in the middle of his choice.
- **Waiting is not practice time:** the clock rests, as on a pause.
- **When the part's time is up** the strip says "This part's time is up. Your run can still finish." The left button becomes "On with the workout", filled. The right button stays his: that one run may finish, and after it only "On with the workout" is offered.
- Nothing hands over by itself while a strip stands. The countdown keeps today's way: the last take's line, then the next part.

## 6. Two marks: Learned and Holds

### 6.1 What they mean
- **Learned:** as today. One clean run of the whole piece at the target. The celebration and the credit.
- **Holds / מחזיקה:** the piece is learned, **and** one more clean whole run, whatever asked for it
  - on a later local day than the day it was learned,
  - with at least 8 h since the piece was last played (`MEMORY_COLD_H`, the app's own number), so playing past midnight does not give it,
  - at the target the piece was learned at or faster, also when the target was changed since.
- It gives no credit and no level. Not through `isColdAt`: that returns the stored 2 h flag and knows no day, so an afternoon run after a morning one would have passed.

### 6.2 The run
- **One check, `holdsRun`:** the check of "Learned" (clean, one continuous run, no weak part, the music gate), lifted out of `recordRep` so both read one function, and the three conditions of §6.1.
- **Any whole run that meets it gives the mark:** a review, the ornaments, the touch, a challenge, his own faster tempo, from memory. It is asked before `recordRep` parts into its kinds, because the review leaves early there, and in `take.ts` for a memory run, which never reaches `recordRep`.
- **A kind of its own, `holds`,** for the run the offer starts. Today a learned piece has only `review`, which moves the review plan at every run and is left out of the whole-run check.
- **Its tempo:** the target the piece was learned at, or today's when that is higher.
- **The result is logged** with its kind. Clean: the mark. Not clean: nothing changes and nothing is said about the mark, and no reader takes it for a miss (as a missed challenge). The review plan (`maint`) is not touched either way.
- **A review due the same day:** one run serves both when both ask the same tempo. The review plan moves as it does today, and a clean run also gives the mark. When he has lowered the target since, the "Holds" run comes alone and the review stays due for another day.

### 6.3 Last played
- **One function, `touchPiece(piece, at)`,** called by every module that plays the piece: a timed take, a free pass, own time, one hand, one bar, a challenge, a stopped take, a variant, the ornaments, memory, a teacher's section, and a library excerpt in reading.
- **A few notes do not count.** A start left before 8 played keys (guess) is no play, and it does not spend the day's chance.
- **The chance is fixed as the run begins,** from "last played" before it. Listening does not count.
- **Two devices:** "last played" joins as the latest, "Holds" as the earliest. Both need their own line in the merge, because today the plan that went further wins whole.

### 6.4 The offer
"Clean once more, and it holds", on Today and on the piece's page, when the chance is open. One piece at a time, the most recently learned first. "Not now" rests it 7 days (guess). It does not wait for "Keep it in my repertoire". Nothing anywhere says that a piece is not checked.

### 6.5 What it replaces
- The words "Kept" / "נשמרת" and the pill "Refresh" / "לרענון", which today takes the place of "Learned" on the row. `kept` and `refresh` stay as ids for the teacher's snapshot; the Today card for an old piece stays, and the mark stays with it.
- **Migration by the same rule, never by the old word.** The kept takes are read once: a run that meets §6.1 gives "Holds" with its own local day. An old "Kept" without one shows "Learned". No level and no credit moves.
- **Stored:** `rep.holds` = the local day and the time; the target and local day of "Learned" beside it, written as it is earned. **Pieces learned before:** the day comes from the first learning run in the log (`RepLog.full`). Their target then cannot be read back, because a changed target moves the shares in the log with it (`retarget`), so today's target stands for it.

| Place | Learned | Holds |
|---|---|---|
| Repertoire row, My pieces | the ringed check, "Learned" | a check in two rings, "Holds" |
| The piece's page | the date, and the offer in the same card | "Holds · ♩112 · 24 Dec", under it "Learned 22 Dec" |
| Today | the offer card | the old-piece card |

Legend: "Holds: clean again on a later day, before practicing it". "Fully learned" stays a mark of its own.

## 6b. For every instrument
Bass, guitar, drums, singing and theory come onto these engines next. So:

**Written once, for all:** the strip and its two sides, `pauseOffer`, the stop cap, the recording path of own time, the reload record, the workout hold, the automatic start, `touchPiece`, "Learned" and "Holds". A course with no pieces yet simply has nothing that can hold. Theory and ear questions have no takes, so no strip comes up there.

**Declared by the instrument,** in the registry (`INSTRUMENT_DEFS`) and, for pieces, in its adapter (`PieceInstrument`):

| Property | Keyboards | Strings on a neck | Kit | Voice, winds |
|---|---|---|---|---|
| `endKeys`: two keys that answer | yes | no | no | no |
| `startSignal`, on MIDI: what starts the coach's take on a waiting strip | the end keys; the pedal while the range is unknown | a note, the pedal | a pad, the pedal | none |
| by microphone | none | none | none | none |
| `ownTime`: how a free take is followed | waits for each note (`waitMode`, exists) | by a free take that listens (`RubatoTake`); a guitar piece has none yet, so the word is not shown | none yet | none yet |
| `hands` (exists): one part alone is a hand | yes | no: melody or bass | no | no |

- **Nothing in the shared code may branch on an instrument's name.** Today the strip's input is worked out from the kind of drill in `Drills.tsx` and from `twoHandsOn` in `Pieces.tsx`; both read `startSignal` from here on.
- A test fails when a new file of this spec, the strip or the loop between takes holds an instrument's id. `Pieces.tsx` has some of its own from before, in its words; this work adds none.
- A new instrument fills its row, and the strip works.

## 7. Stage 2
| | What | The rule | Reused |
|---|---|---|---|
| 6 | **One hand alone** when the errors sit in one hand | an offer, never a step he must pass. Same bars, same tempo, the other hand grey. One clean take, then both hands. Never evidence for the two hands' tempo | the grey hand (`along`) |
| 7 | **To the end**, once every part is open | stopping is the only failure. No marks while he plays, the errors after. It never lowers a tempo. A run that is clean by today's rule counts as it always does | `continuityOf` |
| 8 | **Hear my run** | a quiet word after a whole run: the kept notes, or the recorded sound. The score follows, no marks, no verdict | My recordings (`getTake`, `unpackNotes`, `getTakeAudio`) |
| 9 | **One bar at the target tempo** | when the bar holds at 80 % of the target (guess) and breaks above it. A challenge take: a miss costs nothing. Not while the bar is capped (§3) | `Task.bps.chal`, `chalWindows` |
| 10 | **Microphone: an unsure note is no error** | an attack was heard and its pitch was not clear: the note leaves the count on both sides and stays black. Over 20 % unsure (`MAX_UNSURE`), the take does not count and lowers nothing | `pianoMic.ts` gains the third answer |

A few notes instead of a bar (9) needs tasks measured in beats; today they are whole bars. First version: one bar with one beat of lead-in.

## 8. The simulation to run before the build is merged
There is no measurement of this rule yet. The numbers in v0.1 were of an app that did not see stops at all, not of an app without the three-stops rule, so they are taken out. `tests/stoppedTakesSim.test.ts` runs again on the real engines, pieces and drills, tempo asked against the player's own speed:

| Player | Rule | Must hold |
|---|---|---|
| stops bad takes | break only | the size of the problem |
| stops bad takes | break, and no rise after three (§3) | his tempo does not run away from that of the player who plays out: no more than one tempo step over it (guess) |
| stops at bar 17, 18, 17, 18 in turn | §3 | the cap comes at the third stop, and stays until a clean take holds both bars |
| always restarts from bar 13 | §3 | the whole run's tempo does not rise from it; the bars before 13 are still visited |
| stops only challenges | §3 | the base tempo is neither raised nor lowered by it |
| plays out, never stops | §3 | the same as today, take for take |
| one accident in five | §3 | the same as today, within the noise |

If the second line fails, the build stops and the numbers go to the owner.

## 9. Build order
Each step is a release of its own. Tests in UTC and local time.

| | Step | The learner sees | Tests |
|---|---|---|---|
| 1 | Data: `touchPiece`, the local day and target of "Learned", bar and tempo on `stops`, the merges, the input's name on a MIDI note, the declared properties of §6b | nothing | merges both ways, twice the same; every module that plays a piece calls `touchPiece` (a sweep) |
| 2 | Pure rules: `restartBar`, `pauseOffer`, `stopCap`, `twoKeys`; the simulation of §8 | nothing | each rule's edges; pair landing at 5, 40 and 79 ms in both orders, 81 ms is no pair; a legato and a detached scale to the top, fast and slow; the cap at bars 17, 18, 17 and none at 17, 18, 19 |
| 3 | The pause strip in the piece coach by touch and Space, the cap on and the old count off **for the piece coach only** (its host says so; the drills keep theirs), marks kept, the reload record, the workout hold | the strip | the played run (`stops.play.ts`): pause, again from bar 13, reload, the part's time up |
| 4 | In my own time, pieces then drills | the third choice | plan, flow and item equal before and after, but for minutes and "last played" |
| 5 | The two keys, the claimed press, the range question, the new slip mark, the automatic start | the key marks | every cell of §2.1; the highest key before a wait pass is no wrong note; two keyboards; a range taught by practicing is refused; a note outside drops it; a level test unchanged |
| 6 | The strip in drills, licks, Encore, workout parts, coached charts, the other instruments. In the same release: the stops on the drill's item, their cap, reading's count on its item, and the old count deleted | the same strip everywhere | a sweep: no screen has an own pause bar or shows a count of pauses; no instrument's name in the shared files; the simulation again, drills |
| 7 | Holds | the mark and its offer | §6 case by case: same day, 7 h 59, past midnight, a free pass before it, a few notes before it, a changed target up and down, a review the same day, a whole run of every kind, a miss, two devices, an old "Kept" |
| 8–11 | Stage 2, one by one: microphone, one hand, to the end with hear my run, one bar | each | its own rule; no tempo or pass moves where §7 says so |

**Deleted on the way:** step 3 the Resume / End session bars, the "Again" at the top of a paused screen, the piece coach's held take; step 5 the double press and the wide zones; step 6 `STOPS_AS_ONE`, `storage/stopCounts.ts`, the held take in `useStops.ts`, and the tests that pin them (`stoppedTakesGuard`, `stoppedTakes`); step 7 the words Kept and Refresh.
**Specs amended as each step ships:** SPEC-STOPPED-TAKES (rule 4), SPEC-FINGERING §3.4, §8.3, §14.3, SPEC-REPERTOIRE-READING §2.5, §2.7, SPEC-PIECE §2 (maintenance), SPEC-WORKOUT §5.

## 10. Completeness (the spec-check list)
| | |
|---|---|
| Step 0 | no threshold is tuned. One rule is replaced on the owner's word (§3), proved by §8 before it merges |
| Evidence and pass (1–6) | unchanged. Own time, one hand, to the end and one bar add no way to pass |
| Courses (7) | piano first; the others by their declared properties (§6b) |
| Input (9) | MIDI: all. Microphone: by touch. None: own time needs a keyboard, so the word is not shown |
| Day 1 (10) | no fact line; the range question comes on the first waiting strip, never before a take |
| Returner (11) | "Learned" and "Holds" stand; the Today card offers one run |
| Gaming (15) | pausing before the end of a bad run never passes, and after three it no longer rises. Crawling in own time earns nothing. "Holds" needs another day |
| Held back wrongly (16) | the cap is on the spans of one place only, and one clean take lifts it |
| Display (18, 19) | drawn at 1371 and 390 px, English and Hebrew |

| Module | Pause strip | Own time | Automatic start |
|---|---|---|---|
| Piece coach, coached chart | yes | yes | yes |
| Key session, by topic, drill list, licks, workout parts | yes, "Again" only | yes | yes |
| Encore, piece variants | yes, "Again" only | – | yes |
| Reading at sight | "Next passage" | – (the passage would be known) | yes |
| Level test, counted round take, games, My song, transcribing | unchanged | – | unchanged |

**Changed since v0.2:** the old count leaves in two steps; a place is two neighbouring bars; the range is always taught twice and dropped at the first note outside it; quiet before every end key; four more rows in the key table and the claimed press; Space is Enter; any whole run can give "Holds", at the tempo it was learned at; every place that writes a piece's tempo; one section for all instruments.
