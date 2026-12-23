# FOCUS-SURVEY: one declared focus, one rule (read-only survey of `strip-merge`, 2026-12-23)

Scope: every drill family of the catalogue (piano `catalog()`, guitar / bass / drums `guitarCatalog()`), generated for 3 keys per item (13,377 piano + 11,594 other drills, 0 generator failures), plus the 122 licks, plus the graders by reading. Scratch scripts and raw data: `C:/Users/user/AppData/Local/Temp/claude/c436aed9916024df/1ae6787b-625b-4c24-a728-8edb4c92da83/scratchpad/focus/` (`tree/tests/focusScan*.test.ts`, `scan*.json`, `licks.json`, `table.js`). Nothing in the repo was changed.

## 0. The symptom, and what the code actually does today

Symptom: an exercise can be about a few notes that are a small share of all its notes; miss them, keep 95 % of the rest, and the take is "clean".

Finding that changes the framing: **the code once had a lock for exactly this, and SPEC-TAKE-VERDICT §2 ("no second lock") deliberately turned it into a line.**
- `src/engine/drills/analyze.ts:1253-1256` says so in a comment: "a note error is counted in the accuracy and nowhere else. What names one more closely (a voice that did not move, a chord tone missed on a beat, the section, the register, the switch) waits here: it may be the line of a take whose notes are not clean, never a measure of its own."
- The switch measure (`switchMeasure.ts` `switchFactors`, sev 1.4 for any missed switch, 2 under 75 %) is still computed, but `analyze.ts:1606` pushes `switch-miss` / `change-miss` into `noteLines` (a line only) and only `switch-wait` into `F` (the factors that set `worst`). `verdictOf` (`verdict/bar.ts:64-72`) reads `worst` from `F` only. So a missed tell is just one error among the 5 % allowed.
- Measured size of the hole on `k-switch` (generated, `scan2.json`): `sw-pair` median 256 notes, 14 tell notes, 12 errors allowed: 12 of the 14 tells can be missed and the take is clean. `sw-updown` 64 notes, 7 tells, 3 allowed. `sw-cycle` 192 notes, 11 tells, 9 allowed. `sw-par` 192 notes, 10 tells, 9 allowed. (Tell = 5-11 % of the notes; tell + bar note + note after = 14-33 %.) The owner's "1 in 40" case is the same hole at a shorter length.
- The same demotion happened to: borrowed-voice and return (`analyze.ts:1432`, `vox`/`ret`), chord tones missed on beats (`:1447`), by section (`:1508`), register of 3rd/7th (`:1548`). All five are focus facts that were turned into lines. So the design below is mostly **re-attaching facts that already exist**, through one bounded rule, not a new mechanism.

## 1. Inventory (what the data says)

Existing per-note carriers of a focus (`ExpNote`, `drills/types.ts:264-377`): `sw` {j, role bar|tell|tell2} (switch), `chordTone`, `vox` / `ret` / `hold` (borrowing), `land` (free landing), `accent`, `ghost`, `dyn`, `dbl`, `grace` / `graces`, `swing`, `stac` / `slur` / `sub`, `dynMark` / `hair`, `spell`, `technique`, `string`/`fret`, `voice`. Drill-level: `switches`, `chords`/`chordSets`, `goal.chordTonesOnBeats`, `goal.holds`, `goal.graces`, `goal.pairVoicing`, `goal.vl`, `goal.ct`, `goal.rbr`, `goal.improv`, `goal.stage`, `goal.drum.*`.

What is NOT carried today (a detector must derive it from the notes + spec): the characteristic degree of a mode, the new accidentals after a key change, the added / altered / borrowed tone against the home key or chord scale, an enclosure target, a shift or thumb crossing as an event (only `finger` exists: crossing = finger 1 after >=3 ascending: 10-25 % of notes in `scales`, `control`, `advanced` at 98 %).

