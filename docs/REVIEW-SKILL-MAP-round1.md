# Review: SPEC-SKILL-MAP v1, round 1 (independent, 2026-11-29)

**Verdict: NOT CLEAN.** There are 10 substantive issues. The family-to-axis tables are complete and correct, and they implement D1–D12 as written. The rank layer is a different matter. `contentTierOf`, Stage A for Technique on bass and drums, Voice and Ear, the Time measure, the daily slot and the migration are not yet well defined, or they contradict the code they build on. Several expected profile results do not follow from the spec's own rules.

**Method.** I read the spec, the audit, both research docs, SPEC-HOLISTIC-2 §1, RESEARCH-TOP-TIERS §1–§6, and the cited code on `redesign-v2` (HEAD 295b787c, which includes the keySessionThin merge). I ran throw-away vitest scripts from the scratchpad over the real catalogue. Nothing in the repo was changed. The scripts did four things:
- enumerated families;
- checked whether item ids are shared across levels;
- worked out each level's `contentTierOf` candidate under the spec's order (rung → style → grade → rating), and under rating-first;
- built tier histograms per new axis.

## What checks out

- **Catalogue coverage.** `catalog()` holds 54 families and `guitarCatalog()` holds 123, which makes 177. All 177 are in `COURSE_SECTIONS`, with no orphans in either direction. The voice programmes hold 28 families (17 in voiceFamilies.ts, 8 in voiceTop.ts, 3 in voiceAudit7.ts). The spec's per-axis counts add up for every course: piano 54, guitar 44, bass 50, drums 29, voice 28. Each family has one axis.
- **Level re-homes.** The 11 moved levels exist, and their titles match (generate.ts:6416–6438). None of their item ids is shared with any other level: catalogue-wide only 132 item ids are shared across levels, and all of them are inside `advanced` and `accomp`. Item ids, path step refs and level-test rung refs (for example `voicings-11` in COMP_JAZZ) are unaffected.
- **Level-test strands.** All 27 `STRAND_TITLE` strands have a mapping.
- **Owner decisions.** D2, D3, D5, D8, D9, D11 and D12 are carried into the tables as decided.
- **Line rungs.** The block F rungs come from existing catalogue families. `k-impro` takes are rule-checked: their improv card is `'inside'`, plus phrase organisation (soloPianoDrills.ts:922–990). So they qualify under D6.

## Substantive issues

### S1. `contentTierOf` is not well defined, and on the real catalogue it gives inverted tiers
- **The order is wrong.** §4.1 puts the RESEARCH-TOP-TIERS §1.2 overrides (Harris order, catalogue floor, never-ladder list, voice cap) as step 5 of a "first match wins" list. Every level already matches steps 1–4: my script found 415 by rung, 250 by style, 209 by grade, 935 by rating, and 0 with no match. So the overrides never apply.
- **Step 2 (`styleRungTier`, keyIndex.ts:326) crushes the styled families.** It is ⌊(level − 1) / 3⌋ capped at T5, a block-H scheduling helper, and RESEARCH-TOP-TIERS §1.3 says style rungs are never counted toward a tier.
  - `k-comp` levels 1, 2, 6 and 7 seed **T0, T0, T1, T2**, while their ratings give T5, T5, T7, T8.
  - `k-odd` (odd meters) seeds T0–T2 against ratings of T4–T8, so §5.1's claim that "T4+ comes only from the time families (odd meters …)" does not hold.
  - `accomp-5` and `accomp-6` drop to T1.
