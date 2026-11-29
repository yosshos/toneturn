# Review: SPEC-DIAGNOSTIC-FEEDBACK v6, round 6 (2026-11-29)

This is an independent review of the spec alone. It was checked against `redesign-v2` at 0808ad3d (the source files are unmodified in the main checkout). The live DB was queried read-only: `toneturn_week_measure` and `toneturn_class_board` (the 1a version, with `studio`) match the migrations the spec cites.

## Verdict: NOT CLEAN

v6 resolves round 5's S1, S2 and S3 in their main lines, and all 11 minor notes. Three issues remain, each with a small fix:
- **S1:** the D4 ear rule covers pitch cases only. Rhythm, progression, section and drum cases can still void on the very skill an ear drill measures. The family list is also wrong (`d-ear` is not in `EAR_FAMILIES`), and by-ear takes outside ear families are not covered.
- **S2:** the XP-only row still counts as a session, a lesson and a streak day in four server functions. "Is a voids-only day a practice day?" is answered one way locally and the other way on the class board.
- **S3:** void XP is recorded only through `techResult`. Two paths that record their own results (the repertoire branch and Pieces), plus about 15 session-start resets, can drop it, which breaks "no void XP is lost on a rebuild".

---

## Round 5 check

| # | Status |
|---|---|
| S1 | **Fixed in the main line.** `rowCounts` (`cloud.ts:89-95`) passes a `void-xp` row with `total = max(1, min(50, ceil(xp/20)))`, `first_try = 0` and `xp ≤ 20·total` unchanged. Void XP is `stretchXp(1, …)` ≤ 1 per take (`stretch.ts:137-141`), so the 1000-XP ceiling cannot be reached. `'void-xp'` passes the slug check (`20261113…_lesson_ids.sql:6`). `xpOnly` (`progress.ts:43`) and `XP_ONLY_RESULTS` (`stats.ts:371`) are the right registries. `rebuildProgress` (`sync.ts:36`) clears `xpCounted`, so the row's XP comes back, as it does for technique rows. `techResult` keeps `if (!t0) return null` (`App.tsx:2257`). The migration targets are correct: `toneturn_week_measure` (social l.38-46) and the class board's `days` (1a l.415-416). Gaps remain in S2 and S3. |
| S2 | **Partly fixed** (S1 below). The level test's ear section and the channel checks are now all G, and D4 reads the call-site channel (`Drills.tsx:2934`, `:2998`). In ear families only the pitch cases were moved to G. |
| S3 | **Fixed.** R6(i) excludes `stageDone`, `rubatoOnly` (`Drills.tsx:1951`, routed at `:2047`) and `drill.untimed` (`types.ts:477`). The credited tempo comes from `m.bpm`. `analyzeTake` returns the bpm it was given (`analyze.ts:1219`), so on a timed take `m.bpm` is the run-time click tempo, and the `per` conversion (`ladder.ts:61` `wholeBpm`) is right. The `diag-credit-units` example works out: 116 · 1/2 = 58. |
| Minor 1–11 | **All fixed.** `reopen` forces the brief open past `seen` (`taskBrief.ts:72-75` / `TaskBrief.tsx:66-68`), and `noAuto` lives in the gate state and is cleared on `onReady`. The level-test re-offer reopens the brief with `noAuto` (the strand uses its own gate, `Drills.tsx:2900`). `lookedAt` is folded in on `channelOf`'s `pres` branch (`:1755`). 1b sounds the intended cell only. `cellLastTake` reads `lastSoundAt` on zero-take states (`cold.ts:14`). The allow-list includes `types.ts`. "Slower" is judged against the intended item. `retried` is unchanged by a void. The time-up void returns `summary(…)` (`coach.ts:458`). `markSound` never writes `lookedAt`. The per-device cap is accepted. One stale test row is left (minor note 1). |

**The worked numbers re-derive.** For A-5 → A-6, G2 = 0.20 and G3 = 0.43 / 0.31. G5 compares the runner-up 0.466 against D(c\*) = 0.05 − 0.05 (the previous-item prior), which gives 0.47 ≥ 0.15. A-2 → A-3 holds at 0.48 ≥ 0.125. The slot sums are 20 and 12.

