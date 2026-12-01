# Review: SPEC-SKILL-MAP v5, round 4 (independent, 2026-11-29)

**Verdict: NOT CLEAN.** I found 4 substantive issues. Each fix is short, but two of them change behaviour the spec promises:
- **S1:** the band step as written caps Comping for every pianist or guitarist with Afro-Cuban or soul in focus, today, with no band source in reach. This contradicts SM-BAND-1 and the "inert until a source exists" promise.
- **S3:** the "synced" stores (sticky pass records, `rankHW`, the logs) have no carrier and no merge rule in the code base. So "a passed exercise never reverts" does not hold across two devices.

The rest of v5 holds against the code. Round 3's S2, S3, S4, S6 and S8 are resolved in substance. Round 3's S1, S5 and S7 are resolved for the case round 3 raised but open in the ways listed below. Most of the 16 minor notes and the Q-notes are resolved.

**Method.**
- **Documents.** I read v5 in full (1000 lines, uncommitted) and the round-3 review (used only to check its items). From SPEC-HOLISTIC-2 v19 I read §1.10 (the memorised-material paragraph, :428), §1.15 (:496–502) and the N1L text (:106, :877, :888). I also read RESEARCH-TOP-TIERS §1.3 (:31, :85) and its §4.1 T7–T8 rows (:458–459).
- **Code.** I read the cited code at 061d9acc, which is HEAD.
- **Scripts.** I ran throw-away vitest scripts from the scratchpad, with a plain-object config pointed at the repo root. Nothing in the repo changed except this file. The scripts did three things:
  1. `suggestWorkout` for keys, guitar, bass and drums at 10, 12, 15, 20, 25, 30 and 45 minutes × reviews due 0 / 1 / 5 / 12, and for voice (singer and not) at 7–30 minutes;
  2. for every level of the 35 Comping, Solo, Time and groove families: drill count, `band`, `chart`, `drums` and `styleOfLevel`;
  3. the family set of `catalog()` + `guitarCatalog()` against the §3.1–3.4 tables.
- **Probe numbers.** I recomputed the binomial probe numbers by hand.

---

## Round 3: is each item resolved?

| Item | State in v5 |
|---|---|
| S1 band | **Partly.** These hold: `bandCapable(ex)` per exercise, the heard flag (DrillTake.tsx:850 is exactly `drums = !!(drill.drums \|\| drill.band) && (useMidi \|\| drumsOk === true)`), `click: 'drums'`, the `band-ready` state, and A.7 at every tier. The spot checks match the catalogue: bass groove levels carry the band; `k-comp-*`, `voicings-17` and every `g-rhythm` level have 0 band; on guitar Time only `g-prog-3` has the band. Open: the "≥ t" reach of the condition creates new caps (**S1**). Two facts in the band table are wrong (styled guitar comping has the band; `voicings-11` and `k-reharm-5` have no chart). The route waiver cannot be computed from `AxisRankInput` |
| S2 H block | **Resolved.** The pick pool, both rows, the `g-rhythm` tags, the exclusion list and "Comping never gated" all hold. Three minor problems remain: `rowAdmitsSpec` admits every H rung (minor 4), the tag ids (minor 5) and "reaches T4" (minor 6) |
| S3 slot | **Resolved.** My `suggestWorkout` run reproduces the §6.2 table cell for cell, on all four instruments. "7 − R days" is right: the improvisation block is missing only at 20 minutes with a review due; it runs daily at 15 and at 25–45. The voice strengthen block exists at every length, with or without a mic (5–16 minutes). One ambiguity: the T12 no-review day (minor 7) |
| S4 Ear | **Resolved.** `band` (rating.ts:233) has the thresholds in the table; the words are Path.tsx:50 / :95; the radar is capped at 0.95; the lapsed row is present; "0 this week" is gone; the §8.3 row is removed; `ear:pitch` is aliased. Two small gaps: `skillsValue` returns a normalised value, not an Elo, and the state rows overlap (minor 8) |
| S5 comping tiers | **Partly.** `voicings-17` is now tiered per option, and the 6 options are read correctly from generate.ts:6422. The rhythm-changes anchor (T6) and the tempo-free task anchor are fixed. The rootless anchor is T4 (`k-cadlib-6`, topLadder.ts:141). SM-PROF-1 and SM-PROF-2 reproduce under `deriveRank` / `rankRange` (rank.ts:265–349) with the stated focus. Open: "shell comping while soloing has no anchor" is false. The rung `k-bebop-7` (shells and a line) sits at T7 (topLadder.ts:196) (**S4**) |
| S6 Appendix A | **Resolved.** A.8 amends §1.15 correctly. The probe numbers are right (below). M5(d) keeps the point. The A.4b wording drops two clauses (minor 9). The row text still drops (minor 10) |
| S7 sticky records | **Resolved in rule; open in storage (S3).** The records, the legacy rule and the full-click bar piece are all specified. Their sync and merge are not |
| S8 referential gate | **Resolved in rule.** The anchors, `SYLLABUS_REFS` and `owner:<decisionId>` must all resolve. SM-MAP-6 can still be dodged (minor 11) |
| Minor 1–16 | Resolved, except a §8.3 leftover of note 5 (minor 1 below). Citations confirmed: keyIndex.ts:529, :604, :710, :740, :846; soloPiano.ts:497; voiceGrade.ts:542; bass.ts:308; topLadder.ts:141, :426, :144, :156, :159, :202; channelPlan.ts:284–292; ladder.ts:41, :157–158 |
| Q-notes | Resolved |

