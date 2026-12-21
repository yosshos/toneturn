# SPEC — Skills fix: rounds in the engine, one area map, improv evidence, doses from Level 0, content gaps, the 180-day sim, area rings (v2, 2026-12-11)

Doc status: canonical — round 2 of 2, build-ready. The build spec for the six stages and the visual the owner approved on 2026-12-11 (memory `skills-holes-plan-2026-12-11`), from `.claude/docs-src/AUDIT-SKILLS-MEASUREMENT.md` (H1–H13). Round 2 applies the red-team `.claude/docs-src/REDTEAM-SKILLS-FIX.md` (4 blockers, 12 majors, 7 minors, each checked against the code) and the owner's answers of 2026-12-11. Spec only: no code changed, nothing committed. (2026-12-11)

**Reads with:** SPEC-AREA-MEASURE v1.3 (AM: round kinds §4, retry §2.5, improv §3.5), SPEC-DAILY-ALLOCATION v16.7 (DA: shares §3.3, session order, the Ear round line), SPEC-PROGRESS-MODEL v12.18 (PM: levels, the offer gate §15), SPEC-PRACTICE-LOOP v1.3 (PL: warm-up and cold take), SPEC-LEVEL-TEST v2.12, SPEC-SKILL-MAP v7 (SM).
**Code pin:** `redesign-v2` at `78f9dadab`. Line numbers are from that commit; re-pin at build time.
**Wins where it differs:** this spec wins over DA §3.3's code tables (`dailyAllocation.ts` BASE), AM §4's "read the round from the logs" (§1.6: a try is the announced round record), AM §3.5 / SM §4.4's transfer step as a readiness condition (§3.1 rule 6: it moves into the improv round), and DA §3.6 rule 2a's "rounds only inside Ear sessions" (now: rounds in every course). Each changed spec gets an amendment line (§10).

---

## Round 2 changes

| Red-team item | Verified | What changed (fix as proposed / better) |
|---|---|---|
| **B1** reader counts any cold takes, not the served round | yes (areaRound.ts:80–99, promotion.ts:206–210) | As proposed, made structural: **a try is the `RoundRecord` itself** (§1.6). Only takes stamped with the round's id (`rid`) are in it. `coldTakeTries` and `readingTries` stop building tries from logs and are deleted. `rf-compose-same` now mixes round takes with other cold takes of the same session (§1.11). |
| **B2** quitting when losing never reaches `promote()` | yes | As proposed: tries come from record status. New pure `roundStatus(rec, sessions, now)` closes an open record of an ended session on read: `failed` with any non-clean take, else `abandoned` (§1.6). |
| **B3** announced session off by one | yes (`startedAt` stamped before the take; `sessionIndex` areaRound.ts:21–25) | The stamp option: round takes carry `rid`; matching is by id, never by session. `startedAt` = the first round take's time, and the try's `at` = its last take's time, which is a logged take, so it always sits inside a derived session (§1.6). |
| **B4** planner serves rounds `promote()` ignores | yes (promotion.ts:152, :159–160) | As proposed: `promotion.ts` exports `roundCountsNow(i, t, now)`, which `passedRound` also uses (one gate, §1.3 step 1). The planner reads `row.round.countsNow`. Test `rf-eligible-oracle` checks it against `promote()` itself. |
| **M5** missed warm-up voids the item | yes (`WARM_REDOS` 1; ladder.ts:612 needs `warmN === 1`) | As proposed: a round item's warm-up is never redone. A missed warm-up is never a round take and never a `not` (§1.4). |
| **M6** two protocols | yes | As proposed: **one protocol in every module, the workout included**: brief, then for each known item one light own warm-up at `warmUnder`, then its counted take. Fresh items get one seen lead-in item instead. It is driven by one pure runner, `roundRun.ts`, which the sim drives too (§1.4, §6.3). |
| **M7** Later / Check now bring back the warm-peak bias | yes | As proposed. Later moves the round to the start of the next session. The end-of-session row appears only when the area had no take this session. Check now goes through the same gate and otherwise says "Ready next session" (§1.5). |
| **M8** moved levels keep counting in the old area | yes (progressView.ts:256–263) | As proposed: stored passes are filtered at read time by the current `areaOf` / `primaryArea` (§2.2 rule 11). `am2-rank-plan-agree` covers stored records (§2.5). |
| **M9** transfer step not wired; stalls | yes (no `conditions` at progressView.ts:287; no `blk:` exercises, axisRank.ts:159) | Better fix: the transfer step **moves into the improv round**. From Level 2 on a block route, the improv round is unseen-blocks. That *is* transfer in context, served in any module (studio check mode), so a drills-plus-piece-coach learner never stalls. `blk:` records still count in breadth, at `XFER_WEIGHT`, and are never required. The route is per device. Check-mode takes write `improvLog` (§3.1, §3.4). |
| **M10** `roundKindOf` hard-codes improv | yes (promotion.ts:50) | As proposed: `roundKindOf(course, area, ctx)` is route-aware (unseen-blocks only from L2 with a block route on this device; else cold-takes). The kind is stored on the record, so the reader never re-derives it (§1.3, §3.4). Test `rf-kind-route`. |
| **M11** unseen-blocks material runs out | yes (14 charts, one key each) | Better fix: `transposeChart` already exists (charts.ts:187), so stage 3 only adds `chartInKey(level, key)` and a **held-out key set** of 3 keys per level that practice never serves (§3.4). |
| **M12** the "one take writer" does not exist | yes (`creditOf` has no callers) | As proposed: the writers are named (§7.3). `rings-every-module` sweeps every `ModuleKind` (credit.ts). |
| **M13** voice Sight-reading via `readingRow` not buildable | yes | Both halves: a vocal attempt adapter and a fresh vocal excerpt generator get their own chunk (K8). Voice `reach-read` is tagged wave 4, because T0–T1 content is missing (§1.8, §6.4). |
| **M14** hidden dependencies; chunk C overpacked | yes | The build order is rewritten as **17 chunks of 2–3 h**, each with explicit dependencies (§8). Content-limited sim assertions carry a wave tag and run as expected-fail until their wave ships (§6.4). |
| **M15** the sim cannot see B1, B3, B4 | yes | Added `reach-served-counts`, `reach-rid-match`, the `dirty-cold` / `clean-cold` profiles, and the independent eligibility oracle from `promote()` (§6.2, §6.4). |
| **M16** rings do not fit at 320 px | yes (path.css:767–776: 16 px padding + 1 px border) | As proposed, sized from the measured inner width: 22 px rings with a 3 px gap, and a cap with "+N". Better than per-glyph 44 px targets (which cannot fit 10 across): the **whole row is one ≥ 44 px button** that opens the per-area list. `rings-fit` runs on the real Today card (§7.2). |
| **m17** drifted lines; `LEVEL_AREA` duplicates `LEVEL_HOME` | yes | Lines re-cited. `LEVEL_HOME` moves into areaMap.ts and is extended; no `LEVEL_AREA` (§2.2). |
| **m18** 3rds rule assumes one kind per level | yes (stages.ts:629, `specs.every`) | As proposed: Technique only if **every** spec is a 3rds kind. A mixed level stays Harmony. Test `am2-thirds-mixed`. |
| **m19** quitting after `almost` is free | yes | As proposed: leaving after any non-clean take = failed (§1.6). |
| **m20** day logic; second warm constant | yes | As proposed: Ear gets one round per **session** in the planner. The improv studio cadence counts sessions. The drums warm-up uses `WARM_SHARE` via `warmBpm` (§3.2, §4.2). |
| **m21** wrong copy; textFit; catalogues | yes | The copy now matches the one protocol. The longest area names and the end row are added to textFit at 320. All strings go through the locale catalogues (§1.9, §7.4). |
| **m22** `suggestWorkout` and Ear's warm-up undecided | yes | Decided (owner Q3): `suggestWorkout` is deleted. Ear has no `da-warm`: its session opens with the SPRT round when offered, else the review block (§4.3, §4.4). |
| **m23** guitar `rhythm` snapshot split | yes | As proposed: the value is copied to both `time` and `comping`, marked `legacy: true` (§2.4). |

**Blocker count after round 2: 0.** No new owner question.

## Owner decisions (2026-12-11, all recommendations approved)

| # | Decision | Where |
|---|---|---|
| Q1 | Repertoire gets an **8 % share, owed once a week**, in jazz and pop, on piano and guitar | §4.5 |
| Q2 | **Only rounds the app announced count**; silent checks never do | §1.6 |
| Q3 | The classic daily workout (`suggestWorkout`) is **retired**. Drums and Ear move onto the daily plan | §4.2–§4.4 |
| Q4 | Improvisation on guitar, bass and voice rises **from drills only** for now; a microphone studio comes later | §3.1 rule 6, §3.4 |
| Q5 | Fill the content tops: piano **Touch to Level 8** with public-domain études, **Ear Improvisation to Level 6**; then decide on 7–8 | §5.3 wave 3 |

---

## 0. Summary

| Stage | Fixes | One line |
|---|---|---|
| 1 | H1, H2, H2b, H8, H13 | One pure **round planner** (`roundPlan.ts`) and one pure **round runner** (`roundRun.ts`). Every module asks the planner at session start and plays the round through the runner, with one protocol. A try is the announced `RoundRecord`; nothing else counts. |
| 2 | H7, H12 | One table `areaMap.ts` replaces the families in `axes.ts`, `courseSections.ts` and `daHome.ts`. Area ids stay the AXES ids. Stored passes are filtered by the current area at read time. |
| 3 | H3 | Studio takes over a level chart write `improvLog`. The transfer step moves into the improv round (unseen-blocks from L2 where a block route exists). Charts are transposed, and 3 keys per level are held out for rounds. |
| 4 | H4, H5, H10 | Piano Time and Touch are segments below Level 3. Drums and Ear move onto `daPlan`; `suggestWorkout` is deleted. Repertoire gets 8 % in jazz and pop. |
| 5 | H6 | Every missing tier, with verified sources and four waves. Wave 1 ships in the release; waves 2–4 follow, each flipping its tagged sim assertions. |
| 6 | audit §3, M15 | `tests/workoutReach.test.ts`: 8 course profiles, 1 drills-and-piece-coach profile and 2 round-integrity profiles, 180 days, under 60 s on one worker. |
| Visual | — | `AreaRings`: one thin row of area glyphs with minute rings and a round dot, on the workout and its debrief. |

**Ship rule:** chunks K1–K17 (§8) merge into the integration branch `skills-fix`. Stages 1–4, wave 1 and the visual ship in **one release** (no interim build where some module serves no round, or where silent tries stopped counting before announced ones exist). Stage 6 runs in that release's CI with the wave 2–4 assertions as tagged expected-fail. Waves 2–4 then ship one by one, and each flips its tags.

---

## 1. Stage 1 — the promotion round in the engine

### 1.1 Behaviour