- **The rating fallback (step 4) is not audited for the non-ladder families.** RESEARCH-TOP-TIERS §1.2 requires a flow audit to confirm each placement, and §1.2(5) warns that ratings "are not a calibrated tier scale". `voicings-11` ("Comping rhythms: Charleston …"), `-15` and `-17` all rate **T8**, as do most of `k-sixdim` (T6–T8) and `k-cadlib`. So the same Charleston content is Diploma when it comes from `voicings-11` and T0 when it comes from `k-comp-1`.
- **Drums.** "By rudiment family" has no table in code. RESEARCH-TOP-TIERS §6.3 leaves the T3–T6 rudiment placement to an audit that has not been done.
- **Voice.** `techDifficulty` (ladderFacts.ts:22) indexes only `kind === 'tech'` steps, so voice levels get no step-4 tier.
- **Effect on the profiles.** SM-PROF-2's reasons ("k-comp-2 seeds T5, k-comp-6/-7 T7–T8") contradict §4.1, which gives T0 and T1–T2. Comping reaches T5 only by coincidence, through `k-montuno-16…20`. SM-PROF-1's "Comping gains voicings-11/15/17" in fact makes **Comping T8** from voicing drills alone.
- **Fix.**
  1. Put the overrides first.
  2. Drop step 2 for rank, and keep `styleRungTier` for block H only.
  3. Store `contentTier` on the spec / option as SPEC-HOLISTIC-2 §1.2 asks, and hand-set it for Comping, Solo piano, Touch, Time, By ear, Sight-reading, drums and voice, with the flow audit before Stage A.
  4. Restate SM-PROF-1 and SM-PROF-2 from the resulting tiers.

### S2. Stage A Technique on bass and drums keeps the Diploma inflation, and D5 makes it worse
- §4.2 keeps `playerTier` (tiers.ts:79). That function uses `itemTier` (tiers.ts:63) on `BASS_BANDS`, which the code itself says are "used only for tolerance" (tierBounds.ts:15–19).
- **Measured.** Of 1,961 bass Technique drills, 573 are T8, and only T0, T2, T3, T5 and T8 occur.
  - `b-pluck-2` (the second plucking level) is T8.
  - `b-scale-1`, which D5 moves into Technique, is T8.
  - A beginner who passes it in 2 keys therefore shows "Diploma". That is the audit's F2, still unfixed.
- **Drums.** `drillInst` has no drums case, so Stage A Rudiments use the piano table. That contradicts §2.4 ("rudiment-family content tier … replaces the piano table").
- **Fix.** This stays within D1, because SPEC-HOLISTIC-2 §1.2 says a scale's content is its nps tier on the instrument's own rungs.
  - In Stage A, bass Technique should use the key-ladder rung tiers: `topRungs('bass')` and `rungTiers`, with `steps` (topLadder.ts:427, :447).
  - Drums Rudiments should use rudiment family first, then nps.
  - Add an SM test: no bass or drums level below its rung tier ranks above it.

### S3. Voice and Ear are outside the API, and the Voice mapping departs from the research without saying so
- **Missing inputs.**
  - `AxisRankInput` has neither `progress.vocal` (`VocalProgress`: `passed`, `takes`; progress.ts:167–182) nor the Ear ratings.
  - Nothing defines a Stage A voice pass. The cents band per tier would need per-take cents, and voice items have no `passedAtTarget`.
  - Nothing defines a content tier for voice levels (see S1).
- **The Ear axis can move backward.** It is `tierOfRating` of an Elo value, which falls, and it has no rankHW. That contradicts "never moving backward".
- **The Voice mapping departs from RESEARCH-TOP-TIERS §6.2.**
  - **`v-top` is put in Range & agility.** voiceTop.ts:13 describes it as "the edge above the top note". The research makes it coverage only for vocal health. The spec's own definition ("never extremes") and SPEC-HOLISTIC-2 §1.10 rule it out.
  - **`v-part`, `v-scat` and `v-scat2` leave Harmony.** The research puts all three in harmony, and said harmony T7 holds ≥ 9 items only with the scat landing levels. Voice Harmony is now `v-harmony` alone, 8 levels across T0–T7, which breaks the catalogue rule.
  - **`v-breath` and `v-vib` move from range/agility to coverage.** That shrinks Range & agility.
