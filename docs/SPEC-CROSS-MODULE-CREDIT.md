# SPEC-CROSS-MODULE-CREDIT: practice anywhere counts toward today's plan (v1, 2026-12-14)
Doc status: canonical — v2, approved by the owner 2026-12-14 with the mockup and all 4 defaults; one change to Q3: the off-plan note shows to anyone with a daily goal set (the "started the workout within 14 days" condition is dropped). v2 also sets the two guessed numbers from real take data (§2.4a). One credit function maps every take in every module to a block of today's plan or to "off plan" with a reason; the workout's entry summary (done, partial, left); the one-line off-plan note; a synced day plan and day credit log.

Spec and mockup only; no app code here. Every `file:function` reference was read on `redesign-v2` at c8fd3b36f.
Mockup: `docs/mock-cross-credit.html` (`?lang=en|he`, `?view=phone|desktop`).
Builds on: SPEC-DAILY-ALLOCATION v16.7 (DA: the plan, credited vs raw time, the clamp §9.1, "fed" §11.1), SPEC-PATH-TODAY-PRACTICE §3.4 ("practice counts wherever it happens"), SPEC-DAILY-WORKOUT v2 (the matrix), SPEC-SESSION-FRAME v2 (the EXIT debrief).

## 0. The owner's request (2026-12-14)

- A learner with a daily goal (say 30 min) sometimes practises in Drills or the piece coach and never opens the daily workout.
- The workout must notice. Opened later (in the evening), it shows what is already done: "10 min in the piece coach: that part is done"; "10 of 15 min of scales: 5 left, then the rest goes to X".
- Practice in other modules syncs with what the workout asks for.
- Practice off the plan gets a note. The plan wants D♭ major today; the learner played C major again. The note: the C major session was recorded, but it does not count toward today's plan, because today is D♭ major.

## 1. What the code does today (verified)

| Piece | Where | What it does | Gap |
|---|---|---|---|
| `creditBlock(r, blockId, ms)` | `src/engine/workout2.ts:1148` | adds `ms` to `WorkoutRun.used[blockId]`; moves on when the block in progress runs out | knows block ids only; no matching |
| `creditLive(r, blockId, activeTotal, credited)` | `workout2.ts:1159` | books a live block's active total (a lesson, a game, Improvise) inside the workout | inside the workout only |
| `techBlockOf(r)` | `workout2.ts:1164` | the first `keys` block not yet full | technique only; DA's `rung` / `key` / `rubato` blocks are not found |
| `creditTodayTake(st, prevMs)` | `src/ui/App.tsx:4156`, called at :6307 (drill take) | a take on an item of `keptPlan(today).items`, played anywhere, credits the technique block (PATH-TODAY §3.4) | **returns early when `keptPlan(today)` is null**, i.e. when Today was never opened, which is the owner's case; matches item ids only, so the key never decides; nothing tells the learner |
| `keptPlan(day)` | `src/ui/todayTech.ts:229` | today's frozen technique cells and items | **localStorage only** (`PLAN_KEY`): a second device builds its own plan |
| `WorkoutRun` | `App.tsx` `loadRun` / `saveRun` (:3910) | per-device run: blocks, `used`, `at` | not synced; DA §9.1's cover row and §9.2's day plan record are **not built** (`grep cred10` finds nothing) |
| Piece coach | `App.tsx:5891` `store.recordPieceRun` | records the run | **credits no block** |
| Ear lessons, quizzes, reading, voice, games, licks, improv studio | their own writers (AMBIENT-EVIDENCE §1) | record evidence | **credit no block** unless run inside the workout as a live block |
| Day total minutes | `progress.resultDays[day].c[course]` (`src/engine/quests.ts:141`) | synced active ms per course and day | already counts every module (the goal ring reads it) |
| Active time | `src/engine/activeTime.ts:54` `InputLog.activeSince` (`IDLE_MS` 15 s), via `src/ui/activity.ts:48` | taps, keys, MIDI notes and mic onsets; a gap counts at most 15 s | **DA §9.1 writes 60 s.** This spec uses the one function and does not settle the number (§2.4) |

## 2. The model: one credit function

### 2.1 The function