1. When an area has a **ready tier waiting** (`AreaRow.round`, progressView.ts:97) and a round there **would count now** (`row.round.countsNow`, §1.3 step 1), the next coach-picked session in that course, in any module, opens with that area's round.
2. The round is a short set of takes of the area's round kind (`roundKindOf`, §1.3):
   - **cold-takes:** 3 passed exercises of the area at ≥ t;
   - **fresh-items:** 4 never-seen items at ≥ t (Sight-reading: excerpts; By ear: phrases);
   - **unseen-blocks:** 3 short block takes on level charts in held-out keys (stage 3; improv from L2 where a block route exists);
   - **ear-sprt:** Ear's SPRT round, as the first block of an Ear session (unchanged logic, DA rule 2a);
   - **performance:** Repertoire's cold run stays inside the piece coach (unchanged, REP §4.2).
3. Round takes are ordinary takes. They write the same evidence as any take through the module's normal writer (`applyDrillTake`, exerciseGroup.ts:117, for drills). Each also carries the round id `rid`, and the runner copies its verdict into the record.
4. A passed round promotes through the one `promote()`. A failed round changes nothing shown. The retry rule is AM §2.5, unchanged (`retryWait`, `RETRY_FLOOR_H`, fresh evidence).

### 1.2 How many, which first, when

| Question | Decision |
|---|---|
| Rounds per session | **1**, or **2** when the session's planned length is ≥ 40 minutes and the first round has ended (passed, failed or abandoned). Never 2 of the same area. **Ear: at most 1 per session** (`sessions-not-days`; Ear's own day-based readiness is AM M6's work, not this spec's). |
| Which area first | Among the eligible areas: counted areas first, then the **largest lag** (`lagOf`, dailyAllocation.ts:496, on the shown levels), then the **oldest** `readyAt`, then the AXES order. A refresh round (AM §2.6) joins the same queue with lag + 1. |
| Retry waits | Unchanged: `retryWait(k)` = 3·2^(k−1) qualifying sessions in the area, ≥ `RETRY_FLOOR_H` (20 h) since the failed round, and fresh evidence (promotion.ts:66–70, :158–161). The planner never serves an area where `roundCountsNow` is false. |
| Supply | A round is served only when it can be completed now (§1.3 step 3), with spares. Otherwise the row keeps "Level N ready" and the planner tries the next eligible area. |
| Length | cold-takes and voice: about 3 minutes (3 warm-ups + 3 counted takes + briefs). fresh-items: about 3 minutes (1 lead-in + 4 items). unseen-blocks: about 3 minutes. Ear: DA's 3 first / 5 retry. |

### 1.3 The planner (pure)

New file `src/engine/roundPlan.ts`:

```ts
export interface RoundCand {
  course: CourseId; area: string; t: number; kind: RoundKind;
  refresh: boolean;          // AM §2.6
  items: RoundItem[];        // the counted takes, in order (empty = not served)
  spares: RoundItem[];       // ≤ 2, same rule; swapped in when an item turns out not countable (§1.4)
  leadIn: RoundItem | null;  // fresh-items / unseen-blocks: one seen item of the same mode at ≤ t−1
  minutes: number;
}
export type RoundItem =
  | { kind: 'drill'; levelId: string; exerciseId: string; tier: number; key: number | null; bpm: number; band?: true }
  | { kind: 'vocal'; ref: number; tier: number; timed: boolean }
  | { kind: 'fresh'; drill: Drill; mode: 'sight' | 'ear'; tier: number }
  | { kind: 'block'; level: number; key: number; tier: number }
  | { kind: 'ear-sprt' };
export function roundQueue(rows: readonly AreaRow[], ctx: RoundCtx): RoundCand[];   // eligible only, §1.2 order
export function roundItems(row: AreaRow, kind: RoundKind, ctx: RoundCtx): Pick<RoundCand, 'items' | 'spares' | 'leadIn'>;
export function nextRound(rows: readonly AreaRow[], ctx: RoundCtx, session: SessionRounds): RoundCand | null;  // the one call
```

`RoundCtx` = `{ course, items, sessions, now, route, deviceId, claimed: Set<string>, areaTakenThisSession: Set<string> }`. `route` is the device's input route (`{ midi, mic, band, blockRoute }`). `SessionRounds` = this session's round records (open, ended, or deferred by Later), read from the round log.

**`roundKindOf(course, area, ctx?)`** (promotion.ts:46) becomes route-aware (M10). For `improv` it returns `unseen-blocks` only when `t ≥ TRANSFER_FROM` (2) and `ctx.route.blockRoute`; otherwise `cold-takes`. All other areas are unchanged. The kind is written on the record, and the reader never re-derives it.

**Step 1, eligible (B4).**
- `row.round` is set.
- `row.round.countsNow` is true.
- No record of this area in `session` is open or deferred.
- `roundPending(course, area)` is null.

`countsNow` is computed in progressView.ts by the new export:

```ts
// promotion.ts — the one gate. passedRound uses it for every try; the planner asks it for `now`.
export function roundCountsNow(i: PromotionIn, t: number, now: number): boolean;
```

`roundCountsNow` holds exactly when a passing try at `now` would be accepted by `passedRound`. The checks:
- `readyAt(t)` is set;
- the session of `now` (the current session, or a new one if `now` is ≥ `COLD_GAP_MS` after the last take) comes after the ready session;
- after k failed tries at t: `between(failedSess, cur) ≥ retryWait(k)`, `now − failedAt ≥ RETRY_FLOOR_MS`, and `fresh(t, failedAt, now)`.

`passedRound`'s skip conditions (promotion.ts:152, :155–160) are refactored into the private `tryGate`, which both call. One rule, two callers.

**Step 2, order:** §1.2.

**Step 3, items.**
- **cold-takes.** Candidates are the passed exercises at tier ≥ t (the sticky `passed` map), each in a passed key. Drop an exercise if any of these holds:
  - it had any take this session;
  - its last take was less than `COLD_GAP_MS` ago;
  - it is in `claimed`;
  - its family is `da-warm`'s rotation family today.

  Compose 3 with `composeColdRound(cands, t, opts)` (new, areaRound.ts): ≥ 1 at exactly t, ≥ 2 keys where keyed, Technique's `needSubs`. Prefer the key not played for longest (AM §4). Add one band take when `route.band` and the tier is band-capable (AM §3.8). Tempo: the exercise's target (`itemTargetBpm`; `rungBpm` for a rung). Then pick ≤ 2 spares that keep the composition valid if swapped for any one item. With fewer than 3 items, nothing is served (`[]`).
- **fresh-items, Sight-reading:** `readingRoundDrills(course, items, t, order, day)` (progressView.ts:445), 4 items plus 1 spare. The lead-in is one seen excerpt at ≤ t−1. With fewer than 4 items, nothing is served.
- **fresh-items, By ear:** new `byEarRoundDrills(course, items, t, seed)`: 4 phrases at tier ≥ t whose fingerprint was never heard (AM §1.2 `seen`), salted kinds first (AM §3.4). With fewer than 4, nothing is served, and `supplyGap(course, 'byear', t)` is logged for stage 5.
- **unseen-blocks:** §3.4.
- **voice cold-takes:** §1.8.
- **ear-sprt:** `roundOffer` (earLevel.ts) decides as today; the planner only places it.

**Composition check on read.** `composeColdRound` also exports `validComposition(takes, t, opts)`. The reader runs it on the record's counted takes (§1.6), so "what the planner serves" and "what counts" are one rule.

### 1.4 One round protocol, every module (M5, M6)

**The conflict it resolves.** A round take must be the exercise's session check (cold, or after exactly one light warm-up on it: `passCold`, ladder.ts:100; the `wu` path, ladder.ts:611–623). The owner also wants a warm-up before a known item's measured take (Q42, warmUp.ts). One protocol meets both, in **every** module, the daily workout included.

**The protocol** (pure state machine `src/engine/roundRun.ts`; the modules render it, the sim drives it):

1. **Brief** (`TaskBrief` round variant): title, subline, **Start**, **Later**. The count-in waits for Start, or for a MIDI note after 2.5 s (`brief-before-task`).
2. **Open the record** at the first take. `RoundRecord` gets `status: 'open'`, `rid`, `startedAt` = that take's time, `items` = the served ids, and `kind`. It is written to the round row at once.
3. **Per item:**
   - **Known item** (drill or timed vocal): one **light own warm-up** at `warmUnder(reached, target)` (≤ 80 % and one mark under, warmUp.ts:50), passed to the writer as `kind: 'warm'` with `round: rid`. **No redo** (`WARM_REDOS` is skipped when `round` is set). A missed warm-up is never a round take and never a `not`. Then the **counted take** at the item's target, with `coldOk` and `round: rid`.
   - **Fresh item** (excerpt, phrase or block): no own warm-up, since warming would spend it. The round's **lead-in** (one seen item of the same mode at ≤ t−1) is played once before the first fresh item and is never counted.
   - **Untimed vocal item** (sustained pitch and the like): no own warm-up. The session's SOVT warm-up covers it.
4. **Countable check.** After each counted take the writer reports whether it wrote a `cold` entry, or a `checks` entry passing `passCold`, carrying `rid`. If neither (for example another device touched the item this session), the take stays ordinary practice and the runner swaps in a spare. With no spare left, the record is set to `abandoned` (no try). The runner then appends `{ exerciseId, key, tier, at, verdict }` to `record.takes`.
5. **End.** After the last counted take, the status is set from the record: `passed` or `failed` (§1.6 pass rule). The LevelUp line or `roundRetry` follows (§1.9).

**Session warm-ups stay where they are, on other material:**
- workout: `da-warm` (rubato, other material), then the round, then the review, doses, concepts and segments. The round goes before the review, because the review's due items may be round items.
- voice: SOVT, then the round.
- Ear: the SPRT round first (no `da-warm`, §4.3).

The planner puts `da-warm`'s exercise and family in `claimed`.

**Code changes.**
- `TakeOpts` gains `round?: string`. ladder.ts writes `rid` on the `cold` / `checks` entry it creates (types.ts:1260, :1263), and skips the warm redo for that item.
- `coldTakesOf` (areaRound.ts:43) stays for `coldFreshSince` (retry fresh evidence) only.

**Why this is safe.** The one-light-warm-up exception is already in the frozen pass rule (L-149, owner 2026-12-08). Nothing is re-tuned (`pass-rule-freeze`).

### 1.5 When the learner picked something, Later, Check now (M7)