- **Fix.**
  - Extend `AxisRankInput` with `vocal` and `ratings`.
  - Define the voice Stage A pass: the level is passed at the band its tier requires, from `VocalTake.m` cents.
  - Give Ear axes a high-water, or label them "current level", not rank.
  - Move `v-top` to coverage.
  - Recount the voice tiers per axis against the catalogue rule, or state the departures as owner-visible.

### S4. The Time measure is under-specified, and it is biased toward slow takes
1. **Time cells and lens cells have no data model.** The spec adds `improvLog` and `channelLog`, but no persisted per-take record carrying the click condition, subdivision, `timingSD`, CV, band and tolerance tier. Without that record, neither the time cells nor the every-take form can be computed. Nor is there any Stage A pass rule for a cell (`passedAtTarget` is per item). The lens takes in the coach keep the item's id (`withLens(…, keepId)`, keyIndex.ts:245–270), so they are invisible as Touch cells unless they are logged.
2. **The every-take form reads `tierTiming(t)` as an ability scale.** It is not one. It has only 4 distinct bands, at T0–1, T2–3, T4–5 and T6–8 (tierBounds.ts:43–48), so the form can only read T1, T3, T5 or T8. And its SD and CV are shares of the gap between notes, so slow takes meet the strict band more easily. An even, slow beginner would read "Steady time in every take: T8 band".
   - **Fix:** a take counts toward band t only when its own tolerance tier (`itemToleranceTier`) is ≥ t, and the form reads only those bands.
3. **The sparse-click drift metrics are bass and guitar only.** `ioiDrift` and `barDrift` are computed only in bass and guitar analysis (guitarAnalyze.ts:1140). Piano takes have `TouchReport.drift {from, to}` (types.ts:887).
4. **Click thinning, now on HEAD (keyCoach.ts `thinTake`).** Every speed item at its target climbs all → 1&3 → 2&4 → 1 → gap, one clean take per step. For jazz the order is all → **2&4 → 1&3** → 1 → gap (coach.ts:117–118). So Q2's rationale ("follows the coach's thinning ladder") is false for jazz-focus learners. The thinned takes are logged on the item, so they also count toward Technique's `passLog` and `cleanBpm`. SPEC-HOLISTIC-2 §1.4 qualifies technique takes only at **full click**.
   - **Fix:** say that thinned, no-click and band takes are Time evidence only. In Stage B they are excluded from Technique passes and checks. Decide whether they count in Stage A.
5. **No double counting with Comping, but one wrong claim.** Spec §6.1 says the improvisation block "feeds band takes" for Comping. It produces improvisation takes, not comping takes, so Comping's T2+ band condition has no daily feeder unless the H style rungs run with `drill.band`.

### S5. The new Sight-reading / By ear slot does not fit the workout, and the coverage claims fail
- **There is no room for the slot in the path share.**
  - At 20 minutes the path share is 0.2 × 20 = 4 minutes, so a 3-minute slot leaves 1 minute. That is below `SHAPE.minInstrument` = 4 (workout2.ts:284), so the path block, and with it new material, disappears.
  - At 10–19 minutes, `blockRange` allows only 2–3 blocks.
  - With `pathMode: 'choose'` the path share is 0, and a new player with nothing opened has no path share either (workout2.ts:438–447).