```ts
// src/engine/dayCredit.ts (new; pure, no React, no storage)
export type TakeFact = {
  course: CourseId;                 // the session's course
  module: 'drills-key' | 'drills-topic' | 'workout' | 'piece' | 'licks' | 'ear' | 'reading' | 'voice' | 'game' | 'improv' | 'path' | 'teacher';
  sitting: string;                  // the module's session id (SESSION-FRAME §3 session ids)
  cell?: string;                    // cellKey `group:root:rung` (cellKeyOfId(itemId), src/engine/fingering/cell.ts:15)
  item?: string;                    // item id (drills, licks)
  family?: string; level?: string;  // drill family and level (By topic, drums, sight)
  piece?: string;                   // piece key (piece coach, Repertoire review)
  area?: DomainId; skill?: SkillId; topic?: string;   // Ear, reading, voice axes
  game?: string;                    // game id
  vocal?: { axis?: string; ref?: number };
  key?: { root: number; group: KeyGroup };            // the key played, when the take has one (improv, a piece's key is not used)
  assignment?: string;              // a class assignment id
  activeMs: number;                 // the take's active time (§2.4), before the clamp
  soundingMs: number;               // the take's sounding time (E in DA §9.1)
};
export type PlanMatch =
  | { kind: 'block'; blockKey: string }                       // targetKey(block.target) + its index among equal targets
  | { kind: 'off'; reason: OffReason; planTarget: PlanTargetName };
export type OffReason = 'key' | 'piece' | 'exercise' | 'area' | 'game-only' | 'other-course' | 'none';   // 'none': the plan has no block of that kind (silent, like game-only)
export function matchTake(plan: DayPlan, f: TakeFact): PlanMatch;
export function creditDay(plan: DayPlan, log: DayCreditLog): DayProgress;   // per block: credited ms (clamped), state
```

- `matchTake` is pure and decides only *where* a take belongs. `creditDay` turns the day's log into block progress with the DA clamp (§2.4). The UI never adds minutes itself.
- **No second layer.** `creditTodayTake` becomes a thin caller: it builds a `TakeFact` and calls `recordTake` (§2.5). `techBlockOf` is deleted; its rule (the first matching block with room, from the block in progress on) becomes `matchTake`'s order rule (§2.2, rule 5). `creditBlock` and `creditLive` stay as the run's writers inside the workout, and they also append to the same log, so `WorkoutRun.used` becomes a cache of the log (§2.5).

### 2.2 Matching rules (by the block's target)

A take is checked against today's plan of **its own course**, block by block in plan order:

| Block target (`BlockTarget`, workout2.ts:14) | A take matches when | Off-plan reason when it is close but not a match |
|---|---|---|
| `keys` (technique share), `rung` with `cells`, `rubato` with `cells`, `key` | its `cell` is one of the block's cells (`key`: any open cell of that key and group) | same rung, a key the plan does not hold anywhere today → `key` |
| `rung` without cells | same rung and group, any key | — |
| `item` | same item id, any key | — |
| `family` (`levels`, `sight`) | same family; with `levels`, one of them; `sight` blocks only fresh sight takes | same family, another level → `exercise` |
| `improv` mode `repertoire` / `game: 'rep-review'` with `piece` | same piece key | another piece → `piece` |
| `improv` mode `improv` (`root`, `style`) | an improv-studio take; with `root`, the same key; without, the key of the week | another key → `key` |
| `improv` mode `grooves` | a groove, fill or trading take | — |
| `area`, `skill`, `topic` | the take's area / skill / topic (Ear, reading) | another area → `area` (only when the plan has no block of that area) |
| `vocal` (`axis`, `refs`, `warm`) | same axis; with `refs`, one of them | — |
| `path` (`gated`) | a step of the current unit that the one offer gate allows (PM §15) | — |
| `teacher` (`ids`) | a take on an assigned item | — |
| `game` | **the same game only.** A game take never credits a non-game block, and a non-game take never credits a game block (PM M6; zoom-out: games never tick Path) | a game with no game block → `game-only` |
| `strengthen`, `mistakes` | a take on one of the block's frozen cells or items (§2.5) | — |
| `warmup`, `practice` | inside the workout only (no outside target) | — |
| any kind, when the plan has **no** block of the take's kind (a piece take on a day with no Repertoire block) | — | `none` (silent: no note; the minutes count as in §2.4) |

Order rules:
1. **Course first.** A take matches only its own course's plan. A take in a course with no plan today is not off plan; it simply has no plan (reason `other-course` is kept for the log, never shown).
2. **A cell held anywhere counts.** Today's technique share holds the key of the week and weakest-first cells in other keys (SPEC-DAILY-WORKOUT §4). C major is off plan only when no block holds that C major cell today.
3. **The note names the plan's target**, picked as the nearest block of the same kind: for `key` the key of the week (or the block's key); for `piece` today's piece; for `exercise` today's level; for `area` the plan's areas. `PlanTargetName` holds the names in both languages.
4. **Concept-only takes** (a brief, a "Why?" expander) carry no target and are never matched.
5. **Room.** A take fills the first matching block that has room, from the block in progress on (the old `techBlockOf` order). When every matching block is full, the take is **surplus** on the last one (§2.4); it is never moved to a non-matching block.

### 2.3 Module adapters (who calls `recordTake`)

Each module already has one place where a take ends. That place builds the `TakeFact`; no module has its own credit rule.