**File:line references.** All of these check out: `stages.ts:298-302`, `stages.ts:409`; `keyCoach.ts:657`, `keyCoach.ts:755-765`; `generate.ts:560-563`, `generate.ts:589-605`, `generate.ts:689`, `generate.ts:768`, `generate.ts:807`, `generate.ts:5905-5907`; `DrillTake.tsx:784`, `DrillTake.tsx:857`, `DrillTake.tsx:859`, `DrillTake.tsx:884`, `DrillTake.tsx:1094`, `DrillTake.tsx:1265`; `LickTrainer.tsx:188-194`; `EncoreRun.tsx:107-118`; `Pieces.tsx:292`; `drillMerge.ts:10`, `drillMerge.ts:16-25`, `drillMerge.ts:70`; `keyMatrix.ts:81-85`; `practiceTime.ts:229-234`; `progress.ts:1030-1075`; `coach.ts:320`.

---

## Substantive issues

### S1. D4's ear rule leaves non-pitch cases voidable in ear drills, names the wrong families, and misses by-ear takes outside them

**What D4 says.** In ear families, D4 makes only the pitch-content cases G: `key`, `relative`, `mode`, `scale-type`, `previous-item`, `lick-key`, `sung-*` and `read-*` (l.73-78). Its own test applies to every case, though: a learner who can hear correctly plays what they heard, so D3-1 fails. Several V cases in §4 are exactly what ear drills measure:
- **`subdivision-faster` (V, §4 l.239).** Examples: `b-ear` 5 "Rhythm recall on the E string" and `b-ear` 21 "Hear a metric modulation: play the new beat" (`bass.ts:2787`, `:2806`); `d-ear` 1–2 "Echo a snare rhythm" (`drums.ts:1091-1092`). If the learner hears eighths and plays sixteenths, or hears the new beat and plays it at 2×, that is the hearing error itself. Today it voids.
- **`progression` (V), `cadence-key` (V\*) and `section` (V).** Examples: `b-ear` 12 "Cadences by the bass", 14 "Where am I? Play the next section", 16 "Hear a chorus, play the bridge" and 22 "Rhythm changes … by ear" (`bass.ts:2796-2808`).
- **`drum-voice` (V\*: ride ↔ hat) and `groove` (V\*: same feel).** Examples: `d-ear` 4 "Echo a groove" and 7 "Style by ear" (`drums.ts:1094`, `:1097`).

**The family list is wrong.** D4 lists "k-ear, k-phrase, g-ear, b-ear, d-ear" as `EAR_FAMILIES` (l.73). The real set is `k-ear, k-phrase, g-ear, g-phrase, b-ear, b-phrase` (`channel.ts:12`):
- `d-ear` is **not** in it, and `defaultChannel` gives `d-ear` `page-known`. So a builder who keys on `EAR_FAMILIES` leaves every `d-ear` case outside D4.
- `g-phrase` and `b-phrase` are missing from the spec's list.

**By-ear takes outside those families are not covered:**
- `LickRun` by ear records `ear-fresh` / `ear-known` (`LickTrainer.tsx:187`). On an `ear-known` take, `lick-key`'s "previous rotation key" V\* can void a playback of the lick in the wrong key that the learner heard.
- Coach presentations with `byEar` record `ear-known` for any family (`channelPlan.ts:136`). There, the `key` / `previous-item` voids excuse an ear miss.

**Fix.** Restate D4's ear rule by channel and family, over all content cases:
- **Where it applies:** a take recorded under `ear-fresh` or `ear-known` at its call site, or a take in an ear family (`EAR_FAMILIES` **plus `d-ear`**, named explicitly), or a `show: 'none'` + `listen`/`phrase` drill.
- **The rule there:** every case is G except `hands-*` and `octaves-*`. Rhythm, harmony, section, drum-voice, groove and lick-key (other than the transpose-by-ear source key) are all G.
- **Tests:** add rows to `diag-no-easy-void`: 2× subdivision in `d-ear` 1 and `b-ear` 21; ride ↔ hat in `d-ear` 4; another progression in `b-ear` 12; a previous-rotation-key lick on an `ear-known` `LickRun` take; a previous-key take under a coach `byEar` presentation.

