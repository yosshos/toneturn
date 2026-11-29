# Review: SPEC-BADGES v2, round 2 (independent, spec-only)

**Reviewed:** docs/SPEC-BADGES.md at `62eb9477` (branch `redesign-v2`). `git diff fdef9de5 62eb9477 -- src supabase` is empty, so the code basis is the spec's own. Cross-spec basis: SPEC-PROGRESS-MODEL v3 (`e1253a59`, "PM"), SPEC-TEACHER-VIEW v9 (HEAD, "TV"), docs/REVIEW-BADGES-round1.md.

**Re-run and counted myself** (scratchpad `review2/cnt.ts`, `review2/d.ts`, bundled with rolldown; `badges/pacing2.mjs` re-run):
- `node pacing2.mjs --unreached` reproduces `out2.txt` byte for byte. The §7.3 table matches it.
- Supply on HEAD matches §1.2: ear shapes 51 / 54 / 59 / 29; sight shapes 59 / 17 / 42 / 42; 12-key levels 733 / 367 / 414 / 0; standards 22 / 14 / 16 / 8 / 7 / 7 and pieces 36 / 23 / 24 / 13 / 14 / 12 (keys / guitar / bass / drums / voice / ear); `LICKS` 39; verified course games ear 30, keys 22, guitar 16, bass 12, drums 11, voice 9.
- Every E01, E02, R01, R03, D03 and D08 tier is ≤ 0.6 × that supply.
- 816 piano items carry `:contrary`, all of them `RL`. k-first level 2 is "C position, hands together". `d-first:5:rock:*` exists.
- Citations checked: Drills.tsx:3358–3359 and :3423–3424, ladder.ts:21 and :119, progress.ts:1045–1068 and :1587, stats.ts:441–466 and :82, practiceTime.ts:35 and :296–303, the fine-pitch tag (lesson.ts:1991, topicsEar.ts:22), streak.ts:92, the drum id shape, licks.ts:519.

**Verdict: NOT CLEAN.** There are 3 blockers (R1–R3), 3 major issues (R4–R6) and 18 minor notes. The structure from round 1 stands: earned = shown, pace only the card, catalogue as data, a pure engine, no XP, L01 restored. The holes are in A-PM-3's reach into the App and result layer, in tiers without a supply, and in one self-reported trigger.

---

## 1. Blockers

### R1. The test-take flag stops at `applyTake` / `drillEvents`. The App layer still turns a level test into a practice session, a practice day, technique minutes and an F01

**Evidence (HEAD)**
- **Every test take still goes through `App.take()`** (App.tsx:2199, the `onTake` of Drills, :5034 → :5051). Neither A-PM-3 nor B12 covers what it does:
  - `bumpTake` → `takeCounts` (:2206), which is the daily cap;
  - `noteTake` → `drillSession` (:2213);
  - `saveRun(... bandMs)` (:2217), the session's band time;
  - `creditTodayTake` (:5035, :3240), which credits today's plan block.
- **The test ends as a result row.**
  - `onTestDone` → `techResult('technique-test')` (App.tsx:5078) → `store.recordCompletion` (:2268–2276) with `total` = the test's take count.
  - A test opened from the Drills hub (not `startTest`) ends instead on `onBack` → `techResult('technique')` (:5055). That is an ordinary technique session made of test takes.
  - `recordCompletion` → `applyResult` → `addSessionStats` puts the day in `stats.days` (progress.ts:1567–1578). `practiceDays` adds every history row's day (progress.ts:1589–1593).
  - Result: a practice day, a streak day and a session (`sessionsSince`, courseStart.ts:197). **F01's own rule fires**, because it accepts "the first `LessonResult` with `course === c` that is not placement, XP-only or a log", and `technique-test` / `technique` is none of those. **So B6(b) fails as written.**
- **Ledger time is booked as technique.**
  - `recordDrillNow` → `bookDrillTake` (progress.ts:1066 → storage/practice.ts:230–239) books kind `'technique'` explicitly. It never reads a clock kind.
  - The result's `xpCounted` branch (practice.ts:262–268) books the tail as `'technique'`.
  - A-PM-3 step 5 only moves `lessonId === 'placement'` to kind `test`. The instrument test's minutes stay measured, so they reach P03 and, through `measuredDays` → `markPracticeDay`, `stats.days`.