- **Hands-free rule.** It says every reading exercise can be heard, and that the coach plays a new exercise once first. A preview turns the take into page-known or ear, so it is not page-sight (channel.ts:21–29). The slot must hold back Listen until after the cold sight take, and it needs a brief because the task kind changes (brief-before-task).
- **The time-first practice session** (SPEC-PRACTICE-SESSION) gets no slot. A learner who practises only there has no Sight-reading feeder.
- **Classical focus.** `improvMode` turns the improvisation block into `'repertoire'` (workout2.ts:425). For classical-focus pianists, Improvisation has no daily feeder, so "other focuses swap style content only" (§6.1) is false.
- **Chord-melody.** Its lowest content tier is T6: `g-cmel` is grade 6+, giving the histogram [0,0,0,0,0,0,2,2,14]. So "H on the other days, `g-cmel` / `g-solojazz`" serves hopeless items to most guitarists, against SPEC-HOLISTIC-2 §1.7a (an area that starts ≥ 2 tiers above the working edge opens only through placement).
- **The H-slot arithmetic.** Comping and Solo piano alternate, and a time rung takes the slot on 2 days a week. That cannot give both Comping and Solo piano ≥ 3 days a week.
- **SM-FLOW-1** leaves out drums and voice, whose own stated feeders are 2× a week.
- **Fix.**
  1. Take the slot from the technique share, or merge it into the warm-up or review.
  2. Allow 1–2 sight or ear items per slot (`sightForToday` gives one a day, so the ≥ 8 attempts on ≥ 3 days pass test needs ≥ 16 days per tier).
  3. Add the slot to the practice session.
  4. Gate Improvisation for the classical focus as Q3 does for Ear and Voice.
  5. Gate Chord-melody by the §1.7a gap.
  6. Restate the H schedule.

### S6. The channel rule cannot classify part of the Sight-reading and By ear content
`defaultChannel` (channel.ts:12–29) does not recognise:
- `control-11` and `control-12`, which `LEVEL_HOME` moves to Sight-reading. Their family is `control`, so they always count as page-known.
- `d-ear`, which is not in `EAR_FAMILIES`.
- `d-notation`, which is not in `READ_FAMILIES`.
- the voice sight families, which use a separate pipeline.

Those exercises can never pass a Sight-reading or By ear tier, and drums By ear can never rank.

**Fix:** extend the channel sets, resolving the moved levels through `LEVEL_HOME`. Add the voice channel to `channelLog`. Add an SM test that every exercise on a channel axis produces fresh-channel takes.

One note for the audit's F7: `channelCounts` and `channelProfile` already take `families` (channel.ts:46, :61), and sectionRank.ts:89 passes them. That part of F7 is already fixed.

### S7. The migration has several no-discouraging-zeros traps
- **The M2 placed seed reads one exercise.** It is "the highest contentTier among its passed cells (one exercise is enough)". With the S1 tiers, one `voicings-11` pass gives "placed: T8" on Comping. The cap applies only when the old tier is ≥ 0, so new or unstarted axes are uncapped. And "the old section" has no defined meaning for Solo piano, Chord-melody or Touch.
  - **Fix:** seed from Stage A's rank-shaped rule with grouping and ≥ 2 exercises, capped at the old section only where one exists. Never seed from a single exercise.
- **M4 reads logs that start empty.** `improvLog`, `channelLog` and the time and lens cells start empty at migration, so "any channel attempt / any block take" is false. For a practised learner:
  - Improvisation (block-only player) stays "Not started" until the next block take.
  - Time (no time family played) shows "Not started" where the old map showed "Measured in every take".
  - **Fix:** M4 and the started status must also read the legacy evidence: `settings.improvBest`, `ItemState.channels` and any timed take (`ewma`, `history`).
- **Repertoire can read 0.** N = learned + kept, and "learned = the cold memory step passed". `k-tune`, `k-gig`, `k-pop` and `k-classic` drill items have no memory step, so a learner with many tunes sees "Repertoire: 0 pieces".
  - **Fix:** define learned for drill-family tunes (for example, level closed), and show "N learning" while learned = 0.
- **The tests contradict the migration rules.** SM-RANK-3 says "Stage A → Stage B keeps rank". M5 and Q10 instead move Stage A's rank to `placedTier` at the SPEC-HOLISTIC-2 fresh-start epoch, which resets rank (SPEC-HOLISTIC-2 §1.15). Pick one.