**Probe power, checked.** P(X ≥ 4 \| n = 5):
- p 0.6: 5·0.6⁴·0.4 + 0.6⁵ = 0.2592 + 0.0778 = **33.7 %**
- p 0.7: 0.3602 + 0.1681 = **52.8 %**
- p 0.85: 0.3915 + 0.4437 = **83.5 %**
- p 0.4 (false pass): **8.7 %**

All four match the spec. The probe is "entry only" in M5(a), and the radar stays provisional in M5(d). The exception is the row text (minor 10).

---

## Substantive issues

### S1. The band step's "≥ t" reach caps Comping today for Afro-Cuban / soul learners, with no band take in reach

**What the spec says.**
- §4.4 band step (spec:469): "if some available band-capable exercise sits at a tier ≥ t, rank t also needs ≥ 1 passing take with the band heard on an exercise at a tier ≥ t". A.4 (spec:879) says the same.

**What the catalogue gives** (my scan; tiers from the §4.2 / Appendix B proposals):
- Piano band-capable exercises today: `k-montuno-11` (r7), `-16` (r6), `-18` (r8), `k-souljazz-7` (r6). They are all at T6–T8.
- Guitar band-capable exercises today: `g-guajeo-9` (G5 → T4) and `g-soul-6` (G5 → T4). The §4.4 guitar row (spec:480) omits both; it says only `g-jblues` (no band) and `g-rhythm` (no chart).

**What follows.** Take a pianist with Afro-Cuban or soul as main or "also" style. Their Comping catalogue holds a band-capable exercise above every tier from T2 to T5.
- So rank T2 needs a band take on a T6+ exercise.
- That learner passes `k-montuno-1`, `-2` and `-19` (r2), plus `k-comp-1`. The status reads "T2 ready · one take with the band confirms it", but no T2–T5 exercise can carry the band.
- Entry comes from `rankHW` (`entryCeiling`, rank.ts:265). With `rankHW` empty, the H pick never reaches T6.
- So the axis sits at `band-ready` with no rank for four tiers.
- The same happens on guitar at T2–T3 for Afro-Cuban / soul focus.

This contradicts:
- SM-BAND-1 "before any band variant exists, piano Comping is never blocked" (spec:763);
- §10 "inert in 2b" (spec:800, :808);
- and it makes the `band-ready` copy a promise the app cannot keep.

**Two smaller parts.**
- **(b) The route waiver cannot be computed.**
  - "Waived for a learner whose route cannot play the band" (spec:469) depends on `settings.headphones`. That is a device setting (progress.ts:544, `DEVICE_SETTINGS`), and MIDI is per device too. Neither is in `AxisRankInput`.
  - If the waiver is read per device, a speaker device lifts `rankHW`, which then syncs to the headphone device. The band condition is then bypassed by switching devices.
- **(c) Time cells are not covered.**
  - The `band` time cell is a Time exercise that only band takes can fill. The spec does not say whether `bandCapable(cell)` holds.
  - If it holds, piano and guitar Time at T2–T3 would need the band for every learner. That contradicts the §4.4 "waived" rows.