- **§1.1's claim is not backed by the amendment.** §1.1 says `practiceDays` "after A-PM-3 never gets a day from a test take or a placement row". A-PM-3 step 3 only filters the `g:` event branch. The history branch still counts `placement` (Ear Find my level) and `technique-test` rows.
- **Cross-spec conflict with TV v9.**
  - TV's kind table (SPEC-TEACHER-VIEW §4.3, "Kind table") maps `placement` to kind `ear`. That kind counts for the server streak, and `bookResult` books its lap under `ledgerKindOf(resultKind(r))`.
  - A-PM-3 step 5 books the same row as `test`.
  - TV's id list for `tv-kind-parity-sql` does not include `technique-test` at all.
  - So the client and server streaks diverge (`tv-server-streak-matches-client`).
- **"Every visible reader skips them" is asserted, not listed.** Raw `ratingEvents` readers outside the A-PM-3 list:
  - `dailyQuests` / `bestRun` (quests.ts:43, :65), which filter `set` only. A level test can complete "10 right in a row";
  - Path `events` (Path.tsx:176);
  - `plateausOf` (PracticeDiary.tsx:667);
  - SkillMap `foldSubs` (SkillMap.tsx:136);
  - Arcade `areaProgress` (Arcade.tsx:393);
  - catchup.ts:36;
  - Compare `foldFromMemo` (Compare.tsx:78).
- **The level test itself survives the flag.** Its placement comes from `summary` → `drillStart` (Drills.tsx:700–704). The strand state is local (`recordTake`, `step(m.verdict)`). The voice test never calls `recordVocal` (Vocal.tsx:838, VoiceTimed.tsx:114). Nothing it needs is lost. The breakage is only in what still leaks.

**Fix (A-PM-3, new steps 4b–4e)**
1. **`take()` with `test`:** no `bumpTake`, `noteTake`, band time or `creditTodayTake`. Only `recordDrill(st, evs, 0, m, { test: true })`.
2. **`recordDrillNow` with `test`:** `bookDrillTake` books kind `test`, or nothing.
3. **One result row for the test.** The test writes exactly one row (`technique-test`; Ear `placement`), and its kind is **`test` in TV's kind table and in the SQL twin**. `practiceDays`, `addSessionStats`, `sessionsSince`, F01, B01 and the server streak skip it. `levelTested` (courseStart.ts:207) keeps reading it. The hub-launched test must end with this row, not `technique`.
4. **One helper for events.** Add a `practiceEvents(p)` helper (no `set`, no `test`). A guard bans raw `p.ratingEvents` reads in `src/ui` and in the badge, quest, path and stats engines, except the Elo fold.
5. **B6(b) and B12 additions:** after a hub-launched and a startTest level test, `history` has one `test`-kind row; `practiceDays`, the ledger's `measuredMsOn`, `takeCounts` and `sessionsSince` are unchanged; and F01 is absent.

### R2. D13 "reachable by construction" is false for C01, C02, B01 and voice C03. They have no `supply()`, so B11 never checks them

**Evidence.** These are path supplies from `buildPath(courseBase(c, 'student', [], jazz))`, using all eligible steps (`progress.total`) and units ≈ steps / `UNIT_LEN[10]` = 8 (path.ts:280):

| Course | Steps (jazz off / on) | ≈ Units | C01 20·60·120·250, 0.6 × steps | C02 3·10·25·50, 0.6 × units |
|---|---|---|---|---|
| ear | 475 / 762 | 59 / 95 | ok | **IV** over (jazz off) |
| keys | 456 / 848 | 57 / 106 | ok | **IV** over (jazz off) |
| guitar | 266 / 464 | 33 / 58 | **IV** over (jazz off) | **III, IV** over |
| bass | 301 / 462 | 37 / 57 | **IV** over (jazz off) | **III, IV** over |
| voice | 191 / 232 | 24 / 29 | **III, IV** over | **III, IV** over (III = 25 > every unit) |
| drums | 225 / 252 | 28 / 31 | **IV** over | **III, IV** over |

- **C01** counts only concept steps at near / closed, a subset of these steps, so the overruns hold a fortiori.
- **C03 on voice:** the voice path has 20 topic steps, against tiers 5 · 20 · 60 · 150. The spec does not say whether voice's C03 reads the voice course's topics or the Ear course's.
- **B01 "Full Week"** needs a non-known take in the By ear and Sight-reading areas every week (the B01 row: "Known channels don't count"). Its supply of weeks is therefore bounded by fresh shapes where no seeded dose exists:
  - guitar Sight-reading: 17 shapes (channelPlan.ts:296–297: guitar / bass have "no generator seed … none left: no dose"). So 26 and 52 are unreachable;
  - bass Sight-reading: 42 shapes, so 26 and 52 are over 0.6 × supply.
  - Unless SPEC-DAILY-ALLOCATION §7 adds a seeded dose there, these tiers can never close.