Measured shares (median per family, `scan.json` / `scan2.json`; full table in section 6):
- `k-switch`: tell 5-11 %, bar + tell + tell2 14-33 %, n 64-768 (`sw-degree`: n 15, no switch).
- `k-sharm`: `ret` 17 %, `hold` 42 %, n ~80. `harris`: chord tones 56 %, n ~29. `k-bebop`: chord tone 52 %, n ~93.
- `k-modes` / `k-mmhm`: n 105 / 210; characteristic degree = 1 of 7 (14 %) by formula (not generated: the detector does not exist yet).
- accidentals vs key signature (crude proxy for "altered / borrowed"): 10-35 % on the harmony and jazz families, 0-9 % on technique families. Never under 5 % at a typical length, except long drills.
- licks (122, `licks.json`): median 17 notes (under 20: no error is allowed at all, so the 95 % already covers them); only 25 reach 20 notes. Tension 22 %, chromatic 6 % of notes.
- By length: errors allowed = floor(0.05 n): n<20 none, 20-39 one, 40-59 two. Families whose median length is under 20 (`k-ear`, `k-vl`, `k-rbr`, `g-lead`, `b-keys`, `b-first`, `b-ear`, `g-arps`, `b-cadlib`) are inert for any focus rule by arithmetic.

## 2. Classes

(a) focus needed / (b) 95 % already covers it / (c) not about right notes, has its own measure / (d) unclear, owner.

Counts: **families 180: a 39, b 65, c 60, d 16. Kinds (1,205 piano + 1,224 guitar / bass / drums = 2,429): a 454, b 1,276, c 484, d 215.** Classification is by family from the measured carriers and the generator/grader reading; kinds inside one family can differ (noted in the table where known). Not classified by reading each generator: the class-b and class-c assignments of the guitar / bass / drums families are judged from carriers and graders, not from every generator body.

Summary of (a): `k-switch`; `k-modes`, `k-mmhm`; the three `*-keys` families; `k-sharm`; the Harris / diminished family; the chord-tones-on-beats families (bebop, vocab, Harris lines, fast lines, the context, gig, walking and tune families on piano, guitar and bass); `k-indep` (held voice). (d): the colour families (`k-reharm`, `k-mediant`, `k-ctone`, `k-dimcol`, `k-theory`, the triad pairs, `g-color`), `k-rbr` (the unit is a decision, SPEC §5), the by-ear families.

## 3. Existing special cases that are this same idea

| Where | What | Fold in? | Reason |
|---|---|---|---|
| `verdict/bar.ts:56,68` `VerdictIn.faults` | "what the exercise asks beside the notes": keeps from clean, not from almost | YES: it is the channel the rule uses | one number in, no new verdict code |
| `analyze.ts:1630` (and `:1645`) strict grace: `verdict === 'clean' -> 'almost'` after `verdictOf` | a grace note left out | FOLD (kind `grace`) | a second place deciding a verdict; the grace notes are already data (`ExpNote.graces`, `goal.graces`) |
| `rubato.ts:246` `faults: graceMiss>0 && strict` | same, free time | FOLD | same |
| `analyze.ts:1624` / `voiceLeadAnalyze.ts:213` `faults: hesitations` | stops in the take | STAY | flow / timing, not notes (class c) |
| `rbrDrills.ts:379` `faults: gr.seq` | a rule about the whole row of decisions | STAY (owner, class d) | unit is a decision; not a note set |
| `analyze.ts:1432` borrowed voice / return (`vox`,`ret`) | line only | FOLD (kind `borrowed`, `return`) | the facts are on the notes already |
| `analyze.ts:1447` chord tones on beats (`goal.chordTonesOnBeats`, computed `:1164-1187`) | line only | FOLD (kind `target`) | same facts; the set it computes is the focus set |
| `analyze.ts:1606` + `switchMeasure.ts` `switchFactors` | switch-miss / change-miss | FOLD the lock (kind `tell`); STAY the named misses (`switchMissLine`: repeat, restart, turn, late, early, stayed, no-ct) | the lines are richer than a generic line and are the "words"; the lock is the generic rule |
| `analyze.ts:1559` `goal.pairVoicing` sev 1.6 in `F` | wrong triad on top / wrong bottom note = "not" | FOLD, and flag | it is a note-focus second lock that survived (sev 1.6 > 1.5 = "not"), against SPEC §2; becomes at most "almost" (a loosening of future takes only) |
| `analyze.ts:1508` sections; `:1548` register | grouping of misses / a zone | STAY | a report by place / a range zone, not a note identity |
| `analyze.ts:1419` held notes let go (`goal.holds`) | durations | STAY (naming may use `vox`) | a length measure, class c |
| `analyze.ts:1455` voice leading jumpy; `ctFreeAnalyze.ts:134` | motion between chords | STAY | a measure of motion, own limit |
| `analyze.ts:1474`, `:1488`, improv `stageMeasure` checks (`strongCt`, `endsCt`...) | free playing: notes outside chords, rule cards | STAY | no written notes; the `rulesKept` profile |
| `drumAnalyze.ts` `rules[]` (accentPos, ghost, ratio, landing, choke, splash, flam; own verdict `:563`) | per-class rates | STAY for now (class c, "not in this round") | later fold: `ExpNote.ghost` / `accent` / `grace` are already the tags |
| `guitarFree.ts:158` | plain `verdictOf({right})` | nothing to fold | |
| "taught-note", "second-lock remains" | no code by that name found in `src/engine` (grep `taught`, `second lock`) | n/a | the live second lock remnants are the `pairVoicing` line above and the late `verdict` rewrite for graces |
| `piece/judge.ts` | notes first, time second, music layer separate | STAY | pieces: see failure case 7 |
| `piece/chartTake.ts:291` | `verdictOf({right: acc})` | nothing | comping chart takes |