| Module | Call site (today) | Fact |
|---|---|---|
| Drills by key, By topic, the workout's drill blocks | `App.tsx:6307` (the drill take's `onItem`) | `cell` via `cellKeyOfId`, `item`, `family`, `level` |
| Licks and Encore runs | the same drill take path (they run through the drill coach) | `cell` (block G cells are matrix cells), `item` |
| Piece coach | `App.tsx:5891` beside `recordPieceRun` | `piece`; `activeMs` from the coach's run clock |
| Ear lessons, quizzes, exam mode | `game/controller.ts` answer writer (`earWriters.ts`) | `area`, `skill`, `topic`; per answer |
| Reading (sight) | the `page-sight` fresh-attempt writer | `family`, `sight` |
| Voice trainer | `vocal.ts` take end | `vocal.axis`, `vocal.ref` |
| Games | the game's result writer (`rush.ts`, `instGames.ts`, `riffEcho.ts`, `drumGames.ts`, …) | `game`, `area` |
| Improv studio | `soloChorus.ts` / the studio's take end | `key`, mode |
| Path steps opened outside the workout | the step's pass writer | `path` step id |
| Class assignments | the assignment take writer | `assignment` |
| Inside the workout | `creditBlock` / `creditLive` | the block itself (`blockKey` known; `matchTake` is skipped) |

### 2.4 Credited time (the same rules as DA)

- **Active time.** `activeMs` = the module's active time for the take, read from the one input log (`activeSince`, `src/engine/activeTime.ts`), at least the take's own sounding time. This is what `creditTodayTake` does now (its 5-minute "same sitting" window and 15 s floor move into the function). **Found while writing:** the code's idle cap is 15 s; DA §9.1's pause rule says 60 s. One function serves every caller, so either value applies everywhere; settling it belongs to DA, not here.
  **Until DA settles it, the log uses the shipped 15 s.** The log stores raw `wall`, `e` and `ms`, so a later change re-derives the credit with no migration.
