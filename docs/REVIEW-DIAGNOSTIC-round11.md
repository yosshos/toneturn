# Review: SPEC-DIAGNOSTIC-FEEDBACK v11, round 11 (2026-11-29)

This is an independent review of the uncommitted spec v11. It was checked against `redesign-v2` at HEAD **f8ea1770**, the HEAD the spec states. Read-only: no code, spec or commit was touched. The live DB was queried read-only once: there are 0 rows in `toneturn_digest_links`, and the `toneturn_digest` ACL is `{=X, postgres, anon, authenticated, service_role}`, as A.1 and A.4 state.

## Verdict: CLEAN

There are no substantive issues. Round 10's S1 is resolved correctly. All seven round-10 minor notes are resolved. The notes below are build-time fixes: one stale clause that contradicts S1's fix, one missing plumbing site, and some precision items, including for A.4.

---

## Round 10 check

### S1 (click tempo in `done()`): resolved

The code matches the spec's description:
- `Drills.tsx:2332`: `onDone={(m, p) => (setBeat(-1), done(ksPlay ? { ...m, bpm } : m, p))}` overwrites `m.bpm` with the item's own-unit `bpm`.
- That value comes from `ksTake` (`keyCoach.ts:629-630`): `bpm: wholeBpm(nps*60/notesPerBeat(drill), target)`, `play: { per: ks.per, bpm: ks.bpm }`.
- `DrillTake` receives `bpm={playBpm}` = `ksPlay.bpm` (`:2035`), and `analyzeTake` returns the bpm it was given (`analyze.ts:1219`).

So **`clickBpm = ksPlay ? ksPlay.bpm : m.bpm`** (§3.1 l.113) is exactly the tempo of `takeDrill`'s beat in every `done()` route:
- **Key session:** `ksPlay.bpm`.
- **Generic coach and plain runs:** `DrillTake bpm={playBpm}` / `bpm={bpm}` (`:2332`, `:2522`), and `m.bpm` was not overwritten.
- **Level test, Licks, Encore tempo, Pieces:** each `DrillTake` gets the take's bpm (`Drills.tsx:3062`, `LickTrainer.tsx:215`, `EncoreRun.tsx:259`, `Pieces.tsx:382`). None of them overwrites `m.bpm`.

`done()` is declared at `:1870`, before `ksPlay` (`:2033`). It is a per-render closure, though, and `:1919` already reads `ksPlay` there, so there is no TDZ problem.

The R6 re-grade `analyzeTake(subDrill(sibling, per), clickBpm, notes)` uses the same click grid as the original take. The conversion `wholeBpm(clickBpm · per / notesPerBeat(sibling))` is dimensionally right on both paths:
- **Key session:** nps = ksPlay.bpm·per/60.
- **Otherwise:** `per = npb(I)`, so it reduces to `m.bpm · npb(I)/npb(sib)`.

"Slower" stays on `done()`'s `bpm` against the intended `goalBpm`, the same expression as `applyTake`'s `slower` (`:1914`). In the key session this is conservative: a take below the intended item's goal earns no credit. It does not open a loophole.

The new rows `diag-no-easy-void` (l.613) and `diag-credit-units` (l.624) both run through `done()` with `ks.per ≠ notesPerBeat`. One clause elsewhere still contradicts the fix: minor note 1.

### Round 10 minor notes 1–7