## 4. The design

**Data.** One optional tag on the note: `ExpNote.focus?: FocusKind`, where `FocusKind = 'tell' | 'tone' | 'target' | 'borrowed' | 'return' | 'landing' | 'grace' | 'hold'` (a closed list; new kinds are added only with a detector and a legend entry). A note is a tag, so it survives slicing, stretching, sub-drills and chunks the way `ExpNote.sw` already does (`stretchSwitches`); an index list on the drill would not. It is filled once, in the finishing step of `generate()` (the same place that does `withHarmony` / `withInstruction`), by named detectors run on the notes:
- `D-switch`: from `ExpNote.sw` (`tell`, `tell2`) -> `tell`.
- `D-char`: pitch classes of the mode not in its parent scale (parallel major / natural minor) -> `tone`.
- `D-seg`: pitch classes of segment j not in segment j-1 (key change, scale change, pivot) plus the landing note -> `tone`.
- `D-out`: pitch classes outside the home key or chord scale (borrowed / altered / tension) -> `tone`.
- `D-target`: `goal.chordTonesOnBeats` set (already computed in `analyze.ts:1164`) -> `target`; the enclosure target of a lick likewise.
- `D-voice`: `vox`/`ret` -> `borrowed` / `return`. `D-grace`: notes with `graces` -> `grace`.
A table `FOCUS_OF: Record<FamilyId, { cls: 'a'|'b'|'c'|'d'; why: T2; detectors?: FocusKind[] }>` (one file, `src/engine/verdict/focus.ts`) says which detectors a family runs; classes b, c, d need a reason string. Nothing is typed per item.

**The one rule** (one function `focusFault(per, errors)` in `verdict/focus.ts`, read in the single place that builds `VerdictIn`):
- F = the tagged written notes of the take. f = the errors of the take (kinds replaced, missing, time, corrected: all that have a note index `i`; "added" has none) whose note is tagged.
- allowed = `errorsAllowed(F)`: the same 95 % applied to the focus notes (`floor(0.05 F)`): F under 20: none; 20-39: one.
- If f > allowed: `faults += 1`. It keeps a take from clean and never from almost (existing `verdictOf` behaviour, `bar.ts:68`); never "not" by itself.
- With 1, 2, 3 or 10 focus notes: any miss makes the take "almost" (0 allowed). With 20: one may be missed. F = 0: the rule is off.
- "One error in a short exercise is almost" is untouched: with n<20 any error already gives almost, so the rule is inert there by arithmetic. It only matters when `errorsAllowed(n) >= 1` and the allowed error falls on a focus note.
- A timing error on a focus note is an error with `i` and counts the same (a switch made late is a missed tell). A very soft brush is not an error and does not count.

**Place.** Today each grader assembles `VerdictIn` itself (`analyze.ts:1624`, `rubato.ts:246`, `rbrDrills.ts:379`, `voiceLeadAnalyze.ts:213`, `ctFreeAnalyze.ts:134`, `piece/chartTake.ts:291`). The rule needs `per` + `errors`, which all of them have; add `focus: focusFault(per, errors)` to the common step, and remove the strict-grace rewrite (`analyze.ts:1630`) and the `noteLines` lock remains.

