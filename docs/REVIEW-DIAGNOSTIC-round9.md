# Review: SPEC-DIAGNOSTIC-FEEDBACK v9, round 9 (2026-11-29)

This is an independent review of the uncommitted spec v9 against `redesign-v2` at 0808ad3d. The source files in the main checkout are unmodified. The live DB was queried read-only: the functions that read `toneturn_lesson_results` / `toneturn_drill_items`, their ACLs, and an md5 comparison of each live body against the migration the spec cites.

## Verdict: NOT CLEAN

The v9 redesign removes the void row completely, and the void handler itself really does write nothing: no row, no XP, no `takeCounts`, no `stats.days`, no ledger booking. Every path the brief names (`techResult`, repertoire, Licks, Encore, the coach, the level test) needs `takes > 0` or an `onTake` call before it records anything, and a void provides neither. The body has no leftovers from v5–v8. The worked examples, the cap sums and the phase table are consistent. Appendix A is correct against the live DB.

One substantive gap remains. V15, §5.3 and `diag-void-sinks` claim that a void (or a voids-only session) books no minutes, writes no session and does not mark a practice day. That is not true of today's code. Three **time-based** writers do not look at takes at all: the practice clock, the workout's live-block credit, and Pieces' wall-clock minutes. They keep running through voided takes. As written, the test cannot pass. Fixing this needs a stated choice, not a guess during the build.

---

## Round 8 check

| # | Status |
|---|---|
| S1 (session id > 64 chars) | **Moot.** There is no void row and no id. |
| S2 (row erased by a concurrent `recordCompletion` / `runSync`) | **Moot for voids.** `recordVoid` writes only `drillItems` (`lastSoundAt` / `lookedAt`), and `putProgress` re-reads `drillItems` from the store inside `drillLock` (`progress.ts:952-957`). A concurrent whole-object save therefore cannot undo it. |
| S3 (`after` markers) | **Moved to Appendix A** (`lastRealResult`, `App.tsx:1874`, `:1502`, `:2314`) for the existing Momentum / sharer rows. Correct. |
| S4 (Stats history, `sessionsSince`, `history.length` effects) | **Moved to Appendix A.** Correct, with the small gaps in minor note 6. |
| Minor 1 (take id clock) | Moot: no id. |
| Minor 2–3 (xp = 0 rows, history slots) | Moot: no row. |
| Minor 4 (`lessonsDone`) | In A.2 (`App.tsx:358`). |
| Minor 5 (migration ACL) | In A.1 (l.657). |

Older fixes spot-checked and still in place:
- D4: ear and memory takes, `unaided`, `d-ear` named, hands and octaves voidable only when the brief names them (l.68-86).
- R6: no credit from free or quarters stages, `rubatoOnly` or untimed takes; `m.bpm` used, never `playBpm` (l.289, l.318).
- `reopen` / `noAuto` (l.371).
- The `coachAfter` void before the `ks` dispatch (`src/engine/drills/coach.ts:420-421`).
- `lookedAt` folded into `channelOf`'s `pres` branch (l.428; `Drills.tsx:1755` passes `st0.takes ? st0 : undefined`, as the spec says).
- The 14-day rule and the amendment items (l.385-406).

## Leftovers from v5–v8

Searched for `void-xp`, `VOID_RESULT_ID`, `pendingVoidXp`, `flush`, `xpCounted`, `ceil(xp/20)` and "voids earn". They appear only in the v6–v8 change-log entries (l.692, l.699, l.705, l.707, l.718) and in V15's own wording ("voids earn **no** XP"). The body (l.1-681) shows no XP figure on any void. R6(h) and `diag-credit-xp` say "no XP to either item". §11 1c says "local marks only, no row, no XP". The status line matches.

---

## Substantive issue

### S1. Time-based writers still book minutes, sessions, practice days (and Momentum XP) during voided takes

**The spec's claims**
- V15 (l.35): a void "does not mark a practice day".
- §5.3 (l.358-359): "no practice-ledger booking … So it writes neither minutes nor a duration log"; "Pieces writes its `log:piece` row only from `onMinutes` with real minutes"; "A day that contains only voids is therefore not a practice day."
- `diag-void-sinks` (l.600): "the practice ledger and `bandMs` are byte-identical before and after a void, in drills, repertoire, Pieces, Licks and Encore. A voids-only session writes no … piece … result, and its day is not a practice day."

**The code.** Three writers run on time, not on takes. A voided take's playing time feeds all three.