- **A take must sound.** A take credits only when its sounding time ≥ max(1 s, 0.5 × its own expected length) (`SOUND_MIN_MS`, `SOUND_MIN_SHARE`; set from data in §2.4a). The expected length is the take's own target (its notes at its tempo: a seam or a burst is short), never the item's usual length. The current `|| 15000` floor in `creditTodayTake` (App.tsx:4163), which credits 15 s for a take with no active time, goes.
- **Idle guard** (DA §9.1): per sitting, when the sounding time E is under 0.3 × the sitting's **wall-clock** time (`wall`, foreground time from the sitting's first take to its last, not the gap-capped active time), the sitting's credit is capped at E ÷ 0.3.
- **No farming one cell.** In a block that holds n cells or items, one cell contributes at most 3.5 × B ÷ n (`CELL_CAP_SHARE`; set from data in §2.4a, the draft's guess was 2×). Short takes on the easiest held cell cannot fill a technique block of 5 or more cells; the rest of that time is surplus on the axis.
- **The clamp** (DA §9.1): a block's credited time is min(B, Σ of the credits matched to it), across devices. Time beyond B is **surplus**: it stays in the day's total minutes and in the balance ledger as unplanned time on that axis (DA §9.1 "credit of unplanned time"), but it never fills another block and never shortens the rest of the plan (owner question Q1).
- **Fed** (DA §11.1) is judged on the same log: a block credited from outside is fed when it reached B with ≥ 1 qualifying take and the guard did not bind, or when it has `minTakes`.
- **Off-plan time** counts: in the day's total minutes (`resultDays`, already), in the streak (TV §4.2, already), as evidence for its own items (unchanged), and in the balance ledger as unplanned time on its axis (DA §9.1, already). It does **not** fill a plan block (§4, Q2).

### 2.4a Evidence for the two numbers (read-only DB, 2026-12-14)

Source: `toneturn_take_details`, every drill and piece take on record (569 takes, 2026-12-03 to 12-14; all from one calibration account, the only account with take details). Sittings = takes of one kind with gaps under 20 min.

**The sounding minimum.**
- Drill takes (134): length 5th percentile 5.3 s, none under 3 s. Against the median clean length of the same item, the lowest take was 0.78× (2nd percentile). The 0.5× share drops no drill take.
- Piece takes (435): 41 (9 %) are under 3 s, 26 of them clean (seams, bursts and loops of one or two bars). The shortest clean take is 1.3 s. The draft's 3 s floor would have dropped 9 % of real piece takes, so the floor is now **1 s**.
- Against the median clean length of the same chunk, 14 clean piece takes were under 0.5×, because a seam or a burst plays only part of its chunk. So the 0.5× share is measured against **the take's own expected length**, never the item's or the chunk's usual length. With that, the **0.5× share stays**.
- Takes with under half their notes sounded (6 drill, 18 piece) were all graded "not yet"; they still credit when their length passes the floor (a failed attempt is practice).

**The per-cell cap.** In the 8 drill sittings of 3 or more takes, the most-played cell took 1.35× to 3.4× its even share of the sounding time (median 2.7×). A 2× cap would have bound in 6 of 8 real sittings. The cap is now **3.5× B ÷ n** (just above the highest real share). With n ≥ 4 cells it still stops one easy cell from filling the block alone.

**Found, for DA (not changed here):** the 0.3 idle guard. The sounding share of wall time was 0.26 to 0.43 in drill sittings and 0.18 to 0.61 in piece sittings. The guard would bind in 2 of 8 drill sittings and 6 of 18 piece sittings, mostly long piece sittings with listening and reading between takes. The number is DA's (§9.1); this spec uses it as written and flags it for DA's next version.

### 2.5 Storage: the day plan and the day credit log (synced)

```ts
// progress.axisRows['ax:all:dayc:<day>'] (an `ax:` row, kind 'dayc': it syncs through toneturn_drill_items like every
// `ax:` row, with no server change; readers read the last 14 days)
type DayCreditDay = {
  plan?: { course: CourseId; created: string; device: string; rev: number; total: number;
           blocks: { id: string; target: BlockTarget; minutes: number; cells?: string[]; items?: string[] }[];
           cells: string[]; week: { root: number; group: KeyGroup } | null; view: MatrixView; inst?: string; at: number }[];   // one per course
  log: Record<string /* `${device}|${sitting}|${factKey}` */, { ms: number; e: number; wall: number; takes: number; cell?: string; match: PlanMatch; at: string }>;
};
```

- **Keyed by device, sitting and fact, not by take.** One entry per (device, sitting, target fact), which keeps the row small. Merge across devices = union of keys; for the same key, the **whole row with the larger `ms`** wins (never a field-by-field max, so `ms`, `e`, `wall` and `takes` always come from one device). The day's credit is the sum over keys, then the clamp (§2.4). A second device that replays the plan adds real takes, and the per-block clamp stops them from adding beyond B (DA §9.1's offline replay rule).
- **Sitting ids** are minted by the module when its session opens (SESSION-FRAME §3 session ids). A reload that resumes the session keeps the id; a new session after the 2 h expiry (memory resume-expiry-rule) gets a new one.
- **Stable block ids.** Every block in the record has an `id` minted when the plan is built and kept through edits. `PlanMatch.blockKey` is that id, so moving or editing a block never swaps credit between two blocks. `creditDay` re-matches the log by target only when a block is **removed** or **added**; credit on a removed block becomes surplus on its axis.
- **Plan record: created once, edited by revision.** The first device to build the day's plan writes it (`created`, `rev` 0). If two devices build it offline, the earlier `created` wins at merge. After that every change (a goal change, an edit, `+5 min`) writes `rev + 1`; at merge the higher `rev` wins, with ties broken by device id. A goal change on one device therefore always reaches the other.
- **Computed blocks freeze their content.** `strengthen`, `mistakes`, `rubato` and `teacher` blocks have their cells or items written into the record at build time (`cells` / `items`), so outside takes can fill them. Only `warmup` and `practice` (off-app timer) stay workout-only.
- **`WorkoutRun` becomes a cache** of the record and the log: on load, after adoption and after every `recordTake`, its `blocks` are rebuilt from the record, `used` from `creditDay`, and `at` = the first block with room. A `finished` run is no reason to drop credit: the log records it and the summary reads the log (today `creditBlock` returns early on `finished`, workout2.ts:1150).
- **The plan record replaces the local-only parts:** `keptPlan`'s cells, `view`, `inst`, `at` and the key of the week are written into `plan` when it is first built. `keptPlan` and `keptWeekKey` (todayTech.ts) read the synced record first, and the local `PLAN_KEY` stays as the offline cache, written from the record. The week key is then the same on every device.
- **One store with DA.** This record is DA §9.2's day plan record, and the log is the source DA §11.2's cover cells (`cred10` / `eff10`, not built yet) sum per axis. There is no second store of the same minutes (amendment A1, §12).

### 2.6 `recordTake` (the one entry point, `src/ui/dayCreditStore.ts`, new)

1. `ensureDayPlan(course, day)`: if today's plan record for the course is missing, build it now with **the same builder the Today card uses**. Extract `todayBlocks` / `suggestedWorkout` (App.tsx:3891) and `todayTech` into one function, `buildDayPlan(state)`. Build it from the progress state *before* this take, so the take cannot steer the plan. Write it. A learner with no daily length and no course gets no plan: the take is logged with no match.
2. `matchTake(plan, fact)`; add the entry to the log (§2.5); sync.
3. Rebuild the local `WorkoutRun.used` cache; when the block in progress filled, the run moves on as `creditBlock` does now.
4. Return the match to the module, which keeps it for its session end (§4).

## 3. The workout's entry summary

**When it shows.** On Today's workout card and the workout screen, when today's log has at least one credited minute on the active course's plan from **outside** the workout, before the learner presses Start or Continue. It replaces the plan card's split bar until Start; the plan card's other controls stay.