**Fix.**
1. Bound the reach. The condition applies at t only when an available band-capable exercise sits **inside tier t's range R** (lo … top of `rankRange` under the current entry ceiling, or simply t … t + 1). The band take must come from an exercise in that window. Otherwise the condition is waived at t.
2. Compute entry from max(`rankHW`, `ready`), so a `band-ready` learner is offered the band-capable exercise.
3. Add `route: { band: boolean }` to `AxisRankInput`. A learner has a band route if any take of theirs in the last 60 days had the band or drums heard, or if this device has MIDI or headphones.
4. Decide the multi-device case: the waiver is read from synced take history, never from the device alone.
5. State `bandCapable(timeCell) = false`. The band cell is evidence, never a source.
6. Correct the §4.4 guitar row (`g-guajeo-9`, `g-soul-6` carry the band) and the piano row (`voicings-11` and `k-reharm-5` have **no** chart: 0 of 48 and 0 of 24 drills; only `k-comp-*` and `voicings-17` are P5 candidates among the core).
7. Extend SM-BAND-1: an Afro-Cuban-focus pianist with T2–T3 passes and no band take ranks T2 or T3.

### S2. Secondary channel attempts have no exercise unit, so they can add breadth on By ear and Sight-reading

**What the spec says.**
- §3.0 rule 3 (spec:216): a secondary contribution "never becomes a content exercise of the secondary axis, never adds breadth or keys there".
- The channel exercise unit is "one exercise per family per tier" (§5.3, spec:574; §4.4 Stage A pass, spec:467; SPEC-HOLISTIC-2 §1.6).
- The R-block "hear and continue" on a `k-sharm` rung is a By ear attempt "at the item's content tier" (spec:210). A chart at sight from `k-comp` is a Sight-reading attempt (spec:211).

**The gap.** The spec never says which exercise such an attempt belongs to. Read with the family unit, a `k-sharm` attempt becomes the exercise "k-sharm @ T4" on By ear, and a `k-cadlib` attempt becomes another one.
- An R-block player can reach ≥ 3 By ear "exercises" at a tier with no `k-ear` or `k-phrase` content at all. That is the breadth inflation rule 3 forbids.
- On piano Sight-reading, the spec's own pace estimate (spec:574) rests on there being one family. A chart attempt from `k-comp` would make two.
- The same gap exists for keys: channel attempts carry a `key` (§5.3 log), and the §1.7 key rule needs keys.

**Enforceability.**
- "A take counts at most once per axis" also needs one take identity across `passLog`, `takeLog` and `channelLog`. `TakeLogEntry` and the channel entry have no take id.
- SM-MULTI-2 cannot check the rule without one.