> **Owner decision 2026-12-20 (SPEC-AREA-MEASURE v1.5 §2.4–§2.5).** A round is an exam, cold + random, offered the same
> session once ready; served before any take of a session it is folded in as the session's first takes (no brief, no
> Later). Check now and the end row serve a round whenever a cold one can be drawn now (items not played in the last
> 2 h); otherwise the round opens the next session ("Too few exercises rested for 2 hours: the check opens your next
> session"). The "no take in the area this session" gate is gone. A retry serves only the failed items
> (`RoundCand.kept`), after a fixed wait of 2 qualifying sessions and 20 h.
> Default 2026-12-20 (pending the owner): rule 4's pick is kept but is no exam item — it opens the round as its lead-in,
> never counted, outside the random draw; the brief says "Your pick first, not counted · then 3 exercises at random".

1. **Coach-picked sessions open with the round:** the workout, By key, By topic's coach pick, the path's next step, licks and Encore. Learner-picked material is never replaced without a tap: the brief comes first, with Start and Later. **Later** is never a miss.
2. **Later** defers the round to the **start of the next session**. It writes nothing to the round row; a deferred mark goes in local session state.
3. **End-of-session row** ("Level 3 check · Harmony · 3 min", one small Start, `minimal-app-buttons`): shown on the module's end screen **only when the deferred area had no take this session** (`areaTakenThisSession`). If the learner worked that area, the round simply waits for the next session.
4. **The picked exercise is itself a round item.** If the learner opens By topic on a family of the waiting area and the planner can compose the round **with** that exercise first, the round starts with it. The brief says "This counts toward your Level 3 check".
5. **Never before:** a teacher's assignment (`teacher-list`), a level test, a game, the piece coach's own run, or a live Encore performance. There the round can only be the end row (rule 3).
6. **By key leaves its key for the round.** A keyed round needs ≥ 2 keys (AM §4). The brief says so ("First a 3-minute check in other keys, then E♭"), and the key session resumes on its key.
7. **Check now** (the Skill map, the one manual entry) uses the same gate: `countsNow` and no take in that area this session. If the gate holds, it opens a session whose first block is the round. If not, a one-line note says "Ready next session" and nothing starts.
8. **Never a third offer** in one session.

### 1.6 A try is the announced round record (B1, B2, B3, Q2)

**Decided (owner Q2):** only rounds the app announced count. A try is a `RoundRecord`; nothing is read from the logs.

- **Storage:** the row `ax:<course>:log:round:<area>` (AM §5; Ear's row exists). Union by `id`. The status merge order is passed > failed > closed > abandoned > open. `takes` are unioned by `(exerciseId, at)`. The id (= `rid`) is `<deviceId>:<course>:<area>:<startedAt base36>`.
- **`RoundRecord` gains** `items?: string[]`, `v?: 1`, and on each take `tier?: number` and `at?: number`. No existing field changes.
- **Status on read (B2, m19):** `roundStatus(rec, sessions, now)` (pure, promotion.ts).
  - A record already `passed`, `failed`, `abandoned` or `closed` stays as it is.
  - An `open` record whose session has ended (a later take ≥ `COLD_GAP_MS` after its last take, or `now` ≥ last take + `COLD_GAP_MS`) becomes **`failed` if any counted take is not clean**, otherwise **`abandoned`**.
  - The closed status is written back at the next write of that row.
- **The try:** `recordTries(records, t, after, validate)`:
  - every `passed` / `failed` record of the area, with its counted takes at ≥ t, at a time > `after`, gives one `RoundTry`: `{ at: last take's at, pass, t: min tier }`;
  - a record whose takes fail `validComposition` (cold-takes) or number fewer than `READ_ROUND_N` (fresh-items) is skipped as malformed (logged, never a try).
  - **Pass rules:**
    - cold-takes and voice: ≥ `ROUND_CLEAN` (2) clean and no `not` (§1.7);
    - fresh-items: ≥ `READ_ROUND_PASS` (3) of 4 clean;
    - unseen-blocks: §3.4.
- **One try per session per area:** if two devices both announced a round in one session, the earlier `startedAt` counts and the other is closed with status `closed` on read.
- **Deleted:** `coldTakeTries`, `readingTries`, and the session-matching code behind them. `promote()`'s `tries` callback is `recordTries` for every instrument and voice area. Ear keeps its record-based SPRT reader.
- **Sessions for `promote()`:** unchanged (`areaSessions(played)`; `sessionsIn` for fresh). The try's `at` is a logged take, so it always falls inside a derived session. That removes the off-by-one (B3).
- **Migration:** none for data. Levels already promoted stay (rankHW is sticky). Hidden failed tries vanish, so a wait can only shorten. The `shownHW` snapshot (AM §5 step 1) stays the floor. Tests that built tries from logs are rewritten to write records (`rrOneLayer`, `areaMeasure`).

### 1.7 Verdict in the cold log (H13)

`ItemState.cold[]` and `checks[]` gain `v?: 'clean' | 'almost' | 'not'` and `rid?: string` (types.ts:1260, :1263), written by `applyTake` (ladder.ts:617, :623). The runner copies `v` into `record.takes[].verdict`. The cold-takes pass becomes AM §4's full rule: **≥ 2 clean and none `not`**. This is AM §4 as decided, not a new tuning.

### 1.8 Voice rounds (H8, AM M5, M13)

- `'voice:*'` leaves `ROUND_PENDING` (promotion.ts:58–62).
- **Voice cold-takes:** the planner composes 3 vocal levels at ≥ t (≥ 1 at t). A level is a candidate when it had no take this session and its last take was ≥ `COLD_GAP_MS` ago. Clean = `score ≥ lv.pass` (expression levels: and not `agc`). The voice area is not keyed. Timed items get the light own warm-up; untimed ones do not (§1.4 step 3).
- `voiceRows` (progressView.ts:563) calls `promote()` with `recordTries`. `readyAtOf` reads the warm records (voicePasses.ts:123). `voiceWarmAt`'s day logic (voicePasses.ts:106) is replaced with sessions (`sessions-not-days`).
- **Voice Sight-reading:**
  - **Adapter:** `vocalReadAttempts(vocalTakes)` maps a sung reading take to `{ at, clean, tier, fp }`, so `readingRow` can read it.
  - **Generator:** `vocalReadExcerpts(t, seen, seed)` writes app-made diatonic practice melodies for the tier's reading level (owner 2026-11-27 clarification) and records fingerprints.
  - The round is fresh-items. The warm repeats of one level stop feeding its rank (AM §3.11).
  - Voice reading has no T0–T1 content (§5.1), so voice `reach-read` is tagged **wave 4**.
- **Migration:**
  - The `shownHW` snapshot comes first (AM §5 step 1), with a dry run on the two calibration accounts. No shown voice level may fall.
  - Tiers above the snapshot wait for their round.

### 1.9 Strings (`src/engine/levelLabel.ts` catalogue, every locale through the i18n catalogues, `i18n-status`)

| Key | en | he |
|---|---|---|
| `roundBrief` | Level {n} check · {Area} | בדיקת רמה {n} · {Area} |
| `roundBriefCold` | 3 exercises, each after a light warm-up · about 3 min | 3 תרגילים, כל אחד אחרי חימום קל · כ־3 דק׳ |
| `roundBriefRead` | 4 new excerpts · about 3 min | 4 קטעים חדשים · כ־3 דק׳ |
| `roundBriefEar` | 4 new phrases by ear · about 3 min | 4 משפטים חדשים מהשמיעה · כ־3 דק׳ |
| `roundBriefBlock` | 3 short solos on new keys · about 3 min | 3 סולואים קצרים בסולמות חדשים · כ־3 דק׳ |
| `roundBriefVoice` | 3 sung items, each after a light warm-up · about 3 min | 3 פריטי שירה, כל אחד אחרי חימום קל · כ־3 דק׳ |
| `roundOtherKeys` | First a 3-minute check in other keys, then {key} | קודם בדיקה של 3 דקות בסולמות אחרים, ואז {key} |
| `roundCounts` | This counts toward your Level {n} check | זה נספר לבדיקת רמה {n} |
| `roundStart` / `roundLater` | Start / Later | התחלה / אחר כך |
| `roundEndRow` | Level {n} check · {Area} · {m} min | בדיקת רמה {n} · {Area} · {m} דק׳ |
| `roundNextSession` | Ready next session | מוכן בתרגול הבא |
| pass / fail | the existing LevelUp line / `roundRetry` | existing |

`{Area}` renders through `AxisName` (English in every locale, SM D10); in an aria-label use `axisNameText`. textFit (§7.6) covers every key at 320 px with the longest area name ("Chord-melody", "Sight-reading").

### 1.10 Files

| File | Change |
|---|---|
| `src/engine/roundPlan.ts` (new) | §1.3. Pure. |
| `src/engine/roundRun.ts` (new) | §1.4 protocol state machine. Pure. Used by every module and by the sim. |
| `src/engine/promotion.ts` | `roundCountsNow` + private `tryGate`; `roundStatus`; `recordTries`; route-aware `roundKindOf`; `ROUND_PENDING` minus voice and improv; `RoundRecord` fields; delete `readingTries`. |
| `src/engine/areaRound.ts` | `composeColdRound`, `validComposition`; delete `coldTakeTries`; `coldTakesOf` kept for `coldFreshSince`; header comment rewritten (:7–12). |
| `src/engine/progressView.ts` | `row.round.countsNow`; records into `promote()` for instrument, reading and voice rows; voice reading via the adapter. |
| `src/storage/axisRows.ts` | instrument and voice round rows (Ear's merge reused, takes union). |
| `src/engine/drills/ladder.ts`, `types.ts`, `warmUp.ts` | `v` and `rid` on entries; `TakeOpts.round`; no redo with `round`. |
| `src/engine/voicePasses.ts` | `voiceWarmAt` in sessions; `vocalReadAttempts`; vocal round take validity. |
| `src/engine/content/vocalRead.ts` (new) | `vocalReadExcerpts`. |
| `src/engine/dailyAllocation.ts` | `AllocInput.round?: { minutes }` in the fixed cost; `LineKind` `'round'`; `sessionOrder` puts it after `warm`. |
| `src/ui/dailyPlan.ts` | `daPlan` asks `nextRound`, adds block `da-round` (target `{ kind: 'round', cand }`), claims its levels. |
| `src/engine/workout2.ts` | `BlockTarget` `{ kind: 'round' }`; `targetKey`. |
| `src/ui/sessionRound.ts` (new) | `useSessionRound(course, module)`: planner, runner, Later state, end row. Used by keyCoach / coach hosts, licks, Encore, the path runner, the workout and the voice and fresh hosts. |
| `src/ui/TaskBrief.tsx` | round brief variant. |
| `src/ui/Workout.tsx`, `SessionEnd.tsx`, `DrillSummary.tsx` | end row (§1.5 step 3). |
| `src/ui/SkillMap.tsx` | Check now through the gate (§1.5 step 7). |
| `src/ui/App.tsx` | remove the separate Reading round entry (:3333–3344) and the Ear round card's own start path (:5189, :5473); both open a session whose first block is the round. |

### 1.11 Acceptance tests

| Id | File | Asserts |
|---|---|---|
| `rf-compose-same` | tests/roundPlan.test.ts | 500 generated learners: a round served by `roundItems` and played clean through `roundRun` gives exactly one passing try; with 2 `not`, one failing try. **Mixed sessions:** the same session also holds 3 other cold takes of passed exercises, clean when the round is dirty and dirty when it is clean. The try follows the round only. |
| `rf-record-only` | same | 3 cold passed takes with no record → no try, no wait change. The same takes inside a record → one try. A round take plus a non-round take of the same exercise → only the `rid` one counts. |
| `rf-rid-match` | same | the round take is the area's first take of a session (workout path). The record's try lands in that session, never the previous one (B3). |
| `rf-quit-losing` | same | an open record from an ended session: one `almost` → failed (retryWait 3); one `not` → failed; only clean takes → abandoned, no try; app killed mid-round (no write after take 1) → closed on read the same way. |
| `rf-eligible-oracle` | same | 1000 random `PromotionIn` states × `now`: `roundCountsNow(i, t, now)` ⇔ (appending a passing try at `now` makes `promote()` return level ≥ t). Covers ready-this-session, retry floor, retry wait and no fresh evidence (B4). |
| `rf-warm-ok` | same | the item after one light own warm-up counts; a missed warm-up is not redone and the counted take still counts; a warm-up at 90 % voids it (spare swapped in); the `da-warm` exercise is never a round item. |
| `rf-swap-spare` | same | an item touched on another device → the spare is served; no spare → abandoned, no try. |
| `rf-order` | same | larger lag first; ties by oldest ready; 2 rounds only from 40 min; Ear at most 1 per session. |
| `rf-supply` | same | 2 passed exercises at t → no round; the row still reads "Level t ready". |
| `rf-kind-route` | same | improv: L1 → cold-takes; L2 with blockRoute → unseen-blocks; L2 keys without MIDI, guitar, bass, voice → cold-takes. The record keeps its kind on another device. |
| `rf-verdict` | same | new entries: ≥ 2 clean and one `not` fails. |
| `rf-every-module` | tests/roundModules.test.ts | the same state opens the round first, **through `roundRun`**, in the workout, By key, By topic, licks, Encore and the path. Never before an assignment, a level test or a game. The take sequence is identical in every module (warm-up, counted, …). |
| `rf-later` | same | Later → next session start. End row only when the area had no take this session. Not offered a third time. |
| `rf-check-now-gate` | same | Check now after working the area this session → "Ready next session", no round; in a fresh session → the round. |
| `rf-voice-round` | tests/voiceRound.test.ts | voice areas promote only through records; no shown voice level falls under the snapshot (dry run on the 2 account fixtures); `vocalReadAttempts` feeds `readingRow`. |
| `am-one-round` (existing) | tests/areaMeasure.test.ts | `ROUND_PENDING` = Ear only. |
| `rrOneLayer` (existing) | tests/rrOneLayer.test.ts | fixtures write records. |

### 1.12 Risks

- **Fatigue at a next-session start** is a harder test, not an inflated one (`sessions-not-days`). Accepted.
- **Supply on sparse areas** (keys Reading T4, T5, T7): never served. The sim reports "waiting, unservable"; wave 2 fills it.
- **A round spends one cold take per item**, which is the same evidence spaced review wants. The review reads the round take as its check.
- **Rounds take a little longer** (3 min, not 2) because of the per-item warm-up. This is the owner's warm-up rule (Q42) applied uniformly. The unified-engines target of "about 2 minutes" was for the playing time, which is still about 2 minutes.

---

## 2. Stage 2 — one family→area map

### 2.1 Behaviour

One table decides, for every course, the area of every family and level. The rank, the daily plan, the drills hub, the snapshot, the week strip, the channels and the achievement test all read it. **Area ids are the AXES ids**, already the stored rank ids (`ax:<course>:…:<area>`). The DA section ids `tone`, `rhythm`, `groove`, `styles` are retired.

### 2.2 The table

New file `src/engine/areaMap.ts`. It absorbs `axes.ts`'s data, **including `LEVEL_HOME`** (axes.ts:106), which it extends; there is no second level table (m17). `axes.ts` keeps thin re-exports for one release (guard `am2-no-old-maps`).

```ts
export interface AreaDef {
  id: string; name: string; def: { en: string; he: string };
  families: string[];                 // primary families (one area per family, SM §3.0)
  coverage?: string[];                // minutes count here; never rank
  repertoire?: true; gated?: true;
  da: { share: Record<StyleGroup, number>; floor: number; host: AxisHost; weekly?: number };   // DA §3.3
}
export const AREA_MAP: Record<CourseId, AreaDef[]>;
export const LEVEL_HOME: Record<string, string>;   // level id → family (SM §3.6 moves + generated rows, rule 7)
export function areaOf(course: CourseId, family: string, levelId?: string): string | null;
export function primaryArea(course: CourseId, levelId: string): string | null;   // rule 10
export function areaGlyph(course: CourseId, area: string): ChromeKey;          // §7
export function legacyAreaId(course: CourseId, id: string): string[];           // §2.4
```

**Rules:**
1. **AXES wins** where axes.ts, courseSections.ts and daHome.ts disagree.
2. **Families each map missed:**

| Family | Area | Why |
|---|---|---|
| `k-switch` | keys **technique** | scale technique; can only raise the rank |
| `d-trade` | drums **form** | soloing / trading over a form |
| `k-classic` | keys **repertoire** (as AXES) | it leaves Touch's dose |
| `licks` | **coverage** of improv (keys, guitar, bass) | minutes count; never ranks |
| `k-keylick` | keys **repertoire** (as AXES) | unchanged |

3. **Solo piano and Chord-melody become DA areas** with DA §3.3's shares (keys `solo`; guitar `chordmelody`).
4. **Guitar `rhythm` splits** into `time` (`g-meter g-riff g-prog`) and `comping` (`g-rhythm g-jblues g-brazil g-guajeo g-soul`), with DA §3.3's separate shares. `g-scales` and `g-arps` are technique.
5. **Bass `groove` → `time`.** `b-scale`, `b-up-scales` → technique. `b-tune`, `b-gig` → repertoire.
6. **Drums use the six AXES areas.** `styles` folds into `grooves`; "Reading & ear" splits into `reading` and `byear`; `d-synco` is grooves.
7. **The 3rds refinement (m18):** a `k-sharm` / `g-harm` level goes to technique only when **every** spec in it (`l.specs.every`, as stages.ts:629 does) has kind `hl-line`, `hl-3b` or `hl-3t`. These levels become generated `LEVEL_HOME` rows at module load. A mixed level stays in Harmony.
8. **Hear-and-continue cells** (daHome.ts:68): a cell rule, which moves to `cellAxis` (dailyPlan.ts:273).
9. **Ear** keeps `EAR_TIER` as its table; `areaOf('ear', topic, 'topic:level')` reads it. **Voice** keeps `voiceAxisOf` on the voice families plus the `vocal:<ref>` rows of `LEVEL_HOME`.
10. **Identical material (H12):** a pass record of an aliased level (`materialAlias.ts`) counts only in `primaryArea` (the area of the alias set's first member in catalogue order). The other area still gets the minutes. This joins Q12's union over `materialAlias` twins (ebf5eca18).
11. **Read-time area filter (M8):** progressView.ts:257 and axisRank.ts's stored-pass input keep a stored record only when `primaryArea(course, levelOf(exerciseId)) === axis.id` (rung, `blk:` and transfer ids map through their level; unknown ids are kept, which is today's behaviour). A level that moved area stops counting in its old area at once. Shown levels hold by the snapshot.

### 2.3 Files

| File | Change |
|---|---|
| `src/engine/areaMap.ts` (new) | the table, `LEVEL_HOME` (moved and extended), `areaOf`, `primaryArea`, `areaGlyph`, `legacyAreaId` |
| `src/engine/axes.ts` | re-exports for one release; then deleted |
| `src/engine/courseSections.ts` | **deleted**; `courseFamilies(course)` moves to areaMap (same union: test) |
| `src/engine/daHome.ts` | **deleted**; `homeAxisOf` → `areaOf` |
| `src/engine/dailyAllocation.ts` | `BASE` / `ORDER` from `AREA_MAP[course][i].da`; `defaultHostOf` from `da.host`; `'tone'` → `'touch'` (`blockAxis`, `sessionOrder` :478) |
| `src/engine/progressView.ts`, `axisRank.ts` | rule 11 filter |
| `src/ui/dailyPlan.ts` | `axisName` (:135) → `AxisName`; `areaOfFam` (:191) → `areaOf`; `cellAxis` (:273) → `areaOf` + the ear-cell rule |
| `src/ui/drillAreas.ts`, `snapshot.ts:195`, `weekStrip.ts:121` (`skillAreaOf` deleted), `drills/achievement.ts:67` | read areaMap |
| `src/ui/Stats.tsx`, `App.tsx`, `Drills.tsx`, `EarVocab.tsx`, `LickTrainer.tsx`, `snapshotInputs.ts`, `TheoryHelp.tsx` | imports |

### 2.4 Data migration (no level or item id changes)

| Stored data | Migration |
|---|---|
| `ax:<course>:…` rows | **none** (same ids); rule 11 filters on read |
| `toneturn.daCover` | on read via `legacyAreaId`: keys `tone→touch`; guitar `rhythm→[time, comping]` (both marked, at most one extra count this week); bass `groove→time`; drums `groove→grooves`, `styles→grooves`, `reading→[reading, byear]`. Written back in new ids at the next `noteCover`. |
| a saved `WorkoutRun` with section ids in `focus` / `target.axis` | `legacyAreaId` on load |
| snapshots (`keys:tone`, guitar `rhythm`, …) | readers normalise. Guitar `rhythm`'s value is **copied to both `time` and `comping`, marked `legacy: true`** (m23); stored snapshots are not rewritten |
| `logAreaDay` / `waitAsked` | unchanged (path domains) |
| `shownHW` snapshot | taken **before** rules 7, 10, 11 ship (AM §5 step 1; step 0 of chunk K1 if missing) |

### 2.5 Acceptance tests

| Id | Asserts |
|---|---|
| `am2-one-map` | no `src/` import of `courseSections` or `daHome`; no family literal list outside areaMap.ts |
| `am2-every-family` | every family of every catalogue has exactly one area or is coverage |
| `am2-same-union` | `courseFamilies` after = before |
| `am2-rank-plan-agree` | for every level id: rank area = plan cell area (3rds rows included); **and for stored records**: a fixture with records of every moved level (3rds, `k-switch`, `d-trade`, `k-classic`, aliases) counts each in exactly its current primary area (M8) |
| `am2-thirds-mixed` | a level mixing `hl-3t` with a non-3rds kind stays Harmony |
| `am2-legacy-ids` | old CoverLog / saved run / snapshot read back in new ids; guitar `rhythm` → both, `legacy` set |
| `am2-no-fall` | the 2 calibration fixtures: every shown level after ≥ before |
| `am2-alias-once` | `k-tex-14` / `k-harm-8` counts once in rank, minutes in both |
| `rrOneLayer` (existing) | `COURSE_SECTIONS` import goes; doses read `touch` |

### 2.6 Strings

The plan's block names render through `AxisName` (SM D10). No new strings.

### 2.7 Risks

- **Hebrew plan shows English area names:** SM D10 as approved; covered by the screenshot review.
- **Guitar split** adds one area to a 25-minute plan. The sim re-checks the weekly counts.
- **Moving 3rds levels and the M8 filter** shift some evidence. Shown levels hold by the snapshot; `am2-no-fall` guards.

---

## 3. Stage 3 — improvisation evidence

### 3.1 Behaviour

1. **Block takes.** A studio take is a **block take** when all of these hold:
   - it is over an `IMPROV_LEVELS` chart (charts.ts:387) in that level's key or a transposed key (`chartInKey`), in mode `rules`, `phrasing`, `trade`, `scales` over a level chart, or **`check`** (§3.4);
   - the level's rule cards were checked (`checkCard`, ImprovStudio.tsx:284);
   - it was played on the course's instrument input (MIDI on keys);
   - it has ≥ 8 notes and covers ≥ 1 chorus (trade: all 3 rounds).

   `vary`, `useit`, My charts and standards stay XP and rating only.
2. **Clean** (AM §3.5): every rule card passes; score ≥ 0.60 (block tiers T1–T3), 0.65 (T4–T5), 0.70 (T6–T8); line novelty < 0.8 against the level's earlier counted takes (`lineKeyOf`).
3. **Fresh:** the first block take of a level in a key never played at that level has weight 1; later takes count by freshness weight w (AM §1.2), or 0 for a repeated line.
4. **Records:** each block take appends to `improvLog` (`ax:<course>:log:improv`: `{takeId, at, level, key, score, cardsPass, fresh, src, lineKey, rid?}`). `FRESH_PASS` over the weighted attempts per block tier writes `blk:<course>:<T>` with `fresh: true, transfer: true`.
5. **`blk:` in the rank (M9, the better fix):** `blk:` records count in breadth at `XFER_WEIGHT` (0.5, axisRank.ts:49), exactly like transfer cells. They are **never required**. The `'transfer'` readiness condition is removed from `tierTest` (axisRank.ts:158–160), together with its `BLOCK_PREFIX` availability check, so no dead path remains.
6. **Transfer lives in the round.** From Level 2, where `blockRoute` holds on this device (keys with MIDI), the improv round kind is **unseen-blocks** (§3.4). This is the transfer evidence AM §3.5 wanted, and every learner meets it because the round is served in any module.
   - Without a block route (keys without MIDI, guitar, bass and voice: **owner Q4**), the improv round is cold-takes on the drill families, so the level rises from drills only.
   - The route is per device, like the band step. A level already passed on one device stays (rankHW sticky).
7. **No double credit:** the studio writes only block evidence; improv-family pass records come only from drill cells.

### 3.2 The improv segment in the daily plan

Today the segment opens the studio whenever it has ≥ 4 minutes (dailyPlan.ts:390). New rule, `improvSplit(m, studioSessions)`, where `studioSessions` = the course sessions since the last studio part (counted from the session ledger, never days: m20):

| Segment minutes m | Plan |
|---|---|
| m < 6 | improv-family cells only, except when `studioSessions ≥ 2` (every 3rd session): then studio only, if m ≥ 4 |
| m ≥ 6 | cells `max(2, round(0.4 m))` first, then the studio |
| an unseen-blocks round is the session's round | the round is played at the session start (§1.4), not in the segment |

Without a block route, the studio part stays practice (XP, rating) and the cells carry the rank.

### 3.3 Files

| File | Change |
|---|---|
| `src/engine/improvEvidence.ts` (new) | `isBlockTake`, `blockClean`, `lineKeyOf`, `lineSimilarity`, `blockFresh`, `blockTierOf(level)` (SM §4.6), `blockRoute(course, route)`, `heldOutKeys(level)`, `chartInKey(level, key)` (on `transposeChart`, charts.ts:187) |
| `src/ui/ImprovStudio.tsx` | `onTake` callers (:312, :362, :437, `rules` / `scales`) → `onBlockTake`; practice keys exclude `heldOutKeys`; `check` mode (fixed chart and key, no mode tabs, take button only) |
| `src/ui/axisWriters.ts` | the `improvLog` writer; the `blk:` writer |
| `src/storage/axisRows.ts` | `log:improv` row (union by `takeId`, newest 200) |
| `src/engine/axisRank.ts` | remove the `transfer` condition; `blk:` records enter as transfer-weighted |
| `src/engine/progressView.ts` | the improv row reads `blk:` records; route-aware kind via `roundKindOf` |
| `src/engine/promotion.ts` | `'*:improv'` leaves `ROUND_PENDING` |
| `src/ui/dailyPlan.ts` | `improvSplit` (:390) |
| `src/engine/credit.ts` | `MODULE_CREDIT.improvise` gains the block role |

### 3.4 The unseen-blocks round (M11)

- **Held-out keys:** per level, 3 keys chosen once by a fixed seed (level id), spread around the circle, never the chart's home key. Practice (studio, any mode) never serves them. Rounds use only them. 14 levels × 3 keys gives a supply of 42 level-keys; a level's held-out key is spent once it is used in a round.
- **When spent:** after all 3 keys of a level are used, the round falls back to any key not played at that level in the last 60 days (AM §2.6 forgetting window).
- **Items:** 3 block takes at tier ≥ t (≥ 1 at exactly t), each `{ level, key ∈ heldOutKeys }`, one chorus each (trade: 4 bars × 3). The lead-in is one seen chart at ≤ t−1 in a practised key.
- **Pass:** ≥ 2 of 3 clean (§3.1 rule 2), none with a failed card.
- **Served** by the planner; the modules open the studio in `check` mode through `roundRun`. Check-mode takes write `improvLog` with `rid` (M9).

### 3.5 Data migration

`improvBest` stays (never read by the rank). There is no back-fill. `improvLog` is a new row. No id changes.

### 3.6 Acceptance tests

| Id | Asserts |
|---|---|
| `im-block-writer` | a clean, novel MIDI `rules` take writes `improvLog`; after `FRESH_PASS`, `blk:keys:2` with `transfer` |
| `im-no-double` | a studio take writes no improv-family pass; a cell take writes no `improvLog` entry |
| `im-novelty` | the same line twice: the second is not counted; shifted by one beat: still the same line |
| `im-route` | on-screen keys, guitar, bass: XP only; the improv round is cold-takes there |
| `im-no-stall` | a keys MIDI learner who never opens the studio (drills only) still reaches improv L3: readiness from drill passes, the L2+ round via check mode |
| `im-heldout` | practice never serves a held-out key; a round uses only held-out keys; fallback after 3 uses |
| `im-split` | a 10-minute segment has ≥ 4 minutes of cells; at m < 6, studio every 3rd **session** |
| `im-round` | passes with 2 of 3 clean; fails on a failed card |

### 3.7 Strings

| Key | en | he |
|---|---|---|
| `improvNotCounted` | Same line as before · play something new to count it | אותו קו כמו קודם · נגנו משהו חדש כדי שייספר |
| `improvCheckMode` | Level {n} check · Improvisation | בדיקת רמה {n} · Improvisation |

### 3.8 Risks

- **The score is the studio's own score.** It decides "clean" only together with the objective rule cards; AM §7.3 calibrates it later.
- **Guitar, bass and voice** rank improvisation without in-context evidence until a microphone studio exists. Decided (Q4).

---

## 4. Stage 4 — doses from Level 0; drums and Ear on the daily plan; Repertoire share

### 4.1 Piano Time and Touch from Level 0 (H4)

- **Below area level 3:** normal segments with their DA share, floor 3, a lag, counted in the weekly count. The host is `family` (the area's gated levels up to the current one, today's `doseLevelsOf`, dailyPlan.ts:709).
- **From area level 3:** doses, as today (DA §3.4). The switch reads the area's **shown** level, so it never flips back.
- **Touch without MIDI:** not coverable; its share goes to the others; `not-measured` (AM §2.8).
- **Content:** keys Time T0–T1 = wave 1 (chunk K13). `dailyAllocation.ts:220`: `dose` only at area level ≥ 3.

### 4.2 Drums on the daily plan (H5)

- `DA_COURSES` (dailyAllocation.ts:15) adds `'drums'`. New `drumSource(c)` follows the pattern of `vocalSource` (dailyPlan.ts:467):
  - **Areas:** the six AXES areas with DA §3.3's drum shares.
  - **Hosts:** technique, coord, grooves and form use `family`; reading uses `sight` (one fresh `d-read` excerpt per session, the drum sight dose, H2); byear uses fresh `d-ear` items.
  - **Warm-up (m20):** `d-strokes` level 1 at `warmBpm(reached)` (`WARM_SHARE`, tempoRule.ts:59). It is a declared warm-up on other material and claimed by the planner.
  - **Lag** comes from drum area levels. The offer ceiling stays one tier above (`challenge-rises-without-rank`).
- The round line comes from §1 (the same `da-round` block).

### 4.3 Ear on the daily plan (H5, m22)

- `DA_COURSES` adds `'ear'`. New `earSource(c)`:
  - **Areas:** the six Ear areas, with DA §3.3's shares (Default / Exam prep).
  - **Hosts:** `strengthen` and review selectors on `EAR_AXIS_SKILLS` at the area's working tier. The game block follows `gameBlockMinutes`. The concept line serves the Ear path's next concept step.
  - **Warm-up:** none (DA rule 1 is instrument-only). Ear opens with the SPRT round when `roundOffer` offers one (at most one per session), otherwise with the review block, which is the warm-up of known material.
  - **Lag:** from `earAreaLevel`.

### 4.4 The classic workout is retired (owner Q3)

- `suggestWorkout` (workout2.ts:233), `suggestEar` (:396) and the drums branch (:440) are **deleted**, together with their registry row (offer/registry.ts:58).
- The `App.tsx:3850` caller becomes `daPlan`. `settings.dailyPlan === 'classic'` (dailyPlan.ts:85) is ignored on read and not rewritten; the setting row goes from Settings.
- Guard `da-no-classic`: no `suggestWorkout` symbol in `src/`.
- Any helper `suggestWorkout` exported to other callers (`techBlockOf`, `improvLevelToday`, …) stays if it has another caller. Otherwise it goes too (knip-style scan in the chunk).

### 4.5 Repertoire in jazz and pop (owner Q1)

- **Shares:** piano jazz 8, pop 8; guitar jazz 8, pop 8, taken proportionally from the other shares. `weekly: 1`: owed once a week, floor 4 minutes.
- **Host:** the piece coach on the learner's current piece or tune (`da.piece`, dailyPlan.ts:387), else the Repertoire block's tune (k-tune lead sheet) through the gate.

### 4.6 Files

| File | Change |
|---|---|
| `src/engine/dailyAllocation.ts` | `DA_COURSES` + drums, ear; area-level-gated `dose`; `weekly` per area |
| `src/ui/dailyPlan.ts` | `drumSource`, `earSource`; Time / Touch segments below L3; `'classic'` ignored |
| `src/engine/workout2.ts`, `offer/registry.ts` | deletions (§4.4) |
| `src/ui/App.tsx`, `Settings.tsx` | `daPlan` for every course; classic setting removed |
| `src/engine/areaMap.ts` | drum and Ear `da` rows; Repertoire shares |

### 4.7 Data migration

- A saved classic run of drums or Ear finishes as it is; the next session builds a DA plan.
- The drum and Ear cover logs start empty (`weekCover` treats missing areas as 14 days since).
- `settings.dailyPlan: 'classic'` is ignored.

### 4.8 Acceptance tests

| Id | Asserts |
|---|---|
| `da-time-touch-l0` | a keys MIDI learner at Time / Touch level null gets both segments (≥ 3 min) on ≥ 3 of 7 days at the daily preset; at level 3, doses |
| `da-drums` | every drum area is planned ≥ its weekly count over 4 weeks at the daily, 3× and 1× presets |
| `da-ear` | the same for Ear (Default, Exam prep); the SPRT round, when offered, is the first block; no `da-warm` |
| `da-no-classic` | no `suggestWorkout` in `src/`; `'classic'` reads as the DA plan |
| `da-rep-share` | keys jazz / pop and guitar jazz / pop plan Repertoire ≥ 1 time a week at the daily preset; no other area loses its weekly count |

### 4.9 Strings

No new strings (block names via `AxisName`). The Settings "Classic daily workout" string goes from every catalogue.

### 4.10 Risks

- **Ear has the most moving parts.** `da-ear` replays DA's da14–da16 harness rows in the app.
- **Drum sight dose:** `d-read` T0 is empty (wave 2); the dose starts at T1 until then.

---

## 5. Stage 5 — content gaps (list; written in waves)

### 5.1 The gaps (audit §1.0; re-run the tier probe at each wave start)

Legend: **missing** = no exercise at that tier; **thin** = 1 exercise; **by design** = intended.

| Course · area | Missing | Thin | Wave |
|---|---|---|---|
| keys Touch | T7, T8 | T0, T1, T6 | 3 (T7–T8, owner Q5), 4 (thin) |
| keys Time | T0, T1 | T3, T7, T8 | **1**, 4 (thin) |
| keys Comping | T0, T1 | — | **1** |
| keys Solo piano | — | T0 | 4 |
| keys Improvisation | — | T0, T1 | 4 |
| keys By ear | — | T1, T3 | 2 |
| keys Sight-reading | — | T0, T4, T5, T7 | 2 |
| guitar Time | T0, T8 | T7 | 3 (T8), 4 (T0) |
| guitar Harmony | — | T0, T1 | 4 |
| guitar Comping | T5–T8 | — | 3 |
| guitar Chord-melody | T0–T4 | — | **by design** (SM §4.5) |
| guitar Improvisation | T0, T1 | — | 4 |
| guitar By ear | T0, T8 | T1, T3 | 4 |
| guitar Sight-reading | T0, T6–T8 | T1, T4, T5 | 2 (T6–T8), 4 (T0, thin) |
| bass Improvisation | T0, T1 | — | 4 |
| drums Coordination | T0 | — | 4 |
| drums Fills & form | T0, T1 | T7, T8 | 4 |
| drums By ear | T0, T6–T8 | T4, T5 | 2 |
| drums Sight-reading | T0 | T4, T6–T8 | 2 |
| voice Pitch, Time | — | T4 | 4 (top 7 by design) |
| voice Range | T0, T1 | T4 | 4 |
| voice Sight-reading | T0, T1 | T2–T5 | 4 |
| voice Improvisation | T0, T4 | T1, T3, T6 | 4 |
| voice Expression, Harmony | probe at wave 4 start | — | 4 |
| Ear Rhythm | T7 | — | 4 |
| Ear Theory | T0 | — | 4 |
| Ear Improvisation | T4–T8 | — | 3 (T4–T6, owner Q5); T7–T8 decided after wave 3 |

### 5.2 Sources (verified theory; US public domain for pieces)

| Kind | Source rule |
|---|---|
| Exercises built from theory (scales, voicings, comping rhythms, time drills, reading patterns, rudiment combinations) | generated by the app from **verified** rules: ABRSM / Trinity syllabus requirements (facts, not text), the PAS rudiment list, standard jazz theory facts. Barry Harris and other named methods only where verified (`only-verified-theory`; open items go to docs/THEORY-QUESTIONS.md and to the owner as precise questions, never built on a guess). |
| Chord progressions, comping charts | allowed (progressions are not copyrightable, owner 2026-11-27); no copied reharm or voicing |
| Melodies, études, pieces, reading excerpts | **US public domain only** (`us-copyright-law`): published in the US before 1929, or otherwise PD in the US. Sources: OpenScore (CC0), Mutopia PD / CC BY; never CC BY-SA, MuseScore uploads or KernScores. Examples: Czerny, Burgmüller, Duvernoy, Philipp (pre-1929 US editions) for Touch; Carcassi Op. 60, Sor, Giuliani and Aguado for guitar reading; pre-1929 snare studies for drum reading; pre-1929 folk and hymn tunes for By ear. **Each file's US PD basis (first US publication year or edition) goes in its catalogue entry; an entry without one is not shipped.** |
| Sung practice melodies | app-written diatonic practice melodies that train one vocal element (owner 2026-11-27) |
| Licks | from the owner's rules only; flag any unclear rule origin |
| Never | Claude-composed tunes or pieces (`no-claude-composed-music`); copyrighted étude books or transcriptions |

Downloads follow the standing OK (`piece-downloads-standing-ok`); the file list goes to the owner before download (`classical-library`).

### 5.3 Waves (each wave = chunks of 2–3 h; each runs `course-change-checklist` and flips its sim tags)

| Wave | Chunk | Content |
|---|---|---|
| **1** (in the release) | **K13** | keys Time T0–T1 (pulse, quarter / eighth subdivision with click, rests, call-and-answer in time); keys Comping T0–T1 (whole- and half-note comping on I–IV–V, root position, with a band) |
| **2** (round supply) | W2a | keys Sight-reading T4, T5, T7 (+3 excerpt kinds each, generated from verified reading patterns) |
| | W2b | guitar Sight-reading T6–T8 (PD guitar studies); drums Sight-reading T0, T4–T8 (generated patterns + pre-1929 snare studies) |
| | W2c | By-ear supply: keys T1, T3; drums T0, T6–T8 (salted generators, PD tunes) |
| **3** (tops, owner Q5) | W3a | guitar Comping T5–T8 (drop 2 / drop 3 in rhythm, Freddie Green, bossa, comping over standards' changes) |
| | W3b | keys Touch T7–T8 (PD études: voicing and pedal at concert level; file list to the owner first) |
| | W3c | Ear Improvisation T4–T6 (rule-based call-and-response over changes); guitar Time T8. Then the owner decides Ear Improvisation 7–8 |
| **4** (beginners, thin tiers) | W4a | guitar Time / Improv / By ear / Reading T0–T1; bass Improv T0–T1 |
| | W4b | drums Coord T0, Form T0–T1; Ear Theory T0, Rhythm T7 |
| | W4c | voice Range / Reading / Improv T0–T1 (sung practice melodies); voice probe for Expression and Harmony |
| | W4d | the thin tiers across courses |

---

## 6. Stage 6 — the 180-day sim (a permanent test)

### 6.1 Files

```
tests/workoutReach.test.ts          the PR test (≤ 60 s, one worker)
tests/sim/reach/harness.ts          runDays(profile, seed, days)
tests/sim/reach/profiles.ts         learner and module profiles
tests/sim/reach/axisStoreMem.ts     in-memory AxisStore + round rows + improvLog (session-end writer semantics)
tests/sim/reach/waves.ts            SHIPPED_WAVES and the (course, area, assertion) → wave tags
tests/sim/reach/oracle.ts           the independent eligibility oracle (§6.4 reach-eligible)
tests/sim/reach/report.ts           docs/sim/workout-reach.txt
```

The full grid runs only with `REACH_FULL=1`.

### 6.2 Profiles

| Profile | Learner (measure/sim/learner.ts) | Modules |
|---|---|---|
| `talented` | θ0 = 1, rate 0.35, warmBoost 0.8, sdDay 0.6 | daily workout |
| `average` (full grid) | DEFAULT_LEARNER | daily workout |
| `slow` (full grid) | θ0 = −0.5, rate 0.12 | daily workout |
| `drills-pieces` (keys jazz, keys classical) | `talented` | no workout: By key 15 min + By topic on the least-recent area 10 min + piece coach 10 min; licks once a week |
| `dirty-cold` (keys jazz, M15) | `talented`, except that its **non-round** cold takes of passed exercises are forced `not`, while round takes follow p | daily workout + By key |
| `clean-cold` (keys jazz, M15) | `talented` with non-round cold takes forced clean and **round** takes forced `not` on 2 of 3 | daily workout + By key |

**PR test:** keys jazz, keys classical, guitar pop, guitar jazz, bass jazz, voice jazz, drums jazz, Ear default (`talented`, seed 1), plus `drills-pieces` × 2, plus `dirty-cold` and `clean-cold` (120 days each). **12 runs.**
**Full grid:** 8 courses × 3 profiles × 4 seeds, plus the 4 extra profiles × 4 seeds.

### 6.3 The loop (per run)

1. Fake clock: day d at 18:00 local; on 20 % of days (seeded), a second session at 21:00.
2. **At each session start, every profile asks `nextRound` exactly as the modules do and plays the round through `roundRun`** (the same protocol for workout and non-workout profiles; M6). Its takes go through the real writers with `round: rid`.
3. **Workout profiles:** `daPlan(ctx)` → for each block:
   - matrix, family and review cells: the coach's take order through `applyDrillTake`;
   - sight dose and fresh items: one fresh attempt each;
   - studio part: block takes through the stage 3 writer;
   - Repertoire: the piece coach plan API;
   - voice: vocal takes;
   - Ear: `EarTrial`s and the SPRT round.

   A block ends at its minutes.
4. **`drills-pieces`:** the key session (`keyCoach.ts`), the topic coach (`coach.ts`) and the piece coach.
5. Session end: `noteCover`; `courseAreas(course, sources)` with `axisStoreMem`; store `rankHW` and `passes`.
6. Record per area per day: level, `round.tier`, `countsNow`, `retryIn`, minutes, passes, rounds offered / started / passed / failed / abandoned, served tier, top tempo.

### 6.4 Assertions

Each assertion is checked per (course, area). An entry in `waves.ts` tags the pairs limited by content. A tagged pair runs as `it.fails` while its wave is not in `SHIPPED_WAVES`; when the wave's chunk lands, it adds the wave and the pair must pass. A tagged pair that passes early fails `it.fails`, which forces a re-tag. **No content-limited assertion can block the release, and none can silently pass.**

| Id | Assertion | Wave tags |
|---|---|---|
| `reach-l1` | every counted area with T0–T1 content has level ≥ 1 by day 60 | keys Time / Comping: 1 (in release); the T0–T1 pairs of §5.1 wave 4 |
| `reach-180` | every counted area has level ≥ min(4, material top) by day 180 | pairs whose tiers ≤ 4 are missing or thin: their wave |
| `reach-course` | the course level rises ≥ 3 times in 180 days | — |
| `reach-served` | an area with `countsNow` and supply (§1.3 steps 1, 3) is served within 3 sessions | — |
| `reach-served-counts` (M15) | **every started round yields exactly one try or none (abandoned / closed), over exactly `record.items`'s takes; every try `promote()` reads maps to one record** | — |
| `reach-rid-match` (M15) | every try's `at` falls in the session of its record's first take | — |
| `reach-eligible` (M15) | at every session start, for every area: planner-served ⇒ `oracle.countsNow`, where the oracle appends a synthetic passing try at `now` to the real `PromotionIn` and calls `promote()` (independent of `roundCountsNow`) | — |
| `reach-dirty-clean` (M15) | `dirty-cold`: promotions occur, with the same timing as `talented` ± 2 sessions; `clean-cold`: no promotion from rounds whose record failed, and the retry wait grows 3 → 6 | — |
| `reach-wait` | no area sits "ready, countsNow" > 21 days | supply-limited pairs: wave 2 |
| `reach-minutes` | no counted area gets 0 minutes in any 14-day window | — |
| `reach-read` | Sight-reading promotes at least once (keys, guitar, bass, drums, voice) | keys: 2; drums: 2; voice: 4 |
| `reach-improv` | keys Improvisation: ≥ 1 pass by day 60; ≥ 1 unseen-blocks round passed by day 120 | — |
| `reach-time-touch` | keys Time and Touch have a level by day 60 | Time: 1 (in release) |
| `reach-challenge` | the served tier or top tempo rises in every 14-day window until the material top | — |
| `reach-drills` | `drills-pieces`: every counted keys area ≥ min(3, top) by day 180, Repertoire and Improvisation included | — |
| `reach-no-fall` | no shown level ever falls | — |
| `reach-unservable` | report only: ready-but-unservable per area and tier, which feeds stage 5 | — |

Full grid adds: `average` ≥ min(2, top) in every counted area by day 180; `slow` keeps `reach-minutes` and `reach-served`.

### 6.5 Runtime budget

- Measure first (chunk K3): one `daPlan` + one `courseAreas` on day 90 of keys jazz.
- Per run ≈ 3–5 s; 12 runs ≈ 45–55 s on one worker. The two integrity profiles run 120 days.
- `courseAreas` runs once per session. No DOM, no audio.
- The test asserts wall time < 60 s and prints per-run times. If it is over, drop `drills-pieces` keys classical to the full grid first.
- `--maxWorkers=1`; never while the owner practises.

### 6.6 Seeds and determinism

`measure/sim/prng.ts`, seed = hash(course, profile, seed). Every `Date.now()` runs under the fake clock. `reach-stable`: two runs give the same report bytes.

### 6.7 Risks

- **One learner model for every area:** the sim checks reachability, not calibration.
- **Constants, never copies:** assertions read `ROUND_TAKES`, `retryWait`, `READ_ROUND_N` and the other constants (`pass-rule-freeze`).

---

## 7. The visual — area rings in the daily workout

### 7.1 Behaviour

- **The row:** at the top of the workout card, under the title, one glyph per area in today's plan, in session order, each in a thin ring filled with today's minutes against today's planned minutes.
- **A waiting round:** a small dot on the ring's top inline-end corner, shown when `round` is set, `countsNow` is true, and the round is in today's plan or deferred this session.
- **Blocks:** each block row carries its area glyph (16 px, no ring); a round block also carries the dot.
- **Debrief** (SessionEnd for a workout run): the same row with final rings. An area with < 30 s is hidden (`no-discouraging-zeros`); extra areas are shown; there are no dots; a passed round shows through the LevelUp line.
- **Minutes from every module today in this course** (`everything-connects`); planned minutes are the workout's.
- **Tap (M16):** the whole row is **one button** (min height 44 px). It opens a small popover listing each area: glyph, `AxisName`, "{m} of {M} min today", and "check waiting" where it applies. No navigation.

### 7.2 Layout and fit (M16)

- **Measure** the real inner width of `.wk-card.wk-plan2` (Workout.tsx:509) at 320 px in chunk K16, first step. By the CSS (path.css:767–776: 16 px padding, 1 px border) the inner width is `320 − 2·gutter − 34`; with a 16 px page gutter that is **254 px**.
- **Size:** ring 22 px outer, 2 px stroke, glyph 13 px; gap 3 px. Ten areas need 10·22 + 9·3 = **247 px ≤ 254**.
- **Cap:** `fit = floor((inner + 3) / 25)`. With more planned areas than `fit`, the row shows the first `fit − 1` and a "+N" chip of the same size; the popover lists all. It never wraps and never scrolls the page.
- **Height:** the row's visual height is 24 px inside the 44 px button, replacing the subtitle line, which is removed. The workout screen still fits 320 × 640 with no vertical scroll (`exercise-fits-one-screen`).

### 7.3 The component and the writers (M12)

`src/ui/AreaRings.tsx` (new):

```ts
export interface RingArea { area: string; doneMs: number; plannedMin: number; round: boolean }
export function AreaRings(p: { course: CourseId; areas: RingArea[]; mode: 'plan' | 'debrief'; lang: Lang; inner: number }): JSX.Element | null;
export function ringAreas(run: WorkoutRun, today: AreaMinutes, rows: AreaRow[], mode: 'plan' | 'debrief'): RingArea[];   // pure
export function ringFit(inner: number): number;                                                                          // pure
```

- **Glyphs:** a new Paper chrome family `src/ui/paper/art-chrome-area.ts`, with 22 keys `ar-<area>`: technique, rudiments, touch, time, harmony, comping, solo, chordmelody, improv, byear, reading, repertoire, lines, coord, grooves, form, pitch, range, expression, melody, rhythm, theory. They are drawn in the chrome cut (`icon-language-paper`). `areaGlyph` maps them (drums technique → `ar-rudiments`), and they also become the Skill map row icons.
- **Ring:** an SVG circle with `stroke-dasharray` from `min(1, doneMs / (plannedMin·60 000))`. Track `var(--line)`, fill `var(--ca)`, dot `var(--cae)`. Contrast ≥ 3:1 in both themes; no yellow on white.
- **`plannedMin`:** the sum of block minutes by `blockArea(b)`, which replaces `blockAxis`. The warm block counts in its rotation area, and the round block in its area.
- **`doneMs`:** a per-day, per-course, per-area local ledger `toneturn.areaMs` (14 days): `addAreaMs(course, day, area, ms)`. **Named writers**, each calling it with the take's active ms and `areaOf(course, family, levelId)`:
  1. `App.tsx take()`, the drill sink every drill module's `onTake` reaches (Drills.tsx:423, App.tsx:5948 / :5975 / :6009 / :6027 / :6236 / :6372), which covers By key, By topic, workout cells, path, licks, Encore and teacher-list;
  2. the vocal take writer (voice coach, `vocalTakes`);
  3. the Ear trial writer;
  4. the piece coach take writer (`piece/coach.ts`; Repertoire);
  5. the studio `onBlockTake` and its XP-only `onTake` (improv minutes);
  6. the fresh reading / by-ear attempt writer.

  Games write none. Routing these writers through `creditOf` stays AM's MC work; this spec adds only the ledger call.
- **`round`:** from `courseAreas` rows.
- **RTL, dark mode, motion and a11y:**
  - **RTL:** the row follows the document direction; the dot uses `inset-inline-end`; glyphs never mirror; popover minutes go in `<bdi dir="ltr">`.
  - **Dark mode:** colours only through the chrome ramp variables.
  - **Motion:** the ring grows over 300 ms (`grow`); nothing moves under `prefers-reduced-motion`.
  - **Accessibility:** the row button's `aria-label` is `ringRowAria`; the popover is `role="list"`, with each item labelled `ringAria` (+ `ringAriaRound`).

### 7.4 Strings (locale catalogues)

| Key | en | he |
|---|---|---|
| `ringRowAria` | Today's areas · show minutes | התחומים של היום · הצגת דקות |
| `ringAria` | {Area}: {m} of {M} min today | {Area}: {m} מתוך {M} דק׳ היום |
| `ringAriaRound` | , check waiting | , בדיקה ממתינה |
| `ringPop` | {m} of {M} min today | {m} מתוך {M} דק׳ היום |
| `ringMore` | +{n} | +{n} |

### 7.5 Files

`src/ui/AreaRings.tsx` (new), `src/ui/paper/art-chrome-area.ts` (new, added to `CHROME`), `src/ui/Workout.tsx`, `src/ui/SessionEnd.tsx`, `src/ui/dailyPlan.ts` (`blockArea`), `src/ui/workoutLog.ts` (ledger), the six writers above, `src/ui/SkillMap.tsx` (row icons), `src/engine/levelLabel.ts` and the catalogues, `src/paper.css` (ring classes).

### 7.6 Tests

| Id | Where | Asserts |
|---|---|---|
| paperChrome (existing) | tests/paperChrome.test.ts | the 22 new keys (renderer, parts, ramp, contrast) |
| `rings-math` | tests/areaRings.test.ts | fill; cap at 1; debrief hides < 30 s; extra areas shown; session order; dot only with `countsNow`; `ringFit(254)` = 10, `ringFit(230)` = 9 → 8 rings + "+N" |
| `rings-every-module` | same | **for every `ModuleKind` in credit.ts**, a take through that module's writer adds `areaMs` to its area; a game adds none; a module missing from the writer list fails the test |
| textFit (existing) | e2e/textFit.spec.ts | the workout and session end with rings, the round brief, the end row and the "Ready next session" note, with the longest area names, en + he, 320 / 390 / 1280: 0 findings |
| `rings-fit` | e2e/workoutRingsFit.spec.ts (new) | **on the real Today workout card** at 320 × 640 with 10 planned areas: one line (visual row ≤ 26 px), button ≥ 44 px tall, no horizontal page overflow, no vertical scroll; at the measured inner width; RTL: first area rightmost, dot on the left of its ring |
| `rings-glyph-every-area` | tests/areaRings.test.ts | every area of every course has an `ar-` glyph |
| screenshots | `critical-screenshot-review` | he + en, light + dark, workout and debrief; region-by-region check before merge |

### 7.7 Risks

- **Ten rings on piano look busy.** They are thin and monochrome; a 30-minute plan shows 6–8.
- **A full ring may read as a level.** It shows minutes only; levels stay on Progress.

---

## 8. Build order

All chunks merge into `skills-fix`, cut from `redesign-v2`. Every brief carries a hard stop of 3 h (`agent-timebox`). Run `npx tsc -b` before every commit. Each chunk runs only its related tests; the one full suite comes in K17 (`max-two-heavy-agents`). At most 3 chunks run in parallel. Estimates are real agent-hours; if a chunk passes its stop, it ends with a handoff note, not an overrun.

### 8.1 Chunks

| Chunk | Work | Needs | Est. | Done when |
|---|---|---|---|---|
| **K1** area map table | `shownHW` snapshot step 0 if missing; `areaMap.ts` (table, `LEVEL_HOME` moved, 3rds rows with m18, `primaryArea`, `legacyAreaId`); axes.ts re-exports; rule 11 read filter (M8) | — | 2.5 h | `am2-every-family`, `-same-union`, `-rank-plan-agree` (incl. stored), `-thirds-mixed`, `-alias-once`, `-no-fall` green |
| **K2** map switch-over | every reader on areaMap; delete courseSections / daHome; DA BASE from the map (Solo piano, Chord-melody, guitar Time / Comping, drums, Ear rows without wiring them); legacy ids incl. m23 | K1 | 2.5 h | `am2-one-map`, `-legacy-ids`, `rrOneLayer` green |
| **K3** sim harness | harness, profiles (all 6), `axisStoreMem`, oracle, `waves.ts`, report; every assertion as expected-fail tagged with its chunk or wave; measure one plan | — (runs on current code; AXES ids are stable) | 3 h | runs < 60 s; baseline report under docs/sim/ |
| **K4** round record core | `RoundRecord` fields; `rid` + `v` on ladder entries; `TakeOpts.round` (no redo); `roundStatus`; `recordTries`; `roundCountsNow` + `tryGate`; delete `coldTakeTries` / `readingTries`; round rows in axisRows | — | 3 h | `rf-record-only`, `-quit-losing`, `-eligible-oracle`, `-verdict` green; `rrOneLayer` / `areaMeasure` fixtures write records |
| **K5** round planner | `roundPlan.ts`; `composeColdRound` / `validComposition`; route-aware `roundKindOf`; `countsNow` on `AreaRow`; reading + `byEarRoundDrills` items; spares, lead-in | K4 | 2.5 h | `rf-compose-same`, `-order`, `-supply`, `-kind-route` green |
| **K6** round runner | `roundRun.ts` (§1.4 protocol, countable check, spare swap, record writes) | K4, K5 | 2.5 h | `rf-warm-ok`, `-swap-spare`, `-rid-match` green; K3's `reach-served-counts`, `-rid-match`, `-eligible`, `-dirty-clean` flipped green |
| **K7** rounds in modules | `useSessionRound`; TaskBrief variant; Later / next-session / end row / Check now gate; `da-round` block in `daPlan` + DA round line; App.tsx entry clean-up; strings §1.9 | K2, K6 | 3 h | `rf-every-module`, `-later`, `-check-now-gate` green; `reach-served`, `-wait` (untagged pairs) green |
| **K8** voice rounds + vocal reading | §1.8: voice out of `ROUND_PENDING`; `voiceRows` via records; `voiceWarmAt` sessions; `vocalReadAttempts`; `vocalReadExcerpts`; dry run on 2 accounts | K6 | 3 h | `rf-voice-round` green; voice `reach-read` stays tagged wave 4 |
| **K9** improv evidence engine | `improvEvidence.ts` (incl. `heldOutKeys`, `chartInKey`); `improvLog` row + writer; `blk:` as transfer-weighted; remove the `transfer` condition; improv out of `ROUND_PENDING` | K4, K5 | 2.5 h | `im-block-writer`, `-no-double`, `-novelty`, `-heldout` green |
| **K10** studio wiring | `onBlockTake`; `check` mode; held-out keys out of practice; `improvSplit` by sessions; unseen-blocks items in the planner | K7, K9 | 3 h | `im-route`, `-split`, `-round`, `-no-stall` green; `reach-improv` green |
| **K11** drums + Ear on DA, classic retired | `drumSource`, `earSource`; `DA_COURSES`; delete `suggestWorkout` + registry row; App / Settings | K2, K7 | 3 h | `da-drums`, `-ear`, `-no-classic` green |
| **K12** Time / Touch below L3, Repertoire share | §4.1 engine; §4.5 shares + `weekly` | K11 (same files, sequential) | 2 h | `da-rep-share` green; `da-time-touch-l0` green except the content-tagged Time pair |
| **K13** wave 1 content | keys Time T0–T1, keys Comping T0–T1; course-change checklist; `SHIPPED_WAVES` += 1 | K12 | 2.5 h | `da-time-touch-l0`, `reach-time-touch`, wave-1 `reach-l1` pairs green |
| **K14** area-ms ledger | `areaMs` ledger; the six named writers; `blockArea` | K2 | 2 h | `rings-every-module` green |
| **K15** area glyphs | 22 `ar-` Paper chrome glyphs; Skill map row icons | — | 3 h | paperChrome, `rings-glyph-every-area` green; glyph sheet he/en light/dark reviewed |
| **K16** AreaRings UI | measure inner width; `AreaRings`, `ringFit`, popover; Workout + SessionEnd; strings §7.4; textFit; screenshots | K7, K11, K14, K15 | 2.5 h | `rings-math`, `rings-fit`, textFit 0 findings; screenshot review done |
| **K17** integration and release gate | all untagged sim assertions green; full suite once; one review round; `critical-screenshot-review`; release skill | all | 2 h | `definition-of-done`: full suite + CI green + own piano screen look + one review |

**Lanes** (≤ 3 in parallel):
- Lane 1: K1 → K2 → K11 → K12 → K13.
- Lane 2: K4 → K5 → K6 → K7 → K10.
- Lane 3: K3 → K15 → K8 (after K6) → K9 (after K5) → K14 (after K2) → K16.

Then K17. Critical path: K4 → K5 → K6 → K7 → K11 → K12 → K13 → K17 ≈ 20 h of agent time.

**After the release:** W2a–c, W3a–c, W4a–d (§5.3), each 2–3 h, each ending with its `SHIPPED_WAVES` bump and the stage 6 run.

### 8.2 Dependency checks (M14)

- Every "Needs" above is a code dependency, not an ordering preference. No chunk's tests depend on a later chunk: unshipped sim assertions are expected-fail with the tag of the chunk that flips them.
- K2 wires the DA rows for drums and Ear into the map but not into `DA_COURSES`. K11 turns them on.
- K7 adds `da-round` to `daPlan` for the four DA courses. K11's drum and Ear sources inherit it.
- Content waves 2–4 can never break the release CI (§6.4 tags).

---

## 9. Red team (round 1 self-pass + round 2 external; holes closed in the text)

| Attacker | Attack | Fix (where) |
|---|---|---|
| Adversarial learner | Plays cold, presses Start only if those went well | a try is the record; earlier cold takes are not in it (§1.6) |
| Adversarial learner | Pre-warms the area for 30 min in By key, then Check now / Later-row | the gate: no take in the area this session, else next session (§1.5) |
| Adversarial learner | Quits after a miss, or after an `almost` | open record from an ended session with any non-clean take = failed (§1.6) |
| Adversarial learner | Kills the app mid-round | close-on-read (§1.6) |
| Adversarial learner | Ignores rounds, hoping stray cold takes promote him | only records count (owner Q2) |
| Adversarial learner | Presses Later forever | allowed; offered each session start |
| Adversarial learner | Same studio line every day | novelty < 0.8, weight 0 (§3.1) |
| Adversarial learner | Practises the held-out keys in the studio | practice never serves them; a take in them outside a round is XP only and marks the key spent (§3.4) |
| Adversarial learner | Micro-sessions 2 h apart to shorten the wait | `RETRY_FLOOR_H` + qualifying sessions, checked by the one `tryGate` |
| Engine | Planner serves a round `promote()` will ignore | `roundCountsNow` shared; `rf-eligible-oracle`, `reach-eligible` |
| Engine | Workout round takes land in the previous session | `rid` matching; try `at` = a logged take (§1.6) |
| Engine | Missed warm-up voids the item | no redo with `round` (§1.4) |
| Engine | A drills-only keys learner stalls at improv L1 | transfer moved into the round, served in any module (§3.1) |
| Teacher | Assignment displaced by a round | never before an assignment (§1.5) |
| Offline user | Two devices announce in one session | earlier `startedAt` counts; the other closed (§1.6) |
| Offline user | Device A has MIDI, B has not: different improv round kinds | the kind is stored on the record (§1.3) |
| Course switcher | Lick book shared across courses | `licks` coverage only (§2.2) |
| Migration | Moved levels still counting in the old area | rule 11 read filter (§2.2); `am2-rank-plan-agree` on stored records |
| Migration | 3rds levels moving; mixed levels | every-spec rule; snapshot first; `am2-no-fall` |
| Beginner | Keys Time at L0 with no content | wave 1 in the release (K13) |
| Narrow phone | Ten rings at 320 px | measured width, 22 / 3 px, "+N" cap, one 44 px button (§7.2) |
| Release CI | Waves 2–4 not shipped yet | tagged expected-fail per wave (§6.4) |

---

## 10. Amendments to other specs (applied when this spec is built)

| Spec | Amendment |
|---|---|
| SPEC-AREA-MEASURE | §2.4 / §4: a try is the announced `RoundRecord` (only takes with its `rid`); close-on-read; any non-clean take then quitting = failed. §4 cold rule: a round take = the item's session check (cold, or after one light own warm-up, `passCold`), no warm redo. §2.5: `roundCountsNow` is the one gate. §3.5: the transfer step is met by the unseen-blocks round from L2 on a block route; `blk:` records count at `XFER_WEIGHT`, never required. §9 M3 and M5 done. |
| SPEC-DAILY-ALLOCATION | §3.3: the code follows the table (Solo piano, Chord-melody, guitar Time / Comping); Repertoire 8 % jazz / pop, weekly 1. Rule 1: instrument-only; Ear opens with the round or the review. Rule 2a: the round line in every course, one Ear round per session. §3.4: Time / Touch doses from area level 3, segments below. `DA_COURSES` = all six. |
| SPEC-PROGRESS-MODEL | §3.3: instrument and voice round lines through records; Check now gated; the Ear card opens an Ear session. |
| SPEC-SKILL-MAP | §3: `k-switch` technique, `d-trade` form, `licks` coverage; 3rds rows (every-spec rule); stored passes filtered by current area. §4.4 / §4.6: transfer in the round; block route per device. |
| SPEC-DAILY-WORKOUT | the classic plan and `suggestWorkout` retired for every course (owner Q3). |
| SPEC-PRACTICE-LOOP | §warm-up: a round item's warm-up is never redone. |
| docs/SPECS-INDEX.md | a row for this spec; re-pin the rows above (tests/specsIndex.test.ts). |