**What it shows** (mockup screens 1–2, desktop 5–6):
1. **Head line:** "Already done today: 20 of 30 min". The numbers are the plan's credited minutes and the plan's length. The day's total minutes stay on the goal ring as today.
2. **Done and partial blocks**, at most 4 rows, ordered done first and then partial:
   - a done block: its name, where the time came from, its minutes, "done" (for example "Repertoire · Minuet in G · from the piece coach · 10 min · done");
   - a partial block: "Scales in D♭ major · 10 of 15 min".
   - More than 4 rows fold into "+2 more" (a tap opens the full list in the editor's sheet).
3. **Left:** one line, "Left: 5 min scales, then 5 min improvisation in D♭". This is the plan's remaining blocks in order, with the partial block first. At most 2 named items, then "+n more" (a long Left never wraps past 2 lines). Each name sits in its own `<bdi>`; the separators stay outside, so no isolate holds a list. The main button reads "Continue · 10 min".
4. **Off plan** (only if any, and only for off-plan time of ≥ 1 min in total; less is not shown): one line under a thin divider, "Also played: C major scales, 6 min · not counted in today's plan (today is D♭ major)". It sits on the summary once a day; see §4 for its wording rules.
5. **A legend** for the marks: the filled circle = done, the half circle = partly done, the open circle = still to do, the dashed circle = off the plan.

**No zeros.** A block with no credit is never listed as a row ("Improvisation 0 of 10"). It appears only in the Left line. The head line appears only when the credited total is ≥ 1 min. A sub-minute credit shows as "under 1 min", never "0 min".

**Fits one screen.** 390 × 844: the head line, 4 rows, Left, the off-plan line, the legend and the button fit without scrolling (mockup screen 1, measured).

**Done all day.** If every block is full from outside practice (only `warmup` and `practice` cannot be filled from outside; while one of them is left, Left names it and the button reads "Continue · {m} min"), the card reads "Today's plan is done: 30 min, from Drills and the piece coach", with the usual "+5 min" offer (PRACTICE-SESSION §4) and no Start button.

**Resume rule** (memory resume-expiry-rule): unchanged. The workout stays "Continue" all day; after a gap of ≥ 2 h it reopens with the short warm-up and then the partial block. Outside credits never reset the warm-up decision: the gap is measured from the last **sounding take on the instrument (or voice) of the same course**, in any module, so a learner who just finished 20 min of Drills does not get a warm-up, while 5 min of a tap-answer Ear game does not count as warm.

## 4. The off-plan note

**Wording (one line, names the plan's target, never "wrong" or "doesn't count" alone):**

| Reason | en | he |
|---|---|---|
| `key` | C major scales saved to your progress. Today's plan is in D♭ major. | סולמות <bdi>C</bdi> מז׳ור נשמרו בהתקדמות. התוכנית של היום ב־<bdi>D♭</bdi> מז׳ור. |
| `piece` | Für Elise saved. Today's piece is Minuet in G. | <bdi>Für Elise</bdi> נשמר. היצירה של היום: <bdi>Minuet in G</bdi>. |
| `exercise` | Triads, level 3 saved. Today's plan has level 4. | משולשים, רמה 3 נשמר. בתוכנית של היום רמה 4. |
| `area` | Rhythm saved. Today's plan covers Intervals and Chords. | <bdi>Rhythm</bdi> נשמר. התוכנית של היום: <bdi>Intervals</bdi>, <bdi>Chords</bdi>. |
| `game-only` | (no note: a game outside a game block is free play) | — |

- **A second line, on tap only** ("Why?", the compact-feedback rule): "Today's plan rotates keys so every key gets its turn. Your C major time still counts toward your minutes, your streak and C major itself."
- **One action:** a small link "Go to D♭ major" (the item's page in that key), never a big button.

**Where it appears (default, Q3):**
1. **At the end of the other module's session**, in the SESSION-FRAME EXIT debrief, after the goal line and before the volume chip (zoom-out order: item closed, goal, volume). It never appears during an exercise, between takes (hands-free practice) or in the middle of a run.
2. **On the workout's entry summary** (§3 item 4), grouped into one line.
- **Once per reason per sitting.** A By-key session of 12 C major takes shows one note at its end.
- **Only with a daily goal** (owner 2026-12-14, Q3). The note shows to anyone who has a daily length set; there is no condition on starting the workout. The entry summary shows to everyone with a plan, because it opens inside the workout. A learner with no daily length has no plan, so his practice is logged with no match and he sees no note.

**It is not a verdict.** It says nothing about how the take went; the take's own feedback (DIAGNOSTIC-FEEDBACK) stays as it was. Never-bare-not-yet does not apply, because this is no non-pass. The note does name what was played and what the plan holds.

## 5. Edge cases

| Case | Rule |
|---|---|
| **Plan not generated yet today** | `ensureDayPlan` builds it at the first credit, from the state before that take (§2.6). The plan is the one Today would have shown; the learner sees the same plan when he opens Today. |
| **Plan generated at the first credit picks a key the learner is playing** | Cannot happen by design: the key of the week is fixed per week (`keptWeekKey`, todayTech.ts), and the cells come from the pre-take state. |
| **Two devices** | The day plan record is synced: the first device that builds it writes it, and others adopt it (their `WorkoutRun` is rebuilt from it, §2.5). Offline on both: at merge the earlier `created` wins, then the higher `rev`; the log re-matches against it (§2.5). A note already shown on the losing device's plan is not withdrawn; the summary shows the winner. The clamp is per block across devices (min(B, Σ)). A replayed sitting adds nothing (max-merge per key). |
| **An item in the plan, played in the wrong key** | Rule 2: if any block holds that key's cell, it counts there. Otherwise it is off plan, reason `key`, and the note names the plan's key. Its evidence (passLog, the C major cell's state) is recorded as always. |
| **A block over-filled elsewhere** (25 min of scales, 15 planned) | Credited 15 (the clamp). The row reads "Scales in D♭ major · 25 min · done". The 10 extra minutes are surplus: they stay in the day total and the ledger, but they do not shorten the rest (Q1). |
| **Goal changed mid-day** | The plan is rescaled (`rescale`, workout2.ts:829, which keeps block ids) and the plan record is rewritten with `rev + 1`, so it wins on every device. `creditDay` re-matches, so credits stay. A block whose new length ≤ its credit is done. If the new length ≤ the credited total, the plan is done. Credits are never deleted. |
| **Plan edited** (a block added, removed or moved) | Same as a goal change: re-match. Credits on a removed block become surplus on their axis (still counted in the day total). |
| **Courses** | A take matches only its own course's plan (rule 1). The Ear course's plan and the piano course's by-ear axis do not share credit, even on a shared concept id (ear-overlap model A keeps Ear standalone). A course with no plan today: no match, no note. |
| **Focus session** (a key, an exercise or an item focus, PRACTICE-SESSION §12) | That session *is* the plan (its blocks). Takes match it; nothing from outside fills a focus session's blocks after it ends. |
| **Teacher assignment** | Matches the `teacher` block first (it comes first in plan order), then any technique block holding the same cell. |
| **The run moved past a block** | Outside credit still fills it (re-match by target). The summary lists it as done or partial; the run does not jump back. |
| **Day boundary** | `dayZone` (DA §11.2). A sitting across midnight credits each take to its own day. |
| **Offline** | `recordTake` works on the local copy; the log syncs later. The note shows from the local match. |
| **Fresh-start round** (memory fresh-start-round) | `dayCredit` is per-day progress; the epoch bump clears it with the rest. |

## 6. Strings (en / he)

| Id | en | he |
|---|---|---|
| `cc.head` | Already done today: {c} of {t} min | כבר נעשה היום: {c} מתוך {t} דק׳ |
| `cc.done` | {m} min · done | {m} דק׳ · הושלם |
| `cc.part` | {c} of {t} min | {c} מתוך {t} דק׳ |
| `cc.from` | from {module} | מ{module} |
| `cc.left` | Left: {list} | נשאר: {list} |
| `cc.then` | , then | , ואחר כך |
| `cc.more` | +{n} more | עוד {n} |
| `cc.under1` | under 1 min | פחות מדקה |
| `cc.all` | Today's plan is done: {t} min, from {modules} | התוכנית של היום הושלמה: {t} דק׳, מ{modules} |
| `cc.also` (shown only for ≥ 1 min) | Also played: {what}, {m} min · not counted in today's plan (today is {target}) | נוגן גם: {what}, {m} דק׳ · לא נספר בתוכנית של היום (היום: {target}) |
| `cc.why` | Today's plan rotates keys so every key gets its turn. Your {what} time still counts toward your minutes, your streak and {what} itself. | התוכנית של היום מחליפה סולמות כדי שכל סולם יקבל תור. הזמן ב{what} עדיין נספר בדקות, ברצף וב{what} עצמו. |
| `cc.go` | Go to {target} | ל{target} |
| `cc.lg.done` / `.part` / `.todo` / `.off` | done · partly done · still to do · off the plan | הושלם · הושלם בחלקו · עוד לא · מחוץ לתוכנית |
| `cc.continue` | Continue · {m} min | להמשיך · {m} דק׳ |

Hebrew rules: English names (areas, pieces, keys as letters) each in their own `<bdi>`; a list is never inside one isolate (the `area` row isolates each name). The word for level is רמה.

## 7. Tests to write

| File | What it pins |
|---|---|
| `tests/dayCreditMatch.test.ts` | every row of §2.2: a match per target kind; `key` off-plan when no block holds the cell; a cell held by a weakest-first block counts (rule 2); game ↔ non-game never cross; course isolation; room order (rule 5) |
| `tests/dayCreditClamp.test.ts` | min(B, Σ) per block; surplus never fills another block or shortens the rest; the idle guard on wall time caps a sitting at E ÷ 0.3; a take under the sounding minimum credits nothing; one cell gives at most 2 × B ÷ n (farming); sub-minute shows "under 1 min"; constants read from the module, never hardcoded |
| `tests/dayCreditMerge.test.ts` | two devices: union of keys, the whole row with the larger `ms` per key; a replay stops at B; earlier `created` wins creation, higher `rev` wins edits (a goal change on device A survives device B's older plan); stable block ids (moving a block keeps its credit); a removed block's credit becomes surplus; adoption rebuilds `WorkoutRun` with `at` at the first block with room |
| `tests/dayCreditEnsure.test.ts` | the first credit builds the plan from the pre-take state; the plan equals what Today shows for the same state; no daily length → no plan, no note |
| `tests/dayCreditSummary.test.ts` | the summary model: never a 0-minute row; ≤ 4 rows + "+n more"; done before partial; Left order; the off-plan line only for workout users; strings in both languages pass the bdi and no-list-in-isolate guards |
| `tests/creditTodayTakeCaller.test.ts` | leftover guard: `techBlockOf` is gone; `creditTodayTake` only builds a fact and calls `recordTake`; no module adds to `WorkoutRun.used` except through the log |
| Principle sweep (memory principle-sweep-tests) | every module in §2.3 produces a `TakeFact` at its take end (a registry test, like AMBIENT-EVIDENCE §10's signal registry) |

Run in `TZ=UTC` and local time (day boundaries).

## 8. Build chunks

| # | Chunk | Size | Done when |
|---|---|---|---|
| 1 | `src/engine/dayCredit.ts`: `TakeFact`, `matchTake`, `creditDay`, merge; tests 1–3 | ≈ 2.5 h | engine tests green; no UI |
| 2 | `buildDayPlan` extracted from App.tsx (todayBlocks, suggestedWorkout, todayTech) + the synced `dayCredit` record + `ensureDayPlan` + `recordTake`; `keptPlan` reads the record; `WorkoutRun.used` as a cache; `creditTodayTake` → caller; `techBlockOf` deleted; test 4 and 6 | ≈ 3 h | the drill path credits through the log; Today shows the same plan before and after a Drills-first day |
| 3 | Adapters: piece coach, licks, Ear, reading, voice, games, improv, path, teacher (§2.3); the sweep test | ≈ 3 h | every module's take end writes a fact |
| 4 | UI: the entry summary on the workout card and screen; the off-plan note in the SESSION-FRAME EXIT debrief and on the summary; strings; test 5; screenshots he + en at 390, 320 and 1280, **with long data** (4 rows, the longest piece titles, a 3-block Left, the off-plan line) | ≈ 3 h | matches the mockup; nothing scrolls at 390 × 844; every difference listed |

Chunks 1 → 2 → 3 → 4 in order; chunk 4 needs SESSION-FRAME chunk 2 (the EXIT debrief) built.

## 9. Everything connects (the six checks)

1. Rated events: unchanged (a take's evidence is recorded as before, on or off plan).
2. XP: unchanged (XP follows the take, not the plan).
3. Path: unchanged; a path step opened outside the workout also fills the `path` block.
4. Workout block: this spec.
5. Level test: unaffected.
6. Map, stats, awards: the day total minutes and streak already count every module; the balance ledger counts surplus and off-plan time as unplanned time on its axis.

## 10. Owner decisions (2026-12-14)

1. **Q1. Extra time on a block** (25 min of scales when the plan has 15): **no, it does not shorten the rest** (default approved). The block is done, and the extra counts toward your minutes and balances tomorrow's plan (DA's rule).
2. **Q2. Off-plan practice** (C major on a D♭ day): **approved default:** it counts toward your minutes, your streak and C major itself, but not toward today's plan.
3. **Q3. Where the off-plan note shows:** **both,** at the end of that session (one line) and on the workout summary (default approved). **Changed:** it shows to anyone who has a daily goal set; the draft's "started the workout within 14 days" condition is dropped.
4. **Q4. Improvisation in another key** than the key of the week: **off plan** (default approved; the same key rule as scales).

## 11. Mockup notes

`docs/mock-cross-credit.html` uses the app's tokens (`src/studio.css`, `src/studio-chrome.css`, as in `docs/mock-practice-by-subarea.html`).
- Phone: (1) the workout entry summary with a done block, a partial block, Left and an off-plan line; (2) the done-all-day state; (3) the Drills EXIT debrief with the off-plan note and the "Why?" line open.
- Desktop: (4) Today with the summary beside the plan; (5) the Drills EXIT debrief.

Each phone screen comes in Hebrew and English.
- Every set of marks has a legend.
- There is no emoji.
- English names sit in `<bdi>`.

**Differences from the current app** (the summary is new, so it has no approved mockup yet):
- The summary takes the place of the split bar until Start.
- The EXIT debrief gains one line.

## 12. Amendments to other specs

- **A1. DA §9.1 and §9.2** (SPEC-DAILY-ALLOCATION v16.7):
  - "Credit of unplanned time (Keep going, picks, extensions)" gains "and practice in other modules on the same axis"; outside practice that matches a block fills it up to B; the rest is unplanned time.
  - The day plan record of §9.2 is `progress.dayCredit[day].plan` (§2.5 here), with stable block ids and `rev`.
  - The cover cells of §11.2 sum this log per axis.
  - Until DA's next version records this, the amendment lives here.
- **A2. PATH-TODAY-PRACTICE §3.4:** "practice counts wherever it happens" is built by this spec for every module, not technique only.
- **A3. SESSION-FRAME §4.4 EXIT:** one optional line, the off-plan note, after the goal line and before the volume chip.
- **SPECS-INDEX:** this spec's row (canonical v2).

## 13. Spec-check (one round, 2026-12-14)

**Step 0 (resolution gate):** n/a. No pass rule, threshold or sim target changes. This spec moves only where minutes are booked, never a level, a tempo, XP or a badge.

**Checklist, items 1–6 (measurement):** n/a for levels. The evidence unit here is credited minutes (§2.4: active time, the sounding minimum, the wall-clock idle guard, the per-cell cap, the clamp). "Fed" is DA §11.1's rule, read from the same log. A take's own evidence path (`creditOf`, `promote()`) is untouched.

**Items 7–9 (coverage):**
- 7, courses:
  - keys, guitar and bass use the matrix cells;
  - drums use families;
  - voice uses `vocal`;
  - Ear uses areas, skills and topics;
  - every course matches only its own plan.
- 8, modules: §2.3's table covers the key session, By topic, the workout and its blocks, licks, Encore, the piece coach, Ear, reading, voice, games, improv, path and teacher.
  - The level test and the promotion rounds: n/a, because they are tests, not practice toward a plan block. They count toward the day's minutes as today.
  - My song: n/a, because it has no plan block. Its minutes count toward the day.
- 9, inputs: MIDI and mic takes both carry sounding time. Tap-only answers (Ear) use the answer time, the DA cost (15 s per answer).

**Items 10–14 (journeys):**
- 10, a beginner on day 1: no outside credit means no summary. The plan card shows as today. With a daily length set, he sees the note at the end of an off-plan session (Q3 as decided).
- 11, a returner after 2 weeks or 3 months: the plan is built on the first credit of the day, from his state.
- 12, a strong player: he never needs the workout. Credit is silent; with a daily length set he sees one line at a session's end when the session was off the plan, never during it.
- 13, the teacher view: the teacher's minutes per student come from the same day total (unchanged). An assignment's take fills the teacher block first.
- 14, offline, reload or a device switch: §2.5 (the log is local first, then synced; rev / created merge) and §5.

**Items 15–16 (adversarial):**
- 15, gaming:
  - the sounding minimum and the wall-clock idle guard;
  - the per-cell cap;
  - the clamp, with surplus filling no other block;
  - games never fill non-game blocks.
  - The plan is built from the pre-take state, so a learner cannot pick his plan by playing first.
- 16, wrongly held back: nothing here holds a learner back. Off-plan takes still count as evidence, minutes and streak. The risk is only a missing credit, and the summary shows every credited block with real minutes.

**Item 17 (constants):** the sounding minimum (1 s, 0.5 × the take's own expected length) and the per-cell cap (3.5 × B ÷ n) are set from real takes (§2.4a). The other numbers are DA's (0.3 guard, clamp) or shipped code (15 s idle cap).

**Items 18–19a (display):**
- The mockup was rendered in he and en at 390 and 1280. A measured check found no overflow on any phone screen and no clipped button text.
- Chunk 4 adds 320 px and long-data screenshots.

**Item 20 (two layers):** deleted:
- `techBlockOf`;
- `creditTodayTake`'s own matching and its 15 s floor;
- the local-only role of `PLAN_KEY` and `keptWeekKey`.

`WorkoutRun.used` becomes a cache (§2.5). Grep for these in chunk 2: `techBlockOf`, `keptPlan(today)?.items`, `|| 15000`.

**Item 21 (amendments):** §12.

**Item 22 (memory rules checked):**
- resume-expiry-rule (§3);
- no-discouraging-zeros (§3);
- never-bare-not-yet (§4: not a verdict, but names both sides);
- compact-questions-feedback (one line, "Why?");
- everything-connects (§9);
- unified-engines (one function);
- zoom-out (games never tick Path; the EXIT order);
- hands-free practice (no note between takes);
- owner-uses-drills-piece (the note never shows during practice; v2 audience per Q3);
- text-fits-buttons;
- exercise-fits-one-screen.

**Step 3 (red team, 1 round):** 5 blockers and 10 minor issues. All are folded in:
- the merge rule (created / rev / whole row);
- computed blocks frozen;
- one store with DA (A1);
- the farming cap and the sounding minimum;
- the wall-clock idle guard;
- stable block ids;
- the synced week key;
- `view`, `inst` and `at` in the record;
- the hidden sub-minute off-plan line;
- Left capped at 2;
- reason `none`;
- the warm-up gap per course;
- the note's audience (v2: anyone with a daily goal, owner Q3).