1. **The practice clock** (`storage/practice.ts:1-10`). It runs while a practice screen is open and the learner gives input; MIDI and mic notes count as input (`onInput`). Pending time is written every few seconds (`persistPending`, `:105-114`). It is booked on the next recorded take, or to the screen's kind with `defaultQuality` when the learner leaves (`bookDefault`, `:117-120`; 'technique' → `'edge'`, `practiceTime.ts:66`).
   - Once today's measured time reaches `STREAK_MIN_MS` (5 min, `practiceTime.ts:25`), `commit` fires `onMeasuredDay` (`practice.ts:84-88`). App answers with `store.markPracticeDay()` (`App.tsx:551`), which writes `stats.days` (`progress.ts:1281-1290`). That reaches the server streak through `toneturn_report_streak_days` (`cloud/social.ts:192`).
   - So five minutes of voided takes book ledger minutes and **make a practice day**.
   - The same minutes count toward Momentum's weekly minutes goal (`momentumOf(p, loadLedger(), …)`, `App.tsx:3009`), whose `weekGoalBonus` pays +100 XP (`momentum.ts:125-127`).
   - When the next normal take is recorded, `bookDrillTake` (`progress.ts:1056`) books all pending time, voided time included, to **that take's** item and quality.
2. **The workout's live block.** The key session and the item / exercise / warm-up focus blocks are live blocks. They are credited with active time every 5 s, whatever happens to the takes (`flushLive`, `App.tsx:3113-3123`, interval `:3137`; `creditBlock`, `workout2.ts:1047-1051`).
   - A voids-only coach run therefore uses up the block's minutes and moves the session on.
   - When the session finishes, `sessionRecordOf` (`practiceSession.ts:70-86`, `activeMs` = the sum of `used`) feeds `store.recordSession` (`App.tsx:3007`). `withSessionRecord` then marks the day as a practice day (`progress.ts:1368-1372`).
   - If the session reached its planned length, `sessionBonus` pays +10 XP on a `momentum-bonus` row (`momentum.ts:119-121`, `App.tsx:3012`).
   - The spec itself relies on this time running: "elapsed time runs by itself" (l.362).
3. **Pieces.** `leave()` computes minutes from the wall clock since the screen opened (`Pieces.tsx:285-289`), not from reps. Any visit of 1 minute or more calls `onMinutes`, which writes a `log:piece` result row (`App.tsx:4672-4677`). A voids-only (or zero-rep) Pieces visit therefore writes a row.
   - Locally, `log:` rows are not streak days after `MEASURED_STREAK_FROM` (`progress.ts:1507`).
   - On the server, `toneturn_streak` and `toneturn_practised_on` count every row (`20261116000000_toneturn_streak2.sql:38-64`).

None of this is new behaviour, and none of it is specific to voids: a learner who noodles without finishing a take gets the same. But the spec claims the opposite, and its test would fail.