**Fix.**
1. On a channel axis, secondary attempts join the pass test of **one secondary pool per tier**: the exercise `"<axis>:secondary@t"`, counted as at most one exercise at that tier, and only when the tier also has a primary-family attempt. The alternative is to fold them into the axis's primary family at that tier (`k-ear@t` / `k-read@t`). Pick one and state it.
2. Secondary attempts are keyless for the §1.7 key rule.
3. Give every log entry a `takeId` (the take's `at` + item id) and dedupe per axis on it.
4. Add SM-MULTI-5: R-block attempts from 3 Harmony families at one tier give at most one By ear exercise; a primary Time-family take never also writes its own cell (rule 4).

### S3. The "synced" stores have no carrier and no merge rule; sticky records and high-waters can be lost across devices

**What the spec says.**
- `AxisStore` is "synced: stageAPass records, rankHW, placedTier, barHW, stageAPoint" (spec:442).
- `stageAPass` is "(synced)" (spec:426).
- `takeLog`, `channelLog` and `improvLog` live "in the synced progress blob" (spec:513, :531, :575); `channelSeedHW` sits "beside the log".

**What the code has.** There is no synced progress blob. Progress syncs in three ways:
1. **Lesson results.** They are unioned, and `Progress` is rebuilt from them (sync.ts:6, `rebuildProgress` :35). Any field not listed there is **dropped** by the rebuild; the local fields kept are an explicit list (sync.ts:42–74).
2. **Drill items.** Each item merges field by field (drillMerge.ts:70). `passLog` is unioned (:81).
3. **Settings.** Settings travel as one row (`toneturn_profiles.settings`, cloud.ts:152). `mergeCloudSettings` (progress.ts:548) takes `{ ...local, ...remote }`, so the last writer wins per key. `improvBest` lives there today (progress.ts:481).

**What follows.** Put the new stores in Settings and they become last-writer-wins:
- device B, holding an older copy, overwrites device A's new records, `rankHW` and logs;
- the H pick, `entryCeiling`, the bar's `have` and the expanded row then regress, which is exactly what S7 set out to stop.

Put them in `Progress` without a merge rule and the rebuild drops them.

**Fix.**
1. Name the carrier: either a new synced field with its own merge, or a per-course row like drill items.
2. State the merge rules:
   - `stageAPass`: union by (course, exerciseId, key), keeping the earliest `at`;
   - `axisRankHW`, `barHW`, `stageAPoint` and `channelSeedHW`: max;
   - `placedTier`: the value of the latest epoch;
   - each log: union by `takeId`, sorted, capped to the newest N.
3. List the fields in `rebuildProgress`'s keep-list, or keep them out of `Progress`.
4. Add SM-PASS-2: two devices with disjoint passes merge to the union; neither order lowers `rankHW`; a stale device's push loses nothing.
5. Put the files in phase 2b and phase 3 (storage/sync.ts, cloud.ts or drillSync.ts).

### S4. `voicings-17`'s shell options sit below an audited rung for the same task

**What the spec says.** §4.1 (spec:395) and §4.2 (spec:410) say "shell comping while soloing has no anchor". So `voicings-17` shell blues is an `owner` T5, and shell rhythm changes is T6 by its progression anchor.

**The rung.** `k-bebop-7` "Both hands: shells and a line" (generate.ts:6532) is a T7 rung (topLadder.ts:196). RESEARCH-TOP-TIERS §4.1 calls it "the precursor of comping while soloing (T8)" (:458, :471). It is LH shells under a **given** RH line. `voicings-17`'s shell options are LH shells under an **improvised** RH line, graded by rule cards ('inside', 'target-ct', 'active'; generate.ts:960–971). That is at least as hard.

**What follows.** Under the spec's own rule (tier = max of the anchors that apply), both shell options are ≥ T7. Two expectations change:
- **SM-PROF-1, jazz only:** still T8. The T8 group is grouped down with the T7 shell options instead of the T6 ones.
- **SM-PROF-1, with soul:** **T7, not T6.** The passes at ≥ T7 are the three `voicings-17` groups.

Q1's "owner" entry is then not needed for the shell options.

**Fix.**
1. Add the anchor "shell comping under a line (LH shells, RH line)" at T7, sourced to `k-bebop-7` (rung T7).
2. Tier both shell options T7. `voicings-17` then has two tier groups (T7 shells, T8 rootless and Giant Steps), so it counts as 2 exercises; update §3.6, Q5 and SM-PROF-1.
3. Alternatively, if the owner wants them at T5 / T6, state it as an owner decision against the rung, with the reason.

---

## Minor notes (fixable in the build)

1. **§8.3 leftover.** The `opens-later` row (spec:724) still reads "Starts at T6 · opens after <axis> T5"; §4.5 says T5. The §4.5 condition is also ambiguous: "lowest tier is ≥ 2 above the rank + 1" opens at Harmony T3, but the copy says "after T4". Pick one reading.
2. **Repertoire's reach contradicts A.1b.** §3.0 (spec:220) says "Repertoire and coverage families feed Time (timing only) and nothing else". A.1b sends "an unseen head at sight" to Sight-reading and learn-a-tune chord steps to **Comping**. Two changes:
   - list the transfer-form families (learn-a-tune chord steps, accompanying a singer, improvisation-block unseen takes, unseen generated licks, chart / head at sight) with their **primary** axis in §3.1–3.5 and in SM-MAP-1;
   - reword §3.0, so the chord steps are not read as the secondary Comping the owner dropped.
3. **`voicings-14` "Comping rhythms on standards"** (generate.ts:6419: rootless and shells in Charleston, reverse, Garland and anticipations on five standards, charted) stays in Harmony. §3.6 moves `voicings-11` and `-17` for exactly this content. Two changes:
   - move it to `k-comp` (rootless T4 + rhythm set T3 + standards → T4, by the anchors);
   - count it in Q12's density; it is also a charted P5 candidate.
4. **The minor-row H filter is a no-op as cited.** `rowAdmitsSpec` returns `true` for every `block === 'H'` rung (keyIndex.ts:530). Use `rowAdmits(classifyOption(...))` for H picks. Also say what H2 does when H1 takes its rota item.
5. **`g-rhythm` tag ids.** `reggae` and `metal` are style ids (styles.ts:36; `b-styles-6` is already `reggae`). Tag `g-rhythm-4` → `reggae` and `-7` → `metal`, not `pop` / `prog`. `-3`'s country boom-chick half is the `country` add-on; accept it as core or tag it. Update SM-H-1.
6. **Guitar core comping reaches T3, not T4** (spec:601). `g-rhythm-5` G4 → T3, `-8` G3 → T2, and `g-jblues` R2. Q12 says the same.
7. **The slot's "keys minutes".** At T12 with no review the keys block is 6 + 6, so the source is 6. If "keys minutes − slot ≥ 6" means the source block, the slot yields on those days, against "runs every day from 12" (spec:630). Say "total keys minutes". The voice strengthen block is 5–16 minutes (5 at T7 with a review), not 7–16.
8. **Ear details.**
   - `skillsValue` (rating.ts:272) returns the confidence-weighted **normalised** v, not an Elo. State r = 600 + 1000·v for the band word.
   - The "< 8 answers ever" row overlaps "answers in the last 30 days". Give a precedence (fewer than 8 → "Started").
   - Name the source of "hardest: <topic>".
9. **A.4b drops clauses.** As quoted, the paragraph replaces v19 :428 whole. It loses:
   - "the non-transfer learn-a-tune steps … k-pop and k-accomp-voice go to coverage" on a played head;
   - the licks clause;
   - the **guard tests** sentence.

   It also lists "accompanying a singer" unconditionally. Amend only the "Only transfer forms" sentence, and keep the rest.
10. **The epoch row still drops.** M5(d) keeps the hollow point, but the row reads "placed: T3" where it read "T4". After the reset, the solid polygon also loses every axis (rank = null). Two changes:
    - while provisional, the row shows the Stage A tier with "provisional", and the entry tier stays internal (the probe is "entry only");
    - the solid polygon draws the Stage A point dashed.
11. **SM-MAP-6 can be dodged.**
    - `proposal` is optional (spec:360), so an entry without it escapes the check.
    - A uniform ±1 shift from the rating also escapes "equal".
    - "Consecutive" has no order.

    Fix: the test derives each level's proposal itself (path rating / guitar grade from the catalogue) and orders by level number within the family. Also flag runs of ≥ 4 at a constant offset from their proposals.

    The `owner:` decisions and the anchor table are builder-editable files. That is acceptable for a single-owner project if the audit doc's owner list changes only in a commit the owner signs off (state it).
12. **The `contentTierOf` key for `voicings-17`.** Its options differ by `kind`, not `option` (`cv`, generate.ts:5726). Key `TIER_OVERRIDE` by spec index or kind for such levels.
13. **Jazz-tagged = core contradicts a code comment.** styles.ts:84–87 says jazz-tagged comping is style content that feeds H "like any style". Update the comment in phase 1. Appendix B still marks `k-odd` (jazz-tagged) "(s)".
14. **Line-jazz and walking switch rules.** The v19 harness scored them as tempo areas (SPEC-HOLISTIC-2 :825). Under D1 they get N1L. List both explicitly in A.7.
15. **Voice with no mic.** Every voice axis is sung, not only Sight-reading. Show `not-measured` on all of them, or state that the voice course needs a mic.
16. **Channel pace.** The pass test (P(p ≥ 0.6) ≥ 0.95 at ≥ 8 attempts) fails at 7 of 8 clean (Beta(8, 2): 0.93). "≈ 1.5–2 weeks a tier" assumes near-perfect attempts; say so.
17. **Seed collisions.** A slot item and an R-block item of the same family and level on the same day can collide on `day × 10 + position`. Give each source its own position range.

---

## Q1–Q13

| # | View |
|---|---|
| Q1 | **Accept** for the block tiers (14 merged into 13) and free comping T5 as `owner:` entries. The shell options of `voicings-17` have an anchor (S4) and need no owner entry |
| Q2 | **Accept.** Add `bandCapable(cell) = false` (S1c) |
| Q3 | **Accept** (C7) |
| Q4 | Decided |
| Q5 | **Accept** the overlaps. `voicings-17` is 2 tier groups once S4 is applied (3 if the owner keeps T5 / T6). Add `voicings-14` to the moves (minor 3) |
| Q6 | **Accept** with the referential gate, plus the SM-MAP-6 hardening (minor 11) |
| Q7 | **Yes** |
| Q8 | **Accept.** Comping is fed for every style (verified: `k-comp` and the moved levels for piano; `g-jblues` and core `g-rhythm` for guitar) |
| Q9 | **Yes** |
| Q10 | **Accept**, with the row and polygon display fix (minor 10). The power figures are correct |
| Q11 | **Accept.** Name the v → r conversion (minor 8) |
| Q12 | **Accept** the order C3 → P5 → C1, with two changes: P5 can cover only `k-comp-*` and `voicings-17` (and `voicings-14` once moved) among the piano core, since the others have no chart; and guitar core comping reaches T3 (minor 6). S1's bounded reach is needed whatever the build order |
| Q13 | **Accept.** Verified: the block is missing only at 20 minutes with a review due |