### S8. The level-test strand → axis headers do not match the strands' content, and per-axis placement is undefined
- **Mixed strands.**
  - `comp`: COMP_JAZZ is `accomp-1`, `voicings-6`, `k-lh-8`, `k-organ-1`, `voicings-11`, `accomp-3`, `k-tex-6`, `k-pop-3`, `voicings-14`. That is mostly Solo piano and Harmony, with one Repertoire level. COMP_CLASSICAL includes `control-7` (Touch) and `k-pop` too.
  - `rhythm` (guitar) holds `g-meter` and `g-riff`, which are Time.
  - `jazz` (G_JAZZ) spans Comping, Harmony and Improvisation (`g-bebop-7`).
  - `fills-bass` includes `b-pick` (Technique) and `b-prog` (Time).
- **A missing axis.** Bass `chords` is mapped to "Harmony & voicings", which bass does not have. It belongs in Lines & harmony.
- **Placement.** SPEC-HOLISTIC-2 says the level test sets `placedTier` per area, but the spec never says how strand results become `placedTier` per axis.
- **Fix:** place per rung family via the axis map, header strands by their dominant axis or by strand name, and add a guard test.

### S9. Behaviour is undefined when an axis's material stops below the course top
Several axes run out of content below T8:

| Axis | Top tier with content |
|---|---|
| Piano Touch | T6 |
| Piano Time | T6 (time cells stop at T3) |
| Guitar Time | T5 |
| Guitar Comping | T5 |
| Guitar Sight-reading | T6 |
| Drums By ear | T5 |
| Voice axes | below T7 by catalogue |

At such a top, `next` is null, `barMayBeFull` is false (it holds only at the course top) and the bar is capped at 0.95. The row has no defined text, the radar shows a bar that can never fill, and "Next to work on" can select an axis the learner has finished.

**Fix:** add a state such as "top of the current material", with no bar, never counted as unfinished, and add SM-BAR-2.

### S10. The axes fork from the SPEC-HOLISTIC-2 areas, and the Stage B claims rest on a harness that was never run on them
- **Two sets of areas.** SPEC-HOLISTIC-2 §1.10 defines rankHW, placedTier, the guard record, the posterior windows and the guard test "every family resolves to an existing area" per **area**. Piano's areas are scales, arpeggios, independence, harmony/voicing, line-jazz, reading and rhythm/time. This spec ranks per **axis**, and the two sets differ: Comping, Solo piano, Touch, By ear, Chord-melody and Time cells have no SPEC-HOLISTIC-2 area. `ladderAreas.areaOf` stays the second taxonomy (audit F3).
- **The harness numbers belong to the areas.** The §9.1 honesty and stall figures (W1 guard, N1, catalogue rule) were measured on the SPEC-HOLISTIC-2 areas. The new axes have thin or odd catalogues (piano Sight-reading [1,2,3,2,1,1,2,1,4], piano Touch [1,1,5,4,3,2,1,0,0], Comping T6 = 1 and T7 = 0), so "the API does not change" in Stage B is not enough.
- **Fix:** amend SPEC-HOLISTIC-2 §1.10 and §1.16 (governance) to the axes, or map axes onto areas. Run the harness on the axis catalogues before Stage B.

## Minor notes (fixable in the build)

**Citations**
1. Spec §4.2 gives wrong line numbers for rank.ts. The real lines are `deriveRank` :325, `entryCeiling` :265, `RANK_FIX` :376, `RANK_GUARDED` :165 and `updateRankHW` :385. Only `RANK_GUARDED` matches the cited :165, and the spec assigns that line to `RANK_FIX`.
2. channel.ts:42 and :56 are doc comments; the functions are at :46 and :61.
3. `readingPassed` lives in `measure/sim/readingPass.ts`.
4. "guitar.ts:74" means `src/engine/drills/guitar.ts:74` (the `grade` field).
5. The improvisation share is 0.8 × 0.3 = 24 % of the session, not 30 %.

**Tables and mapping**