**Words.** One builder `focusSay(list, {name, where, key})` next to `errorsSay` in `verdict/say.ts`: "The B flat of F major was missed, bar 3" / "ה־B♭ של פה מז'ור חסר, תיבה 3". Per kind a small T2 table gives the noun ("the B flat of F major", "the landing on the 3rd", "the voice that returns"); the note name comes from the same `name()` as `errorSay` (written spelling, `ExpNote.spell`); the where from the same `where()`. Several misses: the first, plus "2 of 7"; never a list. In Hebrew the note and the key each go in their own `iso()`; no isolate holds a list. When a take is "almost" only because of the focus, the line is this one, ahead of the generic "x errors, y allowed". The switch family keeps its richer `switchMissLine` as the detail inside the same slot.

**Guard test** (`tests/focusGuard.test.ts`, in the style of `verdictSweep.test.ts`):
1. every family of `catalog()` + `guitarCatalog()` is a key of `FOCUS_OF`; classes b, c, d carry a reason;
2. for every class-a kind and 12 keys (or the keys of its level), F > 0, or the kind lists `emptyOk` with a reason;
3. a class-a kind whose focus share is over 50 % at its typical length fails as "misclassified (b)" (the rule would only repeat the 95 %);
4. no file under `src/engine` or `src/ui` outside `verdict/focus.ts` builds a `faults:` value from note data, and no `noteLines.push` carries a note-error sev (grep, like `verdictSweep`);
5. property: for random takes, the verdict with focus is never better than without, and never "not" when the notes alone are "clean" or "almost";
6. a replay corpus of stored takes (the `perNote` of the stored rows in a fixture) never changes a stored `clean` count read back (see section 5).

**When it should NOT apply:** reading at sight (own 85 % profile), decision units (SPEC §5), improvisation and free comping (no written notes), by-ear takes (no tagged heard notes: inert), the voice / drums / guitar / bass graders until their round, pieces and My song, takes under 20 notes (inert by arithmetic), any drill where the tag share is over 50 %.

No change to stored passes, item ids or the 95 % bar: the rule only turns a future `clean` into `almost`.

## 5. Attacking the design