### S2. The XP-only row still counts on the server, and "is a voids-only day a practice day?" has two answers

**Server functions the migration misses.** §5.3 says the `void-xp` row is "never a practice day, a lesson count, a 'good session' or a first-try share". The migration fixes only `toneturn_week_measure` and the class board's `days`. These functions still count it:
- **`toneturn_digest`** (the teacher's / parent's digest, `20261125…_teacher_loop.sql:190-193`). Its `sessions` is `count(*)` of rows, so **every mixed session with a void counts as 2 sessions**. Its `days` counts the row too.
- **The teacher overview's `lessons_done`** (`20261216…_teacher_1a.sql:346-347`), and the friend profile's lesson count (`20261127…_course_levels.sql:97-98`). Each excludes only `placement` / `review` / `weekly-puzzle` / `runs-workshop`, so `void-xp` adds one lesson.
- **`toneturn_streak` and `toneturn_practised_on`** (`20261116…_streak2.sql:41`, `:62`). Both count any row, so a voids-only day is a server streak day, and reminders treat it as practised.

`momentum-bonus` and `challenge-learned` already leak into all of these. The new migration is the place to fix them together.

**The day definition contradicts itself:**
- `recordVoid` writes `stats.days` "as `recordDrillNow` l.1047-1048". That line adds the day whenever `xp > 0` (`progress.ts:1048`). So locally a voids-only day **is** a practice day: `practiceDays` reads `stats.days` (`progress.ts:1521`).
- The server streak agrees with that.
- The migration then removes the same day from the class board's `days`. The teacher would see fewer days than the student's own streak.