| # | Status |
|---|---|
| 1 Plumbing | **Resolved** for the level test (`:3045`/`:3062`), Pieces (`:386`/`:292`) and `frames`; `octaveOffset` is correct (`feedback.ts:41`). One site is still missing: minor note 2. |
| 2 R9 single path | **Resolved** (l.342-345). Checked against `levelTest.ts:714-744`: `recordTake(s,'void')` keeps `takes`, `nextStep`'s early `return s.at` precedes the budget check, an "almost" after a void hits the normal `retried` branch, and a second void runs through `done()` → `step('not')` → `recordTake(st,'not')` (`Drills.tsx:2930`) once only. G1 means a void is only ever a `not` take, so the hand-off verdict is consistent. |
| 3 `useBriefGate` | **Resolved** (l.385). `briefStateOf` (`engine/drills/taskBrief.ts:112-115`) returns `'none'` on `prev === next`, and `forceOpen` overrides that and `seen`. `briefAuto` (`DrillTake.tsx:859`) and `useAnyNote` with `BRIEF_ARM_MS` (`:884`) are cited correctly. Because `briefOpen` is true, `autoGo` (`:857`) is false, so `noAuto` alone stops the count-in. |
| 4 §1 pre-Phase 0 | **Resolved** (l.39). `stages.ts:302` A-6 says "in parallel"; `itemSwitch` (`keyCoach.ts:657-658`) delegates to `specSwitch` (`:668`); `enterAnnounce` is at `:764`. The §8 comments are still at `coachPhrases.ts:17`, `taskBrief.ts:147` and `Drills.tsx:1829`, as §7.2 lists. |
| 5 Re-anchor | **Resolved.** `progress.ts:1350/1512/1529/43`, `stats.ts:371/768`, `Stats.tsx:813-818/890`, `resultMinutes.ts:13`, and the `App.tsx` lines (358, 439, 1502, 1683-1702, 1712-1714, 1874, 1947, 2031, 2042, 2253-2259, 2325, 2350, 2369, 2575, 2857, 2876, 3677, 3792, 4282) all match HEAD. `migrateCourseStart` is at 2801-2806 (the spec says 2799; trivial). |
| 6 `bookResult` built | **Resolved** (A.2 l.678, `progress.ts:1350`); the pending-lap note is added (l.679). |
| 7 `journalDays` / registries | **Resolved** (`journal.ts:64-67`, `PracticeDiary.tsx:539`; one `XP_ONLY_IDS` set for the three copies). |

### Spot-checked and still correct

- **Citations:** `channel.ts:12/22/25`, `channelPlan.ts:134/137`, `drumEar.ts:88`, `src/engine/coach.ts:320`, `bassAnalyze.ts:228`, `fingering/cold.ts:11/14/22`, `cell.ts:15`, `drillMerge.ts:10/70`, `ladder.ts:41/61`, `tendency.ts:27`, `DrillTake.tsx:784/1265`, `generate.ts:560/589`, `sharerBonus.ts:11`, `TaskBrief.tsx:70-71`, and every `Drills.tsx` line in §2–§5 (1755, 1891, 1914, 1919, 1956, 2034, 2035, 2042, 2050, 2051, 2054, 2930, 2933, 2942-2943, 3005).
- **`ks.visitTakes`** is still only written (`keyCoach.ts:405`, `:600`, `:752`).
- **Appendix A.1 sources** are the latest definitions. `20261217`/`20261218` redefine none of the four functions. `week_measure` revokes from `public, anon, authenticated` (`social_round.sql:47`). `toneturn_friends` has its drop / create / revoke / grant at `course_levels.sql:69-118`. `my_classes` is at `teacher_1a.sql:322`, with `lessons_done` at :346-347. The class board is at :406 and :413-416.

---

## Substantive issues

None.

## Loopholes

No void path excuses the skill being measured beyond what earlier rounds accepted:
- **The beat source.** With `clickBpm`, a correctly subdivided key-session quarter-note take can no longer read as a 2× subdivision.
- **D4** keeps every ear, memory, reading and fresh-channel case at G.
- **R7** grades the 4th diagnosed take per item per day.
- **The 14-day rule** turns repeat void skips into warm-first misses.
- **Credit** writes only a clean `sideLog`, read only in the normal-take path.
- **Voids** earn no XP and write no row.
- **Free-stage takes** cannot hide a timing failure: `analyzeFree` does not judge timing (`rubato.ts:103-106`), so a free `not` is a pitch failure, which the "untested axis right" gate already blocks. Minor note 3 asks for this to be written down.

## Breaking existing behaviour

Nothing found. The diagnosis is gated behind new modules and phases. `techResult`'s `t0 > 0` (`App.tsx:2259`) and the repertoire branch (`:2575`) already give the "voids-only writes nothing" behaviour. The `briefAuto` change is additive (`&& !brief?.noAuto`). Minor note 4 is the only place where an unstated detail would leak, and only into a display value.

---

## Minor notes (fix during the build)