1. **A beginner held back.** A beginner who plays 97 % of `sw-pair` but misses the tell is told "the B flat of F major was missed" and gets "almost" instead of "clean": the step is the smallest, the tempo is held, not dropped. That is the intended meaning (the switch was never played), but it increases how often "almost" repeats. Answer: run the engine sweep set (`practiceNoStall`, `keySession2.sim`, `notYetAndZeroSweep`, `progressSweep`) before release, because "almost" at the same item repeating is the stall pattern the coach must already break (floor -> untimed). It can never produce "not".
2. **Focus = everything.** A lick of 12 notes all tagged: F = n, allowed(F) = allowed(n): the rule repeats the 95 %; harmless, and guard 3 flags it.
3. **Focus empty in some key.** `sw-degree` has no switch; a pair whose tell would not exist. F = 0: off, never a fault; guard 2 forces a declared `emptyOk`.
4. **By-ear takes.** The heard phrase has no tagged written notes (the answer is graded by the phrase grader): inert. Class d until the owner decides.
5. **Both hands.** Tags are per note with its hand; F counts both hands (a `RL` drill has twice the tells, `n` doubles too; the ratio stays). A tell missed in one hand is one focus error.
6. **Mic input.** Pitch-only errors are the same list; `time` errors do not exist without a clock (`ms` absent), so a late tell by mic is not seen: same as today for every error. Nothing new.
7. **Pieces.** A piece take has hundreds of notes and §2 gives 11 errors in 232 on purpose; techSpans / passageFigures name figures per bar span, not single focus notes. Not applied; the chunk (a few bars) is the way to focus, and its n is small so the 95 % bites.
8. **Repeated focus notes.** Seven tells = seven tagged notes; seven misses are seven errors, as `count.ts` counts them; the line names the first and "N of 7".
9. **Enharmonics.** The count compares pitch (B-flat = A-sharp, owner rule); only the words use the written spelling (`spell`, `noteName(drill, p)`): the line says "B flat" even if the player pressed the same key as A sharp, and it is not an error.
10. **A wrong key that is corrected at once** is one error with `i`: counts if on a focus note (the tell hit late is "corrected").
11. **A stored pass falling.** Stored fields (`cleanBpm`, `stages`, learned pieces, levels) are written at take time from the verdict then; nothing re-derives a verdict from `perNote` on read, except `recount()` (`verdict/take.ts`, used by what a teacher accepts and the guitar's own checks). If `recount` or `piece/accept.ts` later feeds `verdictOf` it must pass the same `focus` or it would disagree; the guard's corpus test covers it. By construction a stored pass cannot fall: the rule has no effect on past takes and never lowers `almost`.
12. **Pass rules are frozen.** The 95 % and the "no pass share of its own" statement of §4 are untouched; the focus rule is data (tags) plus the same 95 % over the tagged notes, so no exercise gets a number of its own.

Effect on existing passes: none retroactively. Future takes of class-a kinds: clean -> almost when a tagged note was an error beyond the focus allowance. The weight of the change: 454 of 2,429 kinds are class a, concentrated in the families named in section 2; `k-switch` is the one with a measured, large hole.

## 6. Complete family table

Columns: family, kinds generated, median notes, class, the focus, where the fact lives or the detector, and carriers measured (cTonB = kinds with `chordTonesOnBeats`; ct = chordTone share; vox/ret/hold = borrowing; sw; ghost; grace).

| family | kinds | n | cls | focus | source | carriers |
|---|---|---|---|---|---|---|
| k-first | 9 | 28 | b | n small, whole exercise is the position / the few notes | — |  |
| scales | 2 | 34 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| arpeggios | 12 | 25 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| cadences | 28 | 24 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| fingers | 17 | 51 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] | grace 1k |
| control | 19 | 42 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile | ct 69%  |
| advanced | 4 | 57 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| harris | 23 | 29 | a | the added / passing tone and chord tones on strong beats | chordTonesOnBeats goal + ExpNote.chordTone (exist); D-out for the added tone | cTonB:19k ct 56%  |
| k-sixdim | 13 | 53 | a | the added / passing tone and chord tones on strong beats | chordTonesOnBeats goal + ExpNote.chordTone (exist); D-out for the added tone |  |
| voicings | 42 | 36 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-reharm | 19 | 32 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| k-theory | 10 | 34 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner | ct 76%  |
| jazz | 11 | 24 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:5k ct 100% grace 1k |
| k-bebop | 11 | 93 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:10k ct 52%  |
| accomp | 38 | 48 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | cTonB:2k ct 76%  |
| k-ear | 30 | 15 | d | by-ear call and answer: phrase graders with partial credit; focus = the contour / the leap, not defined | phraseGrade, harmonyGrade, ear modes |  |
| k-rhythm | 17 | 58 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-vl | 8 | 15 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-keys | 11 | 20 | a | the new key's first accidental(s) and landing after a key change | detector D-seg: pitch classes of segment j not in segment j-1; Drill.chords / key per bar | ct 44%  |
| k-vocab | 5 | 23 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:5k ct 76%  |
| k-indep | 11 | 41 | a | the held voice (hold) against the moving voice | ExpNote.hold (exists); goal.holds | cTonB:1k ct 32% hold 20%  |
| k-sharm | 71 | 80 | a | the borrowed voice note and its return (vox/ret), the held voices | ExpNote.vox/ret/hold (exist) | cTonB:3k ct 52% vox 23k ret 17% hold 42%  |
| k-phrase | 8 | 17 | d | by-ear call and answer: phrase graders with partial credit; focus = the contour / the leap, not defined | phraseGrade, harmonyGrade, ear modes | ct 59%  |
| k-harm | 11 | 25 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-tune | 16 | 108 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| k-solo | 3 | 45 | c | improvisation: rules kept (rulesKept profile), no written notes | improv rule cards, stageMeasure | cTonB:1k ct 100%  |
| k-ctx | 13 | 45 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:10k ct 100%  |
| k-harrisline | 14 | 18 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:10k ct 62%  |
| k-hlfast | 6 | 29 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:6k ct 63%  |
| k-ctone | 7 | 28 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| k-mediant | 7 | 21 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| k-organ | 8 | 40 | c | the pedal / sustain and organ comping: touch measures own it | goal.pedal, goal.holds (exist) | hold 3% grace 1k |
| k-rbr | 51 | 15 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| k-tpair | 13 | 33 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| k-dimcol | 5 | 48 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| k-keylick | 32 | 40 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| k-keyx | 8 | 58 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| k-lh | 12 | 24 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-tex | 30 | 32 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-comp | 11 | 94 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-impro | 7 | 34 | c | improvisation: rules kept (rulesKept profile), no written notes | improv rule cards, stageMeasure |  |
| k-istage | 1 | 0 | c | improvisation: rules kept (rulesKept profile), no written notes | improv rule cards, stageMeasure |  |
| k-read | 15 | 39 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile |  |
| k-pop | 6 | 119 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-brazil | 13 | 117 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-montuno | 14 | 85 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-gospel | 13 | 60 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | grace 1k |
| k-souljazz | 7 | 48 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-nola | 9 | 80 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-odd | 5 | 51 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| k-pedal | 7 | 44 | c | the pedal / sustain and organ comping: touch measures own it | goal.pedal, goal.holds (exist) |  |
| k-classic | 9 | 68 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile | grace 1k |
| k-gig | 6 | 60 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:2k ct 100%  |
| k-modes | 3 | 105 | a | the characteristic degree(s) of the mode vs its parent scale | detector D-char: pitch classes of the scale not in the parallel major/natural minor; from spec.scale |  |
| k-mmhm | 3 | 210 | a | the characteristic degree(s) of the mode vs its parent scale | detector D-char: pitch classes of the scale not in the parallel major/natural minor; from spec.scale |  |
| k-switch | 5 | 192 | a | switch tell + bar + note after (per switch) | ExpNote.sw roles (exists); Drill.switches | sw  |
| k-cadlib | 416 | 21 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-first | 8 | 17 | b | n small, whole exercise is the position / the few notes | — |  |
| g-riff | 5 | 53 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-fretting | 4 | 47 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| g-picking | 16 | 32 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| g-legato | 10 | 32 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| g-scales | 15 | 33 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| g-arps | 8 | 15 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] | ct 100%  |
| g-chords | 7 | 26 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-rhythm | 21 | 84 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-lead | 13 | 12 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-fingerstyle | 7 | 20 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-flamenco | 5 | 140 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-jazz | 15 | 32 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:4k ct 75%  |
| g-jblues | 4 | 72 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:1k ct 100%  |
| g-theory | 7 | 48 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-harris | 27 | 48 | a | the added / passing tone and chord tones on strong beats | chordTonesOnBeats goal + ExpNote.chordTone (exist); D-out for the added tone | cTonB:6k ct 69%  |
| g-harm | 23 | 63 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 52%  |
| g-harrisline | 12 | 22 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:9k ct 62%  |
| g-ctone | 6 | 32 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| g-color | 18 | 20 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| g-tpair | 6 | 33 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner |  |
| g-reading | 4 | 61 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile | cTonB:1k ct 7%  |
| g-ear | 14 | 23 | d | by-ear call and answer: phrase graders with partial credit; focus = the contour / the leap, not defined | phraseGrade, harmonyGrade, ear modes | ct 100%  |
| g-impro | 7 | 24 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:6k ct 100%  |
| g-prog | 8 | 34 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-meter | 7 | 39 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-vl | 3 | 12 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-keys | 11 | 20 | a | the new key's first accidental(s) and landing after a key change | detector D-seg: pitch classes of segment j not in segment j-1; Drill.chords / key per bar | ct 44%  |
| g-cadlib | 152 | 24 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-bebop | 7 | 33 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:7k ct 71%  |
| g-phrase | 8 | 17 | d | by-ear call and answer: phrase graders with partial credit; focus = the contour / the leap, not defined | phraseGrade, harmonyGrade, ear modes | ct 59%  |
| g-cmel | 9 | 30 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 88%  |
| g-tune | 15 | 95 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| g-ctx | 12 | 37 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:9k ct 100%  |
| g-solo | 3 | 28 | c | improvisation: rules kept (rulesKept profile), no written notes | improv rule cards, stageMeasure | cTonB:1k ct 100%  |
| g-gig | 6 | 40 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:2k ct 100%  |
| g-brazil | 11 | 114 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-guajeo | 4 | 35 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-soul | 4 | 484 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| g-speed | 8 | 35 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| g-fusion | 5 | 33 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 3%  |
| g-cmarr | 5 | 150 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 90%  |
| g-solojazz | 4 | 90 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:3k ct 75%  |
| g-hlfast | 6 | 29 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:6k ct 63%  |
| g-bass | 12 | 32 | a | the added / passing tone and chord tones on strong beats | chordTonesOnBeats goal + ExpNote.chordTone (exist); D-out for the added tone | cTonB:2k ct 76%  |
| b-first | 8 | 18 | b | n small, whole exercise is the position / the few notes | — |  |
| b-pluck | 11 | 49 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-time | 10 | 25 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-fret | 7 | 23 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-chord | 17 | 33 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:2k ct 100%  |
| b-ear | 22 | 14 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| b-scale | 6 | 29 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-length | 7 | 25 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-pocket | 8 | 27 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-read | 14 | 33 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile | ct 97%  |
| b-posread | 4 | 32 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile |  |
| b-styles | 2 | 55 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 74%  |
| b-ghost | 6 | 41 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-walk | 19 | 49 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:11k ct 36%  |
| b-impro | 18 | 65 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | ct 26%  |
| b-swing | 6 | 73 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 26%  |
| b-barry | 8 | 39 | a | the added / passing tone and chord tones on strong beats | chordTonesOnBeats goal + ExpNote.chordTone (exist); D-out for the added tone | ct 59%  |
| b-jform | 7 | 81 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 56%  |
| b-latin | 5 | 16 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| b-std | 1 | 65 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 27%  |
| b-keys | 11 | 9 | a | the new key's first accidental(s) and landing after a key change | detector D-seg: pitch classes of segment j not in segment j-1; Drill.chords / key per bar | ct 44%  |
| b-cadlib | 73 | 16 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 25%  |
| b-bebop | 6 | 33 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:6k ct 76%  |
| b-phrase | 8 | 17 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 59%  |
| b-tune | 11 | 66 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:7k ct 65%  |
| b-ctx | 4 | 62 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:4k ct 76%  |
| b-solo | 3 | 16 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | cTonB:1k ct 71%  |
| b-gig | 4 | 17 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:3k ct 100%  |
| b-harrisline | 12 | 18 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:9k ct 62%  |
| b-hlfast | 6 | 29 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:6k ct 63%  |
| b-counter | 10 | 16 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| b-tpair | 5 | 33 | d | the altered / borrowed / substituted tones (colour tones) or the decision per slot | D-out vs the home key or chord-scale; for k-rbr the unit is a decision (SPEC §5) -> owner | ct 100%  |
| b-soul | 5 | 81 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| b-nola | 2 | 17 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 100%  |
| b-legato | 7 | 24 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-ext | 9 | 32 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 50%  |
| b-pick | 10 | 49 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-odd | 8 | 61 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-prog | 8 | 65 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-poly | 7 | 35 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 40%  |
| b-slap | 8 | 47 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it |  |
| b-riff | 5 | 65 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 77%  |
| b-feel | 5 | 25 | b | the focus (guide tones, chord, figure) is most of the notes or the exercise is short | 95 % of the notes covers it | ct 76%  |
| b-up-pos | 1 | 23 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-up-arco | 2 | 24 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-up-scales | 1 | 15 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| b-up-pizz | 2 | 22 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] | ct 100%  |
| b-up-walk | 9 | 49 | a | chord tones on the strong beats (targets); enclosure / approach target | goal.chordTonesOnBeats + ExpNote.chordTone (exist, analyze.ts:1164) | cTonB:4k ct 73%  |
| b-up-read | 5 | 41 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile |  |
| d-first | 8 | 24 | b | n small, whole exercise is the position / the few notes | — |  |
| d-strokes | 8 | 64 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] | ghost 1k  |
| d-rolls | 10 | 64 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| d-diddles | 10 | 64 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] | grace 5k |
| d-time | 9 | 40 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-rock | 9 | 112 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-fills | 9 | 102 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | grace 1k |
| d-read | 11 | 52 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile | ghost 2k  |
| d-funk | 9 | 128 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 7k  |
| d-shuffle | 8 | 120 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 2k  |
| d-indep | 8 | 66 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-mideast | 9 | 42 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 5k  |
| d-feet | 8 | 128 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-ear | 8 | 52 | d | by-ear call and answer: phrase graders with partial credit; focus = the contour / the leap, not defined | phraseGrade, harmonyGrade, ear modes | ghost 1k  |
| d-jazz | 12 | 80 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 7k  |
| d-latin | 7 | 60 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-song | 8 | 270 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 1k  |
| d-prog | 11 | 92 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-count | 5 | 48 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-notation | 5 | 44 | c | dynamics / articulation / reading: own touch or sight measure | touch.ts, goal.marks, sight profile | ghost 1k grace 1k |
| d-form | 5 | 258 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-pas | 15 | 48 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] | grace 9k |
| d-stick | 6 | 64 | c | evenness / fingering / technique: own measure (cv, bumps at thumb crossings, drum rules); the notes are the exercise | goal.evenness; analyze.ts:1287 glitches; drumAnalyze rules[] |  |
| d-synco | 6 | 49 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 2k  |
| d-chapin | 6 | 116 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-linear | 5 | 64 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 4k  |
| d-brush | 4 | 72 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 3k  |
| d-oddtempo | 5 | 115 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] |  |
| d-trade | 5 | 194 | c | drums: own per-class measures (accent, ghost, flam, landing, choke, splash) | drumAnalyze.ts rules[] | ghost 5k  |