**Fix.**
1. Decide one rule. **Recommended: a voids-only day is a practice day** (the learner played, precisely; the owner's rule is "measured practice"). Then keep `void-xp` *in* the class board's `days` and in the streak. Exclude XP-only ids only from **counts of sessions, lessons, minutes and clean**: `toneturn_week_measure`, `toneturn_digest.sessions`, `lessons_done` and the profile's lesson count.
2. If the owner prefers "not a practice day": `recordVoid` must not write `stats.days`, and the migration must also exclude XP-only ids from `toneturn_streak`, `toneturn_practised_on`, `toneturn_digest.days` and the class board's `days`.
3. Either way, fix the §5.3 sentence, extend the migration's function list, and add a `diag-void-sinks` row for the digest's `sessions` and the overview's `lessons_done`.

### S3. Void XP reaches a result only through `techResult`; other paths and the session resets can drop it

**What the spec says.** It records the `VOID_RESULT_ID` row "when `drillSessionVoidXp > 0`", next to `techResult`, and claims "no void XP is clipped or lost on a rebuild". But `recordVoid` has already added the XP to `p.xp` and `xpByDay`. A rebuild recomputes `p.xp` from the results (`sync.ts:36`). So any void XP that never reaches a row is lost from the league and from a rebuilt total.

**Where it can be dropped:**
- **The repertoire branch** of the drills exit (`App.tsx:2565-2576`). It reads `drillSessionXp` and records its own `repResult`, not `techResult`. Voids in repertoire drills would never be flushed.
- **Pieces.** It is a void call site (`Pieces.tsx:292`), but its session result is recorded at `App.tsx:4676` with its own XP, not through `techResult`.
- **The resets.** `drillSessionXp.current = 0` appears at about 15 session-start sites (`App.tsx:1870, 1977, 2006, 2035, 2286, 2321, 2393, 2703, 2732, 3536, 3584, 3624, 3659, 4838` …). The spec does not say whether `drillSessionVoidXp` is reset there too. If it is reset, void XP from an unfinished session is dropped. If it is not, it rides into the next session's row, which is harmless.

**Fix.**
- Name one `flushVoidXp(course)` that records the `void-xp` row and zeroes the counter.
- Call it from `techResult`, from the repertoire branch, from the Pieces result path, and on every exit from a route that can void (`leaveMeasured` already goes through `techResult`).
- State that the session-start resets **never** zero `drillSessionVoidXp`; only the flush does.
- Give the row a unique `sessionId` (e.g. `void-${Date.now().toString(36)}`, on the Momentum pattern).
- Add `diag-void-sinks` rows: voids in a repertoire drill and in Pieces each produce a `void-xp` row, and a rebuild after them keeps every void XP point.

---

## Minor notes

1. **A stale test row.** `diag-level-retry` (§10, l.601) still says "an 'almost' after a void is a first 'almost'", next to "the void leaves `retried` unchanged". Drop the first phrase (round 5 minor 8).
2. **The level-test void writes.** R9 says the void "writes nothing except the R3 sounding marks". §5.3 and §6.1, however, set the looked mark on **every** void, through `recordVoid`, which also adds XP. Say which apply in the level test. Recommended: the sounding and looked marks, and no XP. The strand records `defaultChannel(d, stt)` without `looked`, so the channel is unaffected either way.
3. **`bookResult` on XP-only rows.** `recordCompletion` → `bookResult` (`progress.ts:1348`; `practice.ts:248`) books the `void-xp` row as a lesson item `l:void-xp` with c 0 of `total`. It also books the pending lap under kind `'lesson'`. `PracticeDiary` lists `l:` items as "0/1" (`PracticeDiary.tsx:421`, `:473`). Momentum does the same today. Skip `bookResult` for XP-only ids, or note that this is accepted.
4. **R6(a) notation.** "Let `played` be the take's played tempo …" is followed by `analyzeTake(subDrill(sibling, per), playedBpm, played)`, where the third argument is the take's `PlayedNote[]` (`analyze.ts:522`). Name them `playedBpm = m.bpm` and `notes`.
5. **The A-5 → A-6 text.** It says the LH pitch classes coincide "only at k = 7 and 14". They also coincide at k = 0, the first and last clusters, and the formula's `2·0.5` term is those two clusters (the hands' unison, played as one note). Between two *generated* drills those clusters cost 0.26, so e ≈ 0.597 rather than 0.613. The gates still pass, and the test computes e itself. Fix the wording.
6. **The demo after a void.** The generic coach returns `c0` unchanged, so `demo` stays true on a step's first take (`coach.ts:283`, `:345`, `:423`). The retake then replays the coach demo, which is a heard model. That is fine outside measured channels, but say so. Under S1's ear rule no V case is left where the replay would matter.
7. **Paths with no brief gate.** `LickRun`, `EncoreRun` and `Pieces` have no `useBriefGate`. §6.1's "the line is spoken, then `reopen(kind)`" has nothing to reopen there. State that these paths show only the line, and that any auto-start of their next take waits for a tap or a MIDI note after a void.

## Answers to the brief

- **Contradictions:**
  - the voids-only day: a local practice day, but excluded from the class board (S2);
  - R9 against the looked mark (minor note 2);
  - one stale test row (minor note 1).
- **Loopholes:** in ear drills, rhythm, progression, section and drum voids excuse the measured hearing skill. By-ear licks and coach `byEar` takes are uncovered (S1). Credit from rubato or untimed takes is now closed.
- **Missed sinks:**
  - `toneturn_digest` sessions and days, `lessons_done`, the profile's lesson count, `toneturn_streak` / `practised_on` (S2);
  - void XP outside `techResult` (S3);
  - the ledger's `l:void-xp` item (minor note 3).
  - These are correct as specified: `rowCounts`, the rebuild, the leagues (`sum(xp)`, which should count void XP), `toneturn_week_measure`, the class board's minutes and clean, the planner (no `ItemState` writes beyond `lastSoundAt` / `lookedAt`), `keyMatrix` seconds per take, and the level test strand.
- **Existing behaviour broken:** none, beyond the digest's session count doubling on sessions that contain a void (S2).
- **Buildable without guessing:** after S1–S3, yes. The minor notes can be settled during the build.