- **Consequences.**
  - §2.5's "a 'Next up' row always has a reachable target" is false.
  - So is D13 and T5's "holds by construction". The model's "not reached in 2 years" list hides this, because the model has no path or unit supply.

**Fix**
- Give C01, C02, C03 and B01 a `supply()`: concept steps per course and pack state; units per course at the learner's unit length; topic-levels per course; and the reachable full weeks, i.e. unbounded only where both channel areas have a seeded dose.
- Set per-course tiers at ≤ 0.6 × supply, as R01 does. Drop tiers over supply.
- State which topics voice C03 reads.
- Make B11 fail when a tiered def with a catalogue-bound value has no `supply`. Only the P, S and E06 defs may declare `'unbounded'`, by name.

### R3. R03 "By Heart" and D02's piece rung are self-reported. They break "only measured practice counts" and B3

**Evidence**
- **The rung is a checklist.** `pieceLadder(status, memorised)` (statusLadder.ts:132) gets `memorised` from `memoProgress(memo, id).done >= MEMO_STEPS.length` (Repertoire.tsx:292, :441). The memo steps are ticked by hand: `toggleMemoStep`, "Tick / untick a step" (practiceMethod.ts:259–272). Two of them are plainly off-app: "Sing it" and "Perform it: for someone, or record it".
- **It is device-local.** `MemoState` lives in localStorage `tt.tuneMemo.v1` (practiceMethod.ts:279–281). It is not in `Progress` or `Settings`, so `badgeCtx` would have to read storage. That breaks B3(1) and is not synced (D1's union cannot see it).
- **Which badges read it:** R03 counts only this rung. D02 counts it as one of its three sources (`pieceLadder`). `levelLadder` / `lickLadder` use `memoryPassed(st)`, a measured unaided take, and are fine.

**Fix**
- Drop `pieceLadder` from D02.
- Redefine R03 on a measured memory pass: a piece played clean with the score hidden (an `unaided` channel take on the piece's items, or the piece coach's measured memory step). Otherwise remove R03 and keep 69 + K, telling the owner, since O1 fixed 70.
- Keep the memo checklist as a study aid with no badge.

---

## 2. Major issues

### R4. Two harness targets fail by construction on the spec's own catalogue, and the named levers cannot fix them

**Evidence**
- **T3 (≤ 6 non-Level events in any week).** Dedicated week 1 is 10 on every course. Re-running with `LOG=keys/dedicated/0` shows the events: F01, F02, F03, F04, F06, F07, F08, F20, P01#1 and P03#1.
- **The levers in §7.3 can't reach it:**
  - "Dedicated week 1: raise F08 / T02" cannot work. T02 tier I needs ≥ 14 days after `firstClean`, so it can never fire in week 1.
  - F08 is a single first ("some `unaided.clean` ≥ 1") with no threshold to raise.
  - What remains is firsts the owner asked for, plus the 7-day streak and 5 hours.
- **T4 (≥ 90 % of runs without an empty week).** The placed persona has an empty week in 16 of 24 runs. §7.3 says this is "allowed by R2", but T4 has no exemption, and §9 turns T2–T4 to fail mode at B4.

**Judgement on the stated misses**
- **T2 misses are acceptable to hand to B2.** These are regular and daily in months 2–3 (1.8 against about 1) and casual in weeks 2–4 (1.0, at −50 %). The model is crude and the levers (G01 / R04 / D02 / P02 / P03 tier I) are real thresholds.
- **The casual T4 miss (87 %) is acceptable for B2 as well.**
- **The T3 and placed-T4 misses are not tuning problems.** They are target definitions that contradict D2/D11 and the owner-requested firsts. They must be restated now, or B4 cannot pass.

**Fix**
- T3 applies from week 2, or excludes the F family and L01 (hidden, single and front-loaded by design).
- T4 exempts the placed persona's weeks before its first measured level-up, or applies only to the non-placed personas.
- Delete the "raise F08 / T02" lever.

### R5. The card priority hides the owner's named firsts on the days they happen

**Evidence**
- §6.2 gives the priority L01 > F > …, and a badge card carries an "Also:" line only for other L01s.
- On keys, F04 Hands Together falls on day 1–2, k-first level 2. The model's casual run has F04 in week 2 next to two L01s. Areas open every ~2 practice days through week 3.
- So the owner's "first time hands together" and "first contrary motion" usually end up in "+2 badges on the shelf", while a First steps card takes the modal.
- The level-up card already uses "Also: <name>" (PM §6.11). The badge card does not.

**Answer to "is one card per session enough?"** Yes, for the count. Week 1 gets about one modal per session end, which is AB's "about 1 per practice day". PM §6.11 shares the host, so a level-up and a badge never stack. What is missing is naming, not throttling.

**Fix**
- The badge card names up to 2 more of the session's badges: "Also: Hands together · Time · First steps". Only the rest go to "+N on the shelf".
- Rank F04 and F05 (the owner's examples) with L01, ahead of the rest of F.

### R6. Two Ear "precision" badges are luck-driven measures

**Evidence**
- **E04** reads `counts.pitchMemoryCents`, a min over every single Pitch Memory trial (`Math.abs(memory.cents)`, 'min', progress.ts:1209) once 5 days are logged. One lucky trial within 10¢ earns tier III permanently.
- **E05** is a 2-choice question ("higher or lower", topicsEar.ts:20–31). The rule is "≥ 8 items at ≥ 80 % first-try" in one lesson, so a pure guesser passes a given lesson with p = 9/256 ≈ 3.5 %. Over many lessons the 10¢ tier falls to chance.
- Both are presented as measured facts ("{n}¢ from memory").

**Fix**
- **E04:** the day's median absolute error over ≥ 8 trials, on ≥ 3 days (min of those daily medians).
- **E05:** ≥ 20 trials at a level over ≥ 2 days with a Wilson 95 % lower bound ≥ 0.75. Or keep 8 items but require 2 separate days.

---

## 3. Minor notes

1. **A-PM-3's unchanged-field list misses `last` and `activeMs`.** `applyTake` writes both (ladder.ts:150, :152). `activeMs` feeds the key-page minutes (keyIndex.ts:126, :151) and projection minutes (projection.ts:78). Add both to B12. Add the `test` merge to `drillMerge.ts` (:77 is the activeMs precedent).
2. **Selection still reads `takes`.** `unseenIn` (channelPlan.ts:263) and the piano dose (:295) treat a tested item (`takes` 0) as unseen. `sightCheckDrill` calls `sightDrill` with today's `day`, so today's sight dose is exactly the test's sight item. After A-PM-3 it is shown again as "Sight dose" but is known, and the day's fresh dose is lost. Selection should read `channelSeen` / `test`.
3. **V01 milestones are independent rules** (badges.ts:939–945). A lone `tech:voice:milestone:jazz-singer` migrates to `V01#3` without #1–#2, and "every tier passed through" would also award I–II when only III's refs pass. Make V01 cumulative (tier k = refs of 1…k all passed). Migrate only the implied prefix.
4. **D05 contradiction.** §2.7 says `even-*` are "re-derived from data", but `evenCvTarget` "starts empty" and nothing seeds it. Either seed it from piano `RL` items' `history.cv` at `bpm` ≥ 0.95 × `targetBpm` (if it is the same measure as `m.cv`), or say D05 is earned anew.
5. **`techniqueOf` conflict.** PM v3 §8.1 (rankBadges row) deletes `techniqueOf`. SPEC-BADGES §3.1 keeps it, and the K triggers, T04, F14 and F15 rely on `cleanItemsOf` over `technique.cleanItems`. Add an A-PM amendment.
6. **Writers vs TV v9.** §2.6 runs "after `store.saveProgress` resolves" and writes "one `patchProgress`". TV v9 removes `saveProgress`, and no `patchProgress` exists (only `patchRewards`, progress.ts:1094). Write `updateProgress(p => ({ ...p, badges: badgeLogAfter(p.badges, evaluate(p)).log }))`, and route the B0 writers through `updateProgress` too.
7. **TV-side drift (for TV's next round):** TV §8 still names "SPEC-BADGES v1" (TV:1077), and its kind-parity id list lacks `technique-test`.
8. **Inventory gaps for the `achievements` route:**
   - App.tsx:321 (the `Route` union);
   - :343 (the hash list);
   - :569 (the redirect list);
   - Arcade.tsx:108 (the `NavIcon` id type);
   - Menu.tsx:17 (the `onNavigate` union).
9. **Citation.** `tiersCleared` is gameTiers.ts:1296 and takes a `DynName`, not courseRows.ts:24 with a number.
10. **F11 / E03 can't be attributed to a course.** `tx:L<n>` ids carry no instrument or course (badges.ts:719). The Ear course can't be told apart from keys. Declare them global, or key tx items by instrument.
11. **L03 at n = 0.** A course rise to Level 0 exists (PM §2.8). Say whether L03 starts at n ≥ 1 (recommended; Level 0 is L01's job).
12. **T03 reachability** depends on the coach's `over` mode (coach.ts:143 `OVER_MAX` 1.6, entered only past the last step with one key, :619–637). Give it a `supply`, or a sentence saying where above-target takes come from.
13. **P03 backfill.** "Mirrored on each save" fills `am` only from B0 on. Backfill it once from the device's 400-day ledger at migration.
14. **B3's Proxy is buildable but proves less than it says.**
    - It shows that defs touch only named views, not that the views are measured.
    - Proxy `instances`, `remains` and `supply` too, and run it over the B2 learner fixtures for branch coverage. `value(emptyCtx)` alone short-circuits.
    - Test the views' construction in `badgeCtx` separately.
    - `tests/guards/ast.ts` doesn't exist yet. It is PM phase 0's helper, so the dependency should be stated.
15. **Status line.** It says "nothing was committed", but v2 is commit `62eb9477`.
16. **Model location.** The §7.3 model lives in a temp scratchpad path. Copy it to `scripts/` so the next round can re-run it.
17. **PM v4 hasn't absorbed the amendments.** The working-tree PM v4 has none of A-PM-1…7 yet, and E0 depends on A-PM-3. List them in PM v4 before E0 is built.
18. **Drum grooves.** F17's groove list omits `d-brush` and `d-oddtempo`. That is fine for a first groove, but it should be said so the course-change checklist doesn't flag it.

---

## 4. Round 1 items

| Item | Status |
|---|---|
| R1 new skill | **Fixed** (L01 per area, hidden, card per A-PM-7; PM D5 / §6.12 consistent). See R5 for card priority |
| R2 release queue | **Fixed** (no queue; earned = shown; one log for Recent / Next up / pips; device-local card candidates) |
| R3 test takes | **Partly fixed.** The per-take flag is right, but it does not reach `App.take`, the result row or the ledger (new R1) |
| R4 pacing / supply | **Partly fixed.** Supply tiers for E / R / D03 / D08 hold. C01, C02, B01 and voice C03 are unchecked (new R2). The model is re-run and reported as assumptions |
| R5 voice sight | Fixed |
| R6 migration | Mostly fixed. V01 non-cumulative (m3) and the D05 wording (m4) remain |
| R7 sync | Fixed (pure union, filter at read, explicit `am` max with the loss documented) |
| R8 guards | Fixed (B2 `data-name`, L03 / F19 reworded, S02 by name, B11 / B12 added). B3 buildability: m14 |
| m1–m5, m8, m9, m11–m15 | Fixed |
| m6 E02 / E04 | E02 fixed. E04 reworked but still luck-driven (R6) |
| m7 P03 test time | Incomplete: `bookDrillTake` and the `xpCounted` branch still book `technique` (R1) |
| m10 inventory | Mostly fixed. More sites in m8 |

## 5. Owner examples

| Example | Badge | Verdict |
|---|---|---|
| Persistence | P01–P05, F20, F21; steady weeks and hours lead | Met |
| A topic | C03 (Ear; voice unclear, R2), C01 | Met for Ear. Voice C03 needs its supply defined |
| A tempo rise | T02 (≥ 14 days after the first clean), T03 | Met |
| A new skill | L01 First steps per area | Met. Shown as a card (R5 for the competing firsts) |
| First time hands together | F04 (piano families, `RL`, clean) | Met. Often hidden behind an L01 card (R5) |
| First contrary motion | F05 (`:contrary` in the item id; 816 items, all `RL`) | Met. Same card caveat |

## 6. To be clean

Round 3 needs:
- R1, with A-PM-3 extended to `App.take`, the result row and ledger kind, a `test` result kind agreed with TV, and the event-reader helper;
- R2, with supplies and per-course tiers for C01, C02, C03 and B01, and B11 strict;
- R3, with R03 / D02 on measured memory only;
- R4–R6 fixed.

The minor notes can ride along.

**Verdict: NOT CLEAN.**