**Fix: pick one and state it.**
- **(a) Recommended: keep the time writers, and scope V15 to the void itself.** Voided takes are real playing time, and the session is time-first by owner decision (practice-session-rewards). That also fits D2 (diagnosis never changes a take's metrics).
  - Reword V15 / §5.3: "The void handler writes no result row, XP, `takeCounts`, `stats.days` or ledger booking. Time-based accounting is unchanged by diagnosis. The practice clock, the live-block credit (and so the session record and its +10 bonus) and Pieces' wall-clock minutes count the time spent on voided takes, exactly as they count time on a screen without a take. A voids-only day is therefore a practice day only through those time rules (≥ 5 measured minutes, a finished session, a Pieces visit), never through a void."
  - Drop the "extremely rare … bounded by the per-item cap" sentence. The cap is per item, not per day, so it bounds nothing here.
  - Rewrite `diag-void-sinks`:
    - the void call itself makes no `bookItem` / `bookResult` / `markPracticeDay` call;
    - `p.history`, `p.xp`, `xpByDay`, `stats.days` and `takeCounts` are byte-identical across `onVoid` (with the clock stubbed);
    - the clock's pending time and the live-block credit are the same as for a non-diagnosed take of the same length.
- **(b) If the coordinator wants voided time to count for nothing:** on a void, `practice.ts` must drop the take's duration from `clock.pending`, `flushLive` must subtract it from the live block (`lb.credited += takeMs`), and Pieces must count rep time instead of wall time. That is new behaviour in three modules. It also turns a confused learner's 10 minutes into "0 min", against the no-discouraging-zeros rule. This review does not recommend it.

---

## Minor notes (trivially fixable in the build)

1. **Who writes c\*'s `lastSoundAt`?**
   - §5.3's sounding row (l.353, item 2) says `recordVoid` sets it "on the intended item and on c\*'s item if it has a state".
   - R3 (l.282) and `diag-sounding` say `toCell` is sounded through `store.markSound`, and `recordVoid(spec, itemId, soundAt)` (l.360) takes one item.
   - Say that `recordVoid` writes the intended item and `markSound` writes `toCell`.
   - `recordVoid`'s `spec` parameter is a v5 leftover (it was there to create states). It is unused now, so drop it.
2. **The level test's second void.**
   - R9 (l.331) turns it into a strand miss (`takes + 1`, `last: 'not'`).
   - l.334 says "no `applyTake`" for "a level-test void".
   - State whether the second void is then graded as an ordinary failed take: `applyTake` plus `onTake`, as in `Drills.tsx:2943-2944`, with its normal XP. I'd say it should be, since it is no longer a void. Otherwise the item state never sees that miss.
3. **R6(i)'s stage exclusion** names `stageDone` only. `EncoreRun` has its own free and quarters stages (`settle(…, st !== 'tempo')`, `EncoreRun.tsx:100-114`). Extend the rule to "any free or quarters stage take (`stageDone`, `EncoreRun` `settle`)", if Encore can credit at all.
4. **Citation drift in `Drills.tsx`** (the file moved since these were written; HEAD is 0808ad3d):

   | Item | Spec cites | HEAD |
   |---|---|---|
   | `takeDrill` | :2029 | :2034 |
   | `noHear` | :2036 | :2042 |
   | `rubatoOnly` | :2047 | :1956 |
   | `liveOn` | :2044 | :2050 |
   | `step()` auto | :2926 | :2933 |
   | strand `defaultChannel` | :2934 | :2942-2943 |

   Also, `coach.ts:420` / `:459` / `:283` refer to `src/engine/drills/coach.ts`, while l.182's `src/engine/coach.ts:320` is a different file. Write the full path for both.
5. **Line 334**, "the R3 sounding marks of the intended cell (`store.markSound`)". `markSound` is otherwise defined only for `toCell`. Say that in the level test, which does not call `onVoid`, `markSound` also writes the intended item.
6. **Appendix A: readers to add for completeness.**
   - `Asides.tsx:56`: the Today aside's week strip builds its practised days from every `history` row. A `challenge-learned` row can land on a day without practice (a friend mastered my phrase), so it shows a false practice day, against the local rule at `progress.ts:1524`. Skip XP-only ids there.
   - `App.tsx:4280` is another last-row reader (the taste and real-lesson results after a lesson). Route it through `lastRealResult`, or note why a bonus row cannot be last there.
   - `Compare.tsx:219`'s `history.length` fallback, and the workout memo keyed on `history.length` (`App.tsx:2972`), are harmless; list them as reviewed.
7. **Appendix A ACLs.** The live ACLs are:
   - `toneturn_week_measure`: `postgres` and `service_role` only;
   - `toneturn_friends`, `toneturn_my_classes`: `authenticated`;
   - `toneturn_digest`: PUBLIC and `anon` (intended, token access).

   `create or replace` keeps them. Ask the dry-run diff to show all four unchanged, not only `week_measure` and `friends`.

## Appendix A on its own

It is correct, and complete except for minor note 6.
- **Latest definitions.** The live function bodies match the cited migrations byte for byte (md5 of `prosrc` against the file body between `$$`):
  - `toneturn_week_measure`: `20261130120000_toneturn_social_round.sql:38-46`;
  - `toneturn_digest`: `20261125000000_toneturn_teacher_loop.sql:178-211`;
  - `toneturn_my_classes`: `20261216000000_toneturn_teacher_1a.sql:322`;
  - `toneturn_friends`: `20261127000000_toneturn_course_levels.sql:69-118`;
  - `toneturn_class_board`: `20261216000000_toneturn_teacher_1a.sql:385`.
- **Cited lines are right:** digest `'sessions'` l.190; `lessons_done` l.346-347; board l.406, l.413-416; friends lesson count l.97-98, drop l.69, grants l.117-118.
- **The `toneturn_friends` drop + create** with its exact `returns table` header is required and correctly specified.
- **Coverage.** The live functions that read the results or drill-items tables are:
  - `toneturn_class_board`, `toneturn_class_vocal`, `toneturn_digest`, `toneturn_friends`, `toneturn_my_classes`, `toneturn_practised_on`, `toneturn_streak`, `toneturn_week_measure` and `toneturn_week_xp`;
  - `toneturn_drill_items_get` / `toneturn_drill_items_put`.

  The changed set, the kept set (`week_xp`, `streak`, `practised_on`, the board's and the digest's `days`) and the inherited one (the board through `week_measure`) are right. `class_vocal` reads `items`, which are empty on XP-only rows.
- **Local side.** `xpOnly` (`progress.ts:43`) already has both ids. `XP_ONLY_RESULTS` (`stats.ts:371`) lacks `challenge-learned`, as stated. The `bookResult` diary leak is real (`practice.ts:245-250` books `l:<lessonId>`).

## Loopholes

No void path excuses the measured skill beyond what earlier rounds accepted:
- D4 keeps every case on ear, memory, reading and fresh channels at G.
- The R7 cap grades the 4th diagnosed take of an item each day.
- The 14-day rule makes repeat void skips warm-first misses.
- With no XP, a void earns nothing that a graded take would not.

S1 is not a loophole: the time writers credit any time on the screen, take or no take.