Other modules (not in the generated catalogue):
- Licks (`licks.ts`, `lickRungs.ts`): class b for 97/122 (under 20 notes: no error allowed); the 25 long licks: focus = tension / chromatic / landing, 28 % of notes, class a via `D-out` + landing; the lick has `LICK_Q` (ct / sc / tens) per chord, so the detector is a few lines.
- Pieces and chunks (`piece/judge.ts`, `passageFigures.ts`, `techSpans`): class b (chunk) / d (full piece).
- Improvisation stages (`improv/stageMeasure.ts`, checks `strongCt`, `endsCt`, `form`...): class c (rules kept).
- Reading (`k-read`, `g-reading`, `b-read`, `d-read`): class c (own 85 % sight profile, SPEC §5).
- Voice (`voiceGrade.ts`, `sungPitch.ts`, `singLine.ts`, `voice*.ts`) and games: NOT READ in depth (see below).

## 7. Open owner questions

1. Strength: same 95 % over the tagged notes (recommended) vs no focus miss at all. 95 % of F keeps "one rule, no number of its own"; with under 20 focus notes it already means zero.
2. A focus miss gives at most "almost", never "not" (recommended): yes.
3. First round: fold only what already has data (switch tells, borrowed / return, chord tones on beats, grace, pairVoicing) and add the three new detectors (`D-char`, `D-seg`, `D-out`) in a second round (recommended), each with its guard entry.
4. `pairVoicing` (`analyze.ts:1559`) is a surviving "not" lock; fold it to "almost" (recommended) or keep it as an exception.
5. Class d: colour families, `k-rbr` (decision unit), by ear. Recommended: leave off until each has a stated focus; guard keeps them listed.
6. Drums, guitar, bass, voice: same tag later (`ExpNote.ghost`, `accent`, `grace`, `technique` exist) (recommended: next round, not this one: SPEC §5 says "not in this round").
7. Pieces: not applied (recommended); revisit with trouble spots.

## 8. Not covered

- Voice graders, games, My song, transcription, MIDI-file imports: not read in depth. By-ear phrase graders read only at file level.
- Class b / c of the guitar, bass and drums families: from carriers and grader reading, not from each generator body; drum kinds' `offKey` is meaningless (no key) and was ignored.
- `D-char`, `D-seg`, `D-out` shares are estimated (formula or a crude "outside the key signature" count), not produced by a real detector, since none exists.
- 3 keys per item, not 12, for the generated shares; licks computed from the lick data, not from generated drills.
- Piano `catalog()` plus `guitarCatalog()` only: families not reachable from those two (ear levels built elsewhere, mini-lessons, the reading excerpt library) are not counted.
- No run of the real graders on replayed takes; the "12 of 14 tells missed and still clean" is arithmetic on the generated notes and `errorsAllowed`, not a replay.
- No check of what `recount()` / `piece/accept.ts` feed to a verdict.