1. **A stale clause contradicts S1's fix.**
   - `diag-credit-due…` (l.625) says "The credited tempo comes from `m.bpm`, never `playBpm`." In the key session, `clickBpm` *is* `playBpm` (`ksPlay.bpm`, `Drills.tsx:2035`), and `done()`'s `m.bpm` is the overwritten own-unit value. A builder who writes this row literally would assert the round-10 bug.
   - R6(a) (l.302) has the same leftover: "Never the free stage's `playBpm`, which is the ladder's tempo there." Credit is excluded from the free stage anyway (R6 i).
   - **Fix:** reword l.625 to "the credited tempo is re-graded at `clickBpm` and converted to the sibling's units, never taken from `done()`'s overwritten `m.bpm`". Drop the R6(a) clause, or reword it the same way.
2. **The stage takes drop the played notes too.**
   - The free and quarters stages hand `stageDone` only `m`: `onDone={(m) => … stageDone(m, 'free' | 'quarters')}` at `Drills.tsx:2330`, `:2331`, `:2520`, `:2521`. `RubatoTake`'s `onDone` already passes `played` (`RubatoTake.tsx:37`, `:91`).
   - The `rubatoOnly` route calls `done({ ...m, bpm }, [])` (`:2054`).
   - So §5.3's `stageDone()` void row (l.379) can never fire, and the key session's free stage (`keyCoach.ts:627`, `ks.free`) would still say "Not yet" to a precise contrary take.
   - **Fix:** add these sites to §3.1's plumbing list: pass `p` into `stageDone(m, st, p)` and onward into the `rubatoOnly` `done()`. Alternatively, declare stage takes undiagnosed until they are plumbed.
3. **Rhythm matchers on untimed takes.**
   - State that `rhythm.ts` (subdivision, beat offset, swing) runs only on timed takes with a beat. That excludes the free stage, `rubatoOnly` items and `drill.untimed` (`UntimedTake`, `DrillTake.tsx:893`).
   - On those takes `clickBpm` is a nominal start tempo (`RubatoTake` / `analyzeFree` grade without a beat).
   - The pitch gate makes this unreachable today, but the spec should not depend on that.
4. **Coach session XP display.**
   - `coachNext` does `cXp.current += xp` (`Drills.tsx:1961`), and that total is shown as "+N XP" in the coach summary (`:2165-2166`) and saved with the run (`:1604`).
   - If the void path calls `coachNext(m, drillXp(m))` as the normal path does, the summary shows XP that was never awarded.
   - **Fix:** the void calls `coachNext(m, 0)`. Add "`cXp` unchanged" to `diag-void-sinks`.
5. **The key-session demo also replays.**
   - §5.3 says only the *generic* coach's retake replays the demo. `ksAfter` also clears `demo` (`keyCoach.ts:737`), and `ksTake` plays it when `c.demo && c.spec === 0` (`:626`).
   - With `c0'` unchanged, a void on a key session's first take replays the demo there too.
   - The same reasoning applies (a heard model; D4 leaves no void on ear or reading takes). Say so in one clause, and cover it in `diag-coach-void`.
6. **Paths.** `taskBrief.ts:112-115` / `:72-75` / `:147` is `src/engine/drills/taskBrief.ts`. `migrateCourseStart` is at `App.tsx:2801-2806`.
7. **A.4 (optional digest hardening): the build details that are missing.**
   - **(a) The hash call** under `search_path = ''`: name `pg_catalog.sha256(convert_to(p_token, 'UTF8'))`, hex-encoded (64 chars), or `extensions.digest(p_token, 'sha256')`. The existing `check (char_length(token) between 20 and 64)` (`teacher_loop.sql:49`) admits 64-char hex, so keep hex, or relax the check.
   - **(b) `toneturn_digest_link_create`** (`teacher_loop.sql:160-169`) must insert the hash and still return the plaintext token. Nothing else reads the token back: `ParentLinkCard` shows the link only from the create call (`TeacherLoop.tsx:619-623`), so hashing breaks no UI. Consider renaming the column `token_hash`.
   - **(c) Ordering with A.1.** If A.4 lands separately, whichever migration comes second must copy the other's `toneturn_digest` body, or it silently reverts the `sessions` XPO filter (or the hash compare).
   - **(d) Item 1 checks out.** After the revoke from PUBLIC, the live ACL becomes `{postgres, anon, authenticated, service_role}`, which matches A.1's alternative assertion.
   - **(e) The other items.** Item 3's guard agrees with the client's `{20,64}` hash regex (`App.tsx:452`). The 0 links (confirmed live) make the re-hash a no-op.
