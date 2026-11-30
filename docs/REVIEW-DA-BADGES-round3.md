# Review round 3: SPEC-DAILY-ALLOCATION v16.2 and SPEC-BADGES v13.5 (independent)

**Reviewed:** docs/SPEC-DAILY-ALLOCATION.md v16.2 and docs/SPEC-BADGES.md v13.5 as committed in `b29b7bcb` (branch `redesign-v2`), against v16.1 / v13.4 (`063fb719` diff) and the round-2 review docs/REVIEW-DA-BADGES-round2.md.

**Checked against:**
- SPEC-PROGRESS-MODEL v12.1 (`2369783f`): §3.2, §3.3, §3.4 (grouping and the count table), §5.1;
- SPEC-TEACHER-VIEW v32.2 (`b29b7bcb`);
- SPEC-LEVEL-TEST v2.7 and SPEC-PLACEMENT v3.8 (`2951bc70`); LT A-PM-3 step 4 (test takes go through `recordDrillNow`);
- SPEC-SOCIAL v2.3 (`2951bc70`). The working tree holds an uncommitted v2.4; nothing in it changes what DA or BADGES rely on (it confirms K pins are levels class);
- the code in src/: storage/progress.ts (`staleWrite` :952, `recordDrillNow` :1047, `mergeDrillItemsNow` :1179), storage/drillMerge.ts (`mergeItems` :122), cloud/drillSync.ts (repush :111–112), ui/App.tsx (`take` :2199–2221, `drillSyncNow` :366–378), ui/LickTrainer.tsx (:154–197), engine/licks.ts (:519, :601), engine/workout2.ts, engine/path.ts, engine/courses.ts, engine/topicsSkills.ts (`call-response`), engine/placement.ts; and every `leaveOut` / `pathLeaveOut` site.

No throwaway files were written. tests/zz-throwaway-r8.test.ts was not touched.

## Verdicts

| Spec | Verdict | Findings |
|---|---|---|
| **SPEC-DAILY-ALLOCATION v16.2** | **NOT CLEAN** | 0 blockers, **1 major** (1), minor 2–4 |
| **SPEC-BADGES v13.5** | **NOT CLEAN** | 0 blockers, **1 major** (5), minor 4, 6, 7 |

## Step 1: are the round-2 findings fixed?