6. Spec §6.3 tiers differ from the computed seeds. `k-impro-1` is T0. `b-impro-3` is T3, not T1–T2. `b-impro-5` is T4, not T3. `b-impro-6` is T5, not T4.
7. `voicings-15`'s code title has no "in comp rhythms", and its first spec is drop 2 on Autumn Leaves with no comp rhythm. It is a borderline Harmony level.
8. `areaOf(st)` gets only `family` and `itemId`. `LEVEL_HOME` needs an itemId → level index; an index of the 11 moved levels' item ids is cheap and collision-free, as verified.
9. History semantics of `AXIS_ALIAS`:
   - `keys:comping` snapshots before the change include Solo piano and the tunes.
   - Spec §3.7 does not list `b-tune → Repertoire`.
10. Drums Repertoire has no family source.
11. `b-harrisline` stays in Improvisation (SM-PROF-3 depends on it), while RESEARCH-TOP-TIERS Q6 puts Harris scale language in bass scales. Confirm this choice with the owner.
12. The Ear skill `timbre` (topicsSound.ts) maps to no axis. Add an SM test that every Ear skill maps to an axis or is excluded on purpose.

**Labels and UI**

13. A ja, ko or zh list with some `localName` values missing mixes scripts, against D10's "each list stays in one script". Ship a locale's local labels all or none.
14. The he definitions contain Latin terms (voicings, drop 2, stride). Isolate them with `<bdi>` too.
15. AreaProgress's "short definition" must be the same `def` (D12).
16. Give a layout rule for the radar labels at 320 px with 9 English names.

**Rank, bar and stores**

17. `improvLog` details:
    - `onImprov` (App.tsx:4952) passes no key.
    - The block's key is the key of the week, so it yields about 1 fresh take per level per week.
    - Takes outside a level (scale rotation, licks) need a rule.
    - "clean = `improv.pass`" is ambiguous, because `TakeMetrics.improv` is a per-card array. State: all cards pass, or score ≥ 0.6, as the rating event already uses.
18. Stage A Technique (one clean take at ≥ 97 %) is laxer than the other axes (`passedAtTarget`, 3 takes on 2 days). `passedAtTarget` reads `st.targetBpm`, not the catalogue target.
19. The bar's R must follow §1.7 grouping. When availability changes, the "have / need" text can disagree with a held `barHW`.
20. The Phase 1 file list omits these consumers of `COURSE_SECTIONS` and the sections:
    - App.tsx:1, :4321, :4351 (instrument-course check, `courseFamilies`);
    - tests keyLicks, latinStyles, soulNolaStyles, topTiers, skillMapCourseScope, channelAxes, progressChartsAudit.

## Q1–Q10

| # | View |
|---|---|
| Q1 | **Accept**, with three conditions. Line up the block tiers with the line-rung seeds: block ii–V–I is T3, while `jazz-1` guide tones ii–V–I is T2. Define what happens to takes without a level. Note that with the key of the week, the block's fresh supply is slow. |
| Q2 | **Accept the tiers, fix the rationale.** The jazz ladder runs 2&4 before 1&3. Score each cell at the take's own tolerance tier (S4.2). Keep the T3 cap. |
| Q3 | **Accept.** |
| Q4 | **Accept, conditionally.** Only after S1 and S2 are fixed, because Stage A's rankHW is permanent until the epoch, and inflated content tiers would set it in stone. Keep `basis: 'warm'` visible. |
| Q5 | **Accept.** |
| Q6 | **Yes.** |
| Q7 | **Yes,** but the lens takes keep the item's id in the coach, so they need their own log (S4.1). |
| Q8 | **Accept.** |
| Q9 | **Agree.** |
| Q10 | **Not as stated.** A warm, unguarded Stage A rank carried as `placedTier` sets entry to rank + 1. The N1 correction then drops only one tier per ≥ 12 cold attempts on ≥ 4 offered days, so an over-placed learner could get weeks of hopeless items, against the §1.7a appropriateness targets. Carry `min(Stage A rank, rank − 1)` or the old section tier, or run the level test or a short cold placement probe per axis at the epoch. |