| # | Round-2 finding | Fixed? | Notes |
|---|---|---|---|
| 1 | C > P on game days (DA) | **Yes for the follower.** New gap in storage | One `credit` over Σ B + Bg on both sides. Bg is in the plan record (`<m>g<g>`), the game block is a P/C-only line (§3.1), and cost(game answer) = 15 s. The arithmetic checks (below). But the cover-row cell cannot carry the game term apart from the fed term, and the game term has no clamp of its own: see finding 1 |
| 2 | Content-less working tier (DA) | **Yes** for the definition | §3.6, A3 item 5, §0 and the relay all use the PM §3.4 grouping. One example (Improvisation L3 → T5) is wrong against PM's own table: see finding 2 |
| 3 | `lickClosedAt` hooks (BADGES) | **Yes** for the hook placement | Written in `recordDrillNow`, re-checked after `mergeItems` in `mergeDrillItemsNow`, and B10 goes through `mergeDrillItems`. The write does not survive a stale screen copy: see finding 5. Two wording slips: see finding 6 |
| 4 | Rule 8's lead sentence | Yes | "hosts **part** of its axis's segment when the game part gets ≥ 3 (segment ≥ 5 Ear, ≥ 6 Voice)". The DA-SHAPE-2 / §4.3 re-run is flagged |
| 5 | Vocal warm-up and the non-game part | Yes (the coordinator ruled the other way) | The warm-up never counts toward the sizing, so a `runcatcher` segment needs `vocalWarm(T)` + 3 + 3. Its Range items still count toward Range's `minTakes` (§11.1). The two rules are consistent: the sizing is conservative, and "fed" still reads every non-game piece |
| 6 | Leave-out sites | Mostly | Every site round 2 named is added. `SuggestInput.leaveOut` is renamed although nothing reads it, and the `PathInput.leaveOut` field and two tests are not named: see finding 3 |
| 7 | DA-COV-EAR-1 numbers | Open, tracked | The harness is named (`da17\cov17.mjs` on PM's `gate16`). N and M are marked TODO pending PM's rerun and listed in §14. Not re-raised |
| 8 | "PM v12.1" wording | Yes | Now "PM v12.1 §3.2 condition 1 with the working-tier relay". PM v12.1 does say "current level + 1" (PM :653), and Appendix D carries the relay |
| 9 | Pins | Partly | Re-pinned, but now stale again: see finding 4 |
| 10 | B0 backfill caveat (BADGES) | Yes | Both sentences were added to §1.1 Backfill |

## Step 2: recomputed arithmetic (DA §9.1)

credit(m) is 1.0 per minute up to 2f, 0.5 from 2f to 4f, and 0.25 beyond 4f (§9.3).

- **Ear 30.** The floor is 2 (§3.2 Floors: "2 min Ear-course axis"), so 2f = 4. The segment is 5 minutes: 2 non-game + 3 game.
  - P = credit(5) = 4 + 0.5 = **4.5**.
  - Fed follower: C = credit(min(2 + 3, 5)) = **4.5**. ✓
- **Voice 30.** Pitch is a content axis with floor 3, so 2f = 6. The segment is 7 minutes: 3 non-game + 4 game.
  - P = credit(7) = 6 + 0.5 = **6.5**.
  - Fed follower: C = **6.5**. ✓
- **Follower not fed** (the non-game part skipped, the game played to its block).
  - Ear: C = credit(min(0 + 3, 5)) = **3**. D grows by 1.5, which is the intended steering.
  - Voice: C = credit(4) = **4**.
- **Learner ends the game early** (G* = 1, fed): C = credit(3) = 3 against P = 4.5. Correct.
- **Unfed, and the game replayed on a second device** (G* = 3 on each device):
  - C = credit(min(0 + 6, 5)) = **4.5 = P**.
  - So the replay erases the whole debt of an unfed day. This contradicts DA-GAME-1's "a replay on a second device adds nothing" (finding 1, part b).
- **Non-game sizing** is unchanged and still correct.
  - Ear: 6 × 15 s + 15 s = 105 s, so **2 min**.
  - Voice: 3 × 45 s + 15 s = 150 s, so **3 min**.
  - `runcatcher` at Voice 30: Range's floor there is 4, so `vocalWarm` = 3, and a hosted segment needs **9** minutes.

## Findings

### 1. MAJOR (DA): the cover row stores one credited time per axis, so the game term, which counts "fed or not", cannot be computed from the rows. The game term also has no clamp of its own

**Where:** DA §9.1 (C), §11.2 (row `ax:<course>:cover`, the cell `takes.fed.eff10.cred10.wall10`), §9.2 Inputs ("the cover row"), DA-GAME-1.

**Problem.**

**(a) The cell cannot separate the game time.**
- v16.2's C is `credit(min([fed ? Σ guard(W*) : 0] + Σ guard_g(G*), Σ B + Bg))`.
- The ledger is "a pure fold of the rows" (§9.2), and its inputs are the cover row's cells and records.
- A cell holds one `cred10` per (device, day, axis): "credited (≤ budget)".
- The game clock and the non-game W* therefore land in one number, or the game clock is not stored at all. §11.2 does not say which, and it does not say whether "budget" there means B or B + Bg.
- "Fed" is a cross-device sum of the qualifying counts (§11.2, "the takes of all devices that day are summed"), so a device cannot know at write time whether its non-game time will count.
- So, from the rows:
  - **the unfed-day value cannot be built.** The worked example's C = 3, the game term alone, needs the game credit stored apart from the non-game credit;
  - `guard_g` needs its own E against its own clock, and `eff10` is a single field.
- As written, an implementer must either drop the game term on unfed days, so the game minutes are lost, or count the non-game time even when unfed.

**(b) The game term has no clamp of its own.**
- The only cap is the joint `min(…, Σ B + Bg)`.
- v16.1 capped the game at its block: `min(guard_g(game clock), game block)`. v16.2 dropped that cap.
- On an unfed day, a game replayed on a second device, or a game whose clock runs past its block (G* is the clock whenever the planner did not end the piece), fills the non-game share of the clamp. Step 2 shows C = 4.5 = P with no measured take at all.
- So DA-GAME-1's "the game term is clamped across devices (a replay on a second device adds nothing)" fails on unfed days, and the hosted axis looks balanced while its measured part is skipped.

**Fix.**
1. **Give the cell a game field.** Store per (device, day, axis) `takes.fed.eff10.cred10.wall10[.gcred10.geff10]`:
   - `cred10` / `eff10` hold the non-game pieces only (W*, E);
   - `gcred10` / `geff10` hold the game pieces (G*, game-answer E at 15 s);
   - the trailing pair is present only on game axes, about 8 characters a cell on Ear and Voice days. Re-check DA-SYNC-2's 16 KB bound for those courses.
   - Then C reads `fed ? Σ_dev guard(cred, eff) : 0` plus `Σ_dev guard_g(gcred, geff)` from the rows.
2. **Clamp the game term by its own plan:**

   ```
   C(a, k) = credit( min( [fed ? Σ_dev guard(W*) : 0] + min( Σ_dev guard_g(G*), Bg(a, k) ),  Σ B + Bg(a, k) ) ) + …
   ```

   - The fed follower is unchanged: 2 + min(3, 3) = 5, so 4.5.
   - The unfed replay gives min(6, 3) = 3, so C = 3.
3. **Extend DA-GAME-1:**
   - an unfed day with the game replayed on a second device gives C = credit(Bg);
   - a cell round-trip (write, merge, fold) reproduces the worked example's 4.5 and 3.

### 2. minor (DA): "Improvisation Level 3 → T5" is wrong under PM §3.4; T5 has no content, so the working tier is T6

**Where:** DA §3.6 examples, §0 v16.2 row 2, DA-COV-EAR-1's "Grouped tiers" case ("an Improvisation Level 3 learner gets picks on T5"), and the relay text's "Improvisation L3".

**Problem.**
- PM §3.4's count row for Improvisation reads `— · 1 · 1 · 1 · — · (tier 5 content) · [A] 6–8`.
- Its prose says "L5 is offered only once tier 5 has content (the [S] ABRSM Jazz G5 4-bar answer)".
- So today both T4 and T5 have |E| = 0. Under DA's own definition (the lowest content-bearing tier above the level, with the content-less tiers grouped into it), an Improvisation L3 learner's working tier is the **T4–T6 group**, served at T6, not T5.
- The fixture case cannot be set up: E(T5) is empty.
- The definition is right. Only the example and the fixture are wrong.

**Code check (relay to PM, not a DA defect).**
- `call-response` has **four** levels in src (topicsSkills.ts:449–457; placement.ts:167–170, difficulty 1560 for level 4). PM places only levels 1–3, and "each topic level has exactly one tier".
- All four levels are **two-choice** ("A call, then two answers", topicsSkills.ts:470). PM §3.2 says two-choice trials never count, and PM §3.3 says rounds use no two-choice items.
- So on today's code Improvisation T1–T3 have |E| = 0 as well, and DA's "Improvisation with no level → T1" holds only after the content fix PM §3.4 already anticipates (a quick-format variant).
- PM should either note the format change or mark these tiers as content gaps.

**Fix.**
- Replace "Improvisation Level 3 → T5 (T4 grouped)" with "Improvisation Level 3 → the T4–T6 group (T4 and T5 have no content until the ABRSM G5 answer lands; then T5)", in §3.6, §0 and DA-COV-EAR-1.
- Make the fixture read "…gets picks on the next content-bearing tier above 3 (T6 today)", or build it on a fixture tier table instead of the live one.
- Relay the `call-response` two-choice and level-4 placement points to PM §3.4.

### 3. minor (DA): `SuggestInput.leaveOut` is never read, and the `PathInput.leaveOut` field and two tests are not named

**Where:** DA §8 "Leave out" ("the course-scoping `INTAKE_AREAS` filter stays, through `SuggestInput.leaveOut`, workout2.ts:83, renamed `outOfCourse`"), DA-LEAVE-1.

**Problem.** Grep of src/ for `leaveOut`, `pathLeaveOut` and `LeaveOut` confirms that every site the spec names exists. It also shows the following.

- **`SuggestInput.leaveOut` is dead today.**
  - workout2.ts declares it (:83), and App.tsx:2984 fills it, `INTAKE_AREAS` filter included.
  - **No line in workout2.ts reads it.** The only `leaveOut` reads in the engine are path.ts:932/:933/:1133/:1314 and `validateTemplate`'s own `ok.leaveOut` (:218).
  - So "the course-scoping filter stays, through `SuggestInput.leaveOut`" names a mechanism that does nothing. Renaming it to `outOfCourse` keeps a dead field and implies a behaviour the suggestion lacks. (Round 2's minor 6 made the same assumption.)
- **The `PathInput.leaveOut` field is not named.**
  - Once :932 drops the area test and :933 reads `noSing` only, the field at path.ts:206 is read only by :1133 and :1314, which the spec also changes.
  - It is written by Path.tsx:170 and courses.ts:230, and it appears in `eligible`'s `Pick<PathInput, 'leaveOut' | …>` (path.ts:925).
  - The spec never says whether the field goes.
- **Two tests assert today's `courseInput` filter:** tests/courses.test.ts:76 (`not.toContain('voice')`) and tests/drumKit.test.ts:164 (`not.toContain('instrument')`).

**Fix.**
- Replace the rename with "drop `SuggestInput.leaveOut` and its App.tsx:2984 argument (unread; course scoping already comes from the course's own blocks)". If course scoping is meant to apply, specify where `suggestBase` / `suggestEar` / `suggestInstrument` read it.
- Add "`PathInput.leaveOut` (path.ts:206, :925; written at Path.tsx:170 and courses.ts:230) is dropped".
- List the two tests under DA-LEAVE-1 as rewritten: assert that `courseInput` keeps `noSing: false` for Voice.

### 4. minor (both): pins

**Where:** DA header; BADGES header and §0.19.

**Problem.**
- DA cites TV v32.2 and BADGES v13.5 as "working tree". BADGES cites TV v32.2 and DA v16.2 as "working tree".
- All three are committed in `b29b7bcb`.
- SOCIAL v2.4 is in the working tree, uncommitted. Nothing in it is addressed to DA or BADGES.

**Fix.** Pin `b29b7bcb` for TV v32.2, DA v16.2 and BADGES v13.5. Re-pin SOCIAL when v2.4 is committed.

### 5. MAJOR (BADGES): the `lickClosedAt` stamp written in `recordDrillNow` is erased by the next save from the lick screen, because it does not change `rev`

**Where:** BADGES §1.1, the `lickClosedAt` bullet (the write in `recordDrillNow`) and "Stamped on merge too"; the B10 lick cases; B12.

**Problem.**

**How a save from the lick screen erases the stamp.**
- `LickTrainer` keeps its own copy of every item it has played: `local.current[drill.itemId] = lad.state` (LickTrainer.tsx:197). `stateOf` prefers that copy (:157). Each take is built with `applyTake` on it and saved through `App.take` → `store.recordDrill` (App.tsx:2218).
- `recordDrillNow` merges only when the revisions differ: `staleWrite` returns the incoming state unchanged when `stored.rev === state.rev` (progress.ts:953).
- v13.5 stamps `lickClosedAt` on every existing item of the (lick, instrument) inside `recordDrillNow`. It does not give those items a new `rev`, unlike `mergeDrillItemsNow` (:1183–1185), and `applyTake` never writes the field.
- So the very next save from the screen's copy of any of those items has the same `rev` and no `lickClosedAt`, and it overwrites the stamp.
- Example: the closing take on key 3, then another take on key 3 (the hands-free session repeats takes on one item), or a replay of keys 1–2 in the same session.

**Consequences.**
- The "set-once" date is lost on every item the session touches again.
- D08 reads "the earliest `lickClosedAt` over the lick's items". If all of them were overwritten, "first returns `closed`" fires again on a later take and stamps a **later** date.
- If a `targetBpm` rise has meanwhile made `lickStatus` read below `closed`, the lick drops out of D08's count, which contradicts "counted once closed".
- When signed in, a later pull can heal the date: the server copy keeps it and `mergeItem` takes the earliest. Signed out, or before the first push, nothing heals it.
- The stamped siblings are also not marked dirty (`markDrillDirty([state.itemId])` only, :1072).

**A second gap: test takes.**
- Level-test takes run through `recordDrillNow` (LT A-PM-3 step 4), and B12 says a test take never writes the set-once fields.
- The new write site does not exclude `state.test`.
- After an erasure as above, a test take could re-stamp the lick with the test's date.

**Fix.** In `recordDrillNow`, when the stamp fires:
- give every stamped item a new `rev`, as `mergeDrillItemsNow` does (`m<time36><rand>`), so the screen's next save goes through `staleWrite` → `mergeItem`, which keeps the earliest `lickClosedAt`;
- `markDrillDirty` every stamped id;
- return the stamped items in `next`, so `setProgress` and `onMerged`-style refreshes hand the screen the new copies.

Also:
- belt and braces: make `staleWrite` carry `lickClosedAt` forward from `stored` even when the revisions are equal: `min(stored.lickClosedAt, state.lickClosedAt)`;
- skip the stamp when `state.test` (B12).

Add a B10 case: close a lick on key 3, then save two more takes on key 3 and one on key 1 from the same `LickTrainer` copies, signed out. `lickClosedAt` and the D08 date must not change.

### 6. minor (BADGES): two wording slips in the merge hook

**Where:** BADGES §1.1 "Stamped on merge too"; §0.19 row 3.

**Problem.**

**(a) `staleWrite` cannot run a lick-level check.**
- The spec runs the cross-item re-check "in `staleWrite`'s merge (progress.ts:954)".
- `staleWrite` (progress.ts:952–956) is a pure per-item function `(stored, state) → ItemState`. It has no access to the lick's other items, so it cannot evaluate `lickStatus`.
- Its callers are `recordDrillNow` (:1051) and `setDrillItem` (:1118). The first already runs the check after it, per §1.1.

**(b) Adding an id to `changed` does not push it.**
- The spec says "newly stamped items are added to `changed`, so the push (drillSync.ts:111–112) converges".
- The re-push list is built from the **remote** ids only: `remote.filter((x) => r.items[x.itemId] && !sameItem(...))`. Adding a local-only sibling to `changed` re-revs it but does not mark it dirty.
- Convergence still holds, because the remote item that triggered the close is itself stamped, so it differs and is re-pushed, and D08 reads the earliest date over the lick's items. The stated mechanism is still wrong.

**Fix.**
- Replace "and in `staleWrite`'s merge (progress.ts:954)" with "and after `staleWrite` in `setDrillItem` (progress.ts:1118), as in `recordDrillNow`".
- Replace "added to `changed`, so the push converges" with "added to `changed` (new `rev`). The remote item of the lick is re-pushed by drillSync.ts:111–112 because it now differs, which carries the date. Local-only siblings are marked dirty with `markDrillDirty`."

### 7. minor (BADGES): B10's two-device case does not name the reverse map from item id to lick

**Where:** BADGES §1.1 ("when the recorded item id maps to a (lick, instrument) through `lickItemId`").

**Problem.**
- `lickItemId(l, inst, k)` (licks.ts:519) runs forward only.
- On piano, a line lick with `src` returns the **technique family's** item id (`l.src.item.replace('{k}', …)`). So a plain technique take on that item (Drills.tsx) also lands in the lick's set.
- That is right under PM §5.1, which shares the progress, but the spec does not say so.
- The reverse lookup has to be an index over `LICKS` × 4 instruments × 12 keys, with the possibility that one item id maps to more than one lick.

**Fix.**
- Name the index: `lickOfItem: Map<itemId, {l, inst}[]>`, built once from `LICKS`.
- State that technique takes on a line lick's piano items count toward that lick's close.
- Add one B10 case: a line lick closed through Drills.tsx takes on its family items gets `lickClosedAt`.

## Step 3: new parts checked and correct (no finding)

**DA**
- **One credit over the day's total:**
  - P and C agree for the exact follower on Ear and on Voice (step 2);
  - `Bg` is in the plan record as `<m>g<g>`, with m including g, so the non-game B = m − g;
  - the game block is a P/C-only line in §3.1 and §9.3a, and it stays outside "fed", `minTakes` and the weekly count.
- **The 15 s game-answer cost.** `guard_g` with active seconds per answer measured from prompt to answer tiles the game's time, so it does not bind for an honest player, discrete-answer and gate games alike. "Or the game's own per-answer constant" leaves room for long single answers such as `holdnote`.
- **The working-tier definition** follows PM §3.4's grouping exactly. Examples checked against PM's count table:
  - Melody L6 → the T7…T8 group (T7 "—", T8 = 3: `guide-line`, `jazz-phrase`, `interval-cells`; `jazz-dictation` is `inRound: false`) ✓
  - Theory with no level → T1 (no T0; T1 = 2) ✓
  - Improvisation with no level → T1 (per PM's table; see finding 2 for the code) ✓
  - Level 2 → T3, never T8 ✓
  - a null level means above −1, and a placed area with no level means at or above its placed tier, which is consistent with PM §3.1 (placement gives no level).
- **The relay** to PM §3.2 condition 1 and §13 A-DA-COV is in Appendix D and §14. PM v12.1's "current level + 1" (PM :653) is quoted correctly.
- **Leave-out writers and readers.** Every site the spec names is confirmed: path.ts:932/:933/:1133/:1314, Path.tsx:170/:214, App.tsx:2975/:2984/:2989/:3376/:4000, workout2.ts:83/:218, courses.ts:230, intake.ts:36, Intake.tsx:312/:328/:498–501, Onboarding.tsx:104/:110, SettingsScreen.tsx:211–214, TodayExtras.tsx:32/:40, progress.ts:366. Nothing else in src/ touches these names (finding 3 covers the unnamed field and tests).
- **The vocal warm-up rule** is consistent across §4.2 rules 1 and 8, §11.1's Range row and DA-GAME-1.

**BADGES**
- **The write site.** `recordDrillNow` runs under `drillLock` (:1045) after `staleWrite` (:1051), and holds `p.drillItems`, so `lickStatus(l, inst, p.drillItems ∪ {state})` is evaluable there. `applyTake` (ladder.ts:119) stays per item.
- **The merge site.** `drillSyncNow` → `store.mergeDrillItems` → `mergeDrillItemsNow` → `mergeItems` (App.tsx:366–375, progress.ts:1176–1181, drillMerge.ts:122) is the only path by which other devices' drill items arrive. `mergeSynced` keeps local `drillItems` (sync.ts:69), so leaving it out is correct.
- **`r.changed` re-revs.** `mergeDrillItemsNow` re-revs every id in `r.changed` (:1183–1185), so stamped items added before that loop get a new `rev` there, unlike on the write path (finding 5).
- **The B10 two-device case** converges as described: A pushes keys 1–2, B pulls them and stamps keys 1–3, B's key 3 and the re-pushed keys 1–2 carry the date, and A's next pull takes the earliest. No further lick take is needed.
- **The backfill caveat** (round-2 minor 10) is exact.
- **Pins and visibility.**
  - §5.9 and §6.5 match SOCIAL v2.3 §2.1 / §3.3 / §3.4: every F pin is effort class.
  - SOCIAL v2.4 in the working tree adds "K badges are levels class for posts and pins", which matches §5.9.
  - D08 counts static `LICKS` only (39), so `settings.lickBook` is not needed inside `recordDrillNow`.
