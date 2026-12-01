# Review: SPEC-DAILY-ALLOCATION v1, round 1 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v1 (uncommitted, 641 lines), on `redesign-v2` at 061d9acc. Read-only.

**Method.**
- I read the spec against SPEC-SKILL-MAP v6 (§2, §3.0, §4.3, §4.8, §5, §6), AUDIT-FRESH-ITEMS, SPEC-SCALE-SWITCHING §6.1, SPEC-PRACTICE-SESSION and SPEC-HOLISTIC-2 v19 (§1.7 step 6, §1.7a, §5).
- I opened every file:line in §1, §7 and §9.6.
- I wrote a scratch vitest on top of the real `suggestWorkout` / `shapeCore`. It produces the real block tables (6 courses × 8 lengths × reviews 0 / 3). It also implements §3.2–§3.5 as written: floors, overhead, `paceMinutes`, base and edge shares, and the §3.5 rotation priority. On that model it runs the §4.1 presets, the §6 coverage table and a 30-day coverage run (reviews on 4 of 7 days, with and without a persistently lagging axis, with and without the novel-supply gate). The synthetic θ learner of §11 was not built; the coverage claims do not depend on it.
- Script: `scratchpad/da/tests/da.test.ts`, run with `npx vitest run --dir <scratchpad>/da`.
- Web: the four flagged sources, plus Wiseheart 2017.

## Verdict: **NOT CLEAN**

- The arithmetic of the idealised model mostly checks out. All six preset minutes reproduce, and most §6 cells do too.
- The model does not yet sit on the real blocks:
  - the path block, and the Ear / Voice review and path shares, are left out (S1, S2);
  - the worked days contradict §7's hosting rules (S3).
- Several promises fail under the spec's own test matrix:
  - 10 min × 7 days with a lagging edge axis or reviews (S4);
  - review days at the preset lengths (S5).
- Three dependencies are missing from phase 0: the lens take, the F line rungs below T5, and an ear dose at the working tier (S6, S9).
- Combos on Technique cannot feed Technique rank (S7).
- The coverage row's merge loses data across devices (S10).
- Block K and the H2 rota conflict with the segment rules (S8, S11).
- The interplay with the H10 guard / skip-share rules is undefined (S12).

---

## Re-run numbers (scratch harness)

### Real blocks (no review; tier 2; `opened` 5; guide mode)

| T | keys / guitar / bass / drums | voice (mic) | ear |
|---|---|---|---|
| 10 | keys 10 | strengthen 10 | strengthen 10 |
| 15 | keys 11 · improv 4 | **review 5** · path 3 · strengthen 7 | **review 5** · path 3 · strengthen 7 |
| 20 | rubato 2 · keys 13 · improv 5 | vocal 2 · path 6 · strengthen 12 | **review 6** · path 4 · strengthen 10 |
| 25 | rubato 3 · **path 5** · keys 12 · improv 5 | vocal 3 · **review 7** · path 5 · strengthen 10 | **review 7** · path 6 · strengthen 12 |
| 30 | rubato 3 · path 5 · keys 15 · improv 7 | vocal 3 · path 8 · strengthen 16 · game 3 | review 8 · path 6 · strengthen 13 · game 3 |

- With 3 reviews due, the instrument block at 20 min becomes "rubato 2 · review 2 · keys 16": no improv block and no path block (this matches SPEC-SKILL-MAP §6.2).
- "Review" here is the `warmup` block. In Ear and Voice it is a 30 % share **even with 0 reviews due**: `suggestEar` pushes `review` as a candidate when `!due` (workout2.ts:412).

### Presets (§4.1)

Every "daily from" value reproduces: piano 25, guitar 20 (25 with Chord-melody), bass 20, drums 20, voice 20 (15 without Improvisation), ear 15. This holds whether the warm-up is added to the floors or folded into Technique's floor.

With the 2-minute review allowance that §4.1's own formula adds on review days, the values rise: piano **30**, guitar / bass / drums **25**, voice 20, ear **20** (S5).

### Coverage (§6): minimum weekly count of any axis

The model's priority rotation, with first-fit selection.

| Course | 10 min, 7 d: no lag / one lagging axis / lag + reviews 4/7 | 10 min, 5 d | 15 min, 7 d / 5 d | 20 min, 7 d / 5 d |
|---|---|---|---|---|
| Piano jazz | **3 / 2 / 1** (30-day run: **0**) | 2 / 1 / 1 | 4 / 3 (spec: "5 a day → 5×, 3.6×"; the real plan is 4 a day) | 6 / 4 ✓ |
| Guitar pop | 3 / 2 / 2 | 2 / 2 / 1 | 5 / 3–4 | 7 / 5 ✓ |
| Bass, drums | 3 / 2 / 2 | 2 / 2 / 1 | 5 / 3–4 | 7 / 5 ✓ |
| Voice jazz | 4 / 3 / 2 | 3 / 2 / 1 | 5 / 3–4 | 7 / 5 ✓ |
| Ear | 4 / 4 / 3 | 3 / 3 / 2 | 7 / 5 (model only; real blocks: S2) | 7 / 5 |

**Presets at 3×:**
- 15 × 5 holds (min 3) without reviews. Piano with lag + reviews drops to 2.
- 10 × 7 holds only with no lag and no reviews. It gives 2 with a lagging axis and 1–2 with reviews.

**1× preset:** 10 × 3 = 9 doses for 7 axes, min 1 ✓.

**30-day run at the "daily from" length:**
- With reviews on 4 of 7 days and the review allowance, full-coverage days were 13 of 30 on piano and ear.
- On guitar / bass / drums the result is 13 of 30 without the supply gate. With the gate it is 30 of 30, because the channel axes drop out.
- Voice: 30 of 30.

---

## Substantive issues

### S1. The path block is outside the model, and the worked days drop it

- **Where:**
  - §7 "Path" row (line 367): the path block hosts the current step's axis.
  - §4.1 formula (line 232): no path term.
  - §6.1 worked days (lines 337–340): "rubato 3 · keys 22" at 25 min.
- **Problem:** In guide mode, real `suggestInstrument` gives `path 5` at 25 and 30 min, and 8–12 min from 45 (workout2.ts:438, table above). The spec defines no mapping from a path step (a `DomainId`, a topic or a family) to an axis.
  - If the step's axis is a dose axis, the path block over-feeds it: 5 min against a 3-min floor.
  - If it is Time, Touch, Repertoire or an ear topic, those 5 min are outside every floor, and piano needs 29–30 min for "every skill daily".
  - The worked day silently removes the path block, which would change existing behaviour that §7 says it keeps.
- **Fix:**
  - Define `axisOfStep(step)`.
  - Choose one of two options:
    - (a) The path block's minutes = that axis's segment (floor + its share of F). The path weight (0.2) then becomes the segment's minutes, like the improv block. When the step maps to no dose axis, the block is capped at 4 minutes and counted in the formula.
    - (b) The path block is a non-axis line taken from F, like Repertoire.
  - Add the path term to `paceMinutes`, redo §6.1 with the path block, and add a DA-SHAPE case for guide versus choose mode.

### S2. Ear and Voice presets ignore the existing new / strengthen / review split

- **Where:** §7 "Voice" and "Ear" rows (lines 371–372): segments live "inside strengthen". §4.1 and §6 ear / voice rows.
- **Problem:** `suggestEar` keeps `SHARES` at 0.22 / 0.48 / 0.30 (workout2.ts:163, :392). Its review block is chosen even with 0 reviews due (:412).
  - Ear at 15: strengthen 7 + path 3 = 10 min for 12 floor minutes + 2 overhead.
  - Voice at 15 (no Improvisation): strengthen 7 + path 3 for 11 + 1.
  - Voice at 25: review 7 · path 5 · strengthen 10.
- **Effect:** "Ear daily from 15" and "Voice 15 without Improvisation" are false on the real shaper. Ear needs about 25 min unless the shares change.
- **Fix:**
  - Say explicitly that, for generated Ear / Voice plans, the allocation replaces `SHARES`: segments occupy strengthen + path. The review block appears only when `reviewsDue > 0` (the instrument rule, workout2.ts:454). It is sized by `reviewMinutes`, and axis reviews play inside the doses.
  - Or keep `SHARES` and recompute the presets: ear ≈ 25, voice ≈ 25.
  - Either way, update §4.1, §6, Q1 and DA-COV-1 for Ear and Voice.

### S3. §6.1's worked days contradict §7's hosting rules

- **Where:** line 337 vs line 364.
- **Problem:**
  - At 25 min, Improvisation has 5 min. §7 says an improv block is used when the segment is ≥ 4, yet the worked day hosts it as "F line rung + 2 edge" inside keys.
  - SPEC-SKILL-MAP §6.4 says rank comes from F rungs and *form* from the improv block. The spec should say which one the Improvisation dose is, and when.
  - The 25-min day also shows Technique 3 + Technique closing 2. Technique gets 5, but the §3.3 shares do not produce that: my model gives Technique 4, Harmony 4, Comping 4, Improvisation 4 at 25.
  - §6 counts the warm-up as Technique's floor ("+9 edge min" at 30 = 30 − 19 − 2). §4.1 adds `warm-up(T)` on top (line 232).
- **Fix:**
  - Pick one rule for the warm-up. I recommend this: the warm-up is the rubato start of the first segment and counts toward that segment's floor.
  - State the Improvisation host by T: an F rung when the segment is < 4 min, otherwise a block. Say which of the two counts as "fed".
  - Regenerate §6.1 from the model rather than by hand.

### S4. "Every axis ≥ 3× a week at 10 min on 7 days" fails under the spec's own rules

- **Where:**
  - §0 (line 36), §6 (line 326), §6.2 recommendation (line 354), Q1 (line 631: "10 min × 7" as a 3× option);
  - DA-COV-4 (line 598), whose matrix includes reviews on 4 of 7 days (line 591);
  - "The edge axis is always in" (line 219).
- **Problem:** At 10 min the plan is exactly tight: 21 slots for 7 axes, zero slack. Any of these breaks it:
  - a persistently lagging axis that is "always in" (lag is stable over a week), giving min 2;
  - the 2-min review allowance, giving min 1, or 0 in the 30-day run;
  - the worked day's fixed daily Technique (line 340), giving min 2. The four other content axes then share 7 slots: 1.75× each.

  "Time and Touch daily" at 10 min also needs Technique or Solo piano every day for Touch, and nothing in §3.5 guarantees that (24 of 28 days in my run).
- **Fix:**
  - Promise ≥ 3× only at 15 min × ≥ 5 days. At 10 min × 7, promise "≥ 2×, most skills 3×".
  - Drop "10 min every day" from the 3× preset wording (line 261).
  - Make the edge axis "in" at most every other day on sub-daily paces. Its weight should come from the flexible share, not a forced slot.
  - Correct DA-COV-4.

### S5. Review days break "every skill daily" at the preset lengths

- **Where:** §4.1 (line 233) review allowance; §6 assumes "No reviews" (line 321); §7 Reviews (line 366); DA-COV-1 at the preset minutes.
- **Problem:**
  - The presets round to leave 0–1 flexible minutes. The real review block (`reviewMinutes`, workout2.ts:300) is ≥ 2 min whenever `reviewsDue > 0`, so on 4 of 7 days the daily coverage fails (13 of 30 days in the run).
  - The spec's way out is that axis reviews play inside the doses. That only works if the FSRS review keys (`progress.review`, App.tsx:2976 `reviewsDue`) map to axes, and the spec never defines that mapping. They are path-step reviews, not drill cells.
- **Fix:**
  - Define which review keys are axis items (via S1's `axisOfStep`).
  - Remove the separate review block when every due key maps to a dose axis played today.
  - Otherwise, compute "daily from" with the review allowance: piano 30, guitar / bass / drums 25, ear 20. Show that number in the pace sheet, or say "about 25–30 min".

### S6. Touch "daily through combos" and the Improvisation feeder depend on features not in phase 0

- **Where:** §3.4 K2 and K4 (lines 191, 193); K5 (line 194); §6 "Time, Touch daily" (line 326); DA-COV-4; §12 phase 0 (line 615) vs phase C (line 621).
- **Problem:**
  - The lens take (K2) is SPEC-SKILL-MAP phase 5. The touch cell for top-voice goals (K4) is phase 3.
  - The F line rungs below T5 (SPEC-SKILL-MAP §6.3; today piano / guitar line-jazz has no rung below T5) are listed nowhere in the build plan.
  - Until they exist, Touch has no daily combo feeder.
  - For a learner below T5, a 3-min Improvisation segment has no in-keys host. By §10.1 rule 1 it is then not allocated, so "every skill daily" is false for Improvisation at the preset length.
- **Fix:** Move the lens take and the §6.3 F rungs into phase 0, or gate the promises on them:
  - Touch is "measured in Touch exercises on N days" until K2 exists;
  - Improvisation always gets ≥ 4 min (a block) until F rungs exist below T5. Piano "daily from" then becomes 26 → 30.

### S7. Combos on Technique cannot feed Technique rank

- **Where:** §3.4 K2, K3, G2, B2 (lines 191–200); §10.1 content "fed" (line 536).
- **Problem:** SPEC-SKILL-MAP §4.3 "Full click only" and SM-TECH-2 say that thinned, lens, band, drums and none takes stay in `passLog` but never count toward a Technique rank pass. So a K3 take (thinned speed stage) or a K2 take (lens) feeds Time or Touch, and is Technique *practice* without Technique *evidence*.
  - The spec says "**Technique** + Time cell" for one take. That is true for "fed" as defined (3 `passLog` takes), but it contradicts the owner rule "every allocated minute feeds real measurement" for the Technique axis's rank.
  - B1 (walking with the band) is fine: Lines has a band condition, not full-click-only.
- **Fix:**
  - State that a Technique dose must contain ≥ `minTakes` full-click, lens-free takes, and that combo takes are extra (the closing visit after them).
  - Or count combo takes toward "fed" while showing the bar's "one more take with the full click".
  - Add DA-FILL-2: every Technique dose includes a rank-eligible take.

### S8. The H rule conflicts with the H2 rota and with §3.4's Time claim

- **Where:** §7 Key session (line 368): "H = 1 if Comping is in today, 2 if Solo piano also is". §3.4 cell caps (line 207): "the H2 rota already gives 3".
- **Problem:**
  - SPEC-SKILL-MAP §6.1 sets `per.H` = 2 always. H1 is Comping. H2 rotates: Solo piano on Mon / Wed / Fri / Sun, a Time-family exercise on Tue / Thu / Sat.
  - On the daily pace Solo piano is in every day, so the spec's rule makes H2 Solo piano every day. The Time-family slot, which is Time's only primary-family feeder, then disappears, while §3.4 relies on it once the T3 cell cap is reached.
  - Guitar (H2 = Chord-melody or Time) and bass (H2 = Lines or Time) have the same clash.
- **Fix:** Keep H2 for the rota's Time day and host Solo piano in its own H slot (`per.H` = 3 on Solo days). Or make Time-family a dose axis on Tue / Thu / Sat once the Time cells reach T3. Update §6.4 of SPEC-SKILL-MAP (Solo piano 4× → daily) in the same change.

### S9. By-ear and Sight-reading supply: tier, count and naming

- **Where:** §7 R row (line 368); §10.1 (lines 538–539); §10.3 (lines 557–566); §12 phase 0 (line 615).
- **Problems:**
  - (a) The by-ear dose is "a salted `*-phrase-1` call", which is level 1 (chord tones, about T0–T1) for every learner. For a T4 learner those attempts sit at a tier the channel pass test has already passed or will never use. The minutes are measured, but they move no rank. SPEC-SKILL-MAP §6.2 asked for novel items "at the axis's working tier".
  - (b) "2 when supply allows" for Sight-reading is impossible today. `sightForToday` keeps one item for the whole day (channelPlan.ts:328–340), and a second take of it is `-known`.
  - (c) §10.3 defines G3 as "salted `*-phrase-1` call", while §12 defines G3 as "`earDose`". "G1 / G2" are also the guitar combo ids in §3.4, so the same names mean two things.
  - (d) §5.2's "Arithmetic at 1×: ≥ 3 weeks per tier" is wrong. The test needs ≥ 8 novel attempts on ≥ 3 days. At 1–2 attempts a week that takes 4–8 weeks per tier at 100 % clean, more below that. At 3× it takes about 1.5–3 weeks.
- **Fix:**
  - `earDose` draws a seeded `*-phrase` level (or `k-ear` novel kind) at the By ear working tier, reusing phraseEar `ph-*`. This needs the widened `ph-bebop` / `ph-alt` from phase C before T3+, so move that work into phase 0.
  - `sightForToday` returns up to 2 seeded items.
  - Rename the generator dependencies GEN-1 / GEN-2 / GEN-3 / GEN-PROG, and correct the §5.2 arithmetic.

### S10. The `ax:<course>:cover` row: merge by max loses practice across devices

- **Where:** §10.2 (lines 553–555).
- **Problem:**
  - Take counts are additive. A learner who plays 2 Comping takes on the iPad and 2 on the phone on the same day merges to max = 2, below `minTakes` 3: "not fed", although fed. The same happens to `ms`.
  - The row is also a second source of truth beside the logs (contrary to line 555), and nothing deduplicates retries.
  - The 35-day window uses a local `day`, while `weekOf` uses UTC weeks (keyIndex.ts:191–196), so for he users a session after midnight on a Monday lands in the previous week.
  - Active minutes come from the practice-time ledger, which is per device (SPEC-PRACTICE-SESSION §0).
- **Fix:**
  - Store a per-device counter, `{day → axis → deviceId → [takes, ms, lastTakeAt]}`, merged by max per device and summed on read. This is a grow-only counter: idempotent and order-free, as SPEC-SKILL-MAP §4.8 requires.
  - Union by `takeId` is the alternative, but it would pass 32 KB at 60 min a day.
  - Use the local Monday for the week in both places, and add a merge test (SM-PASS-2 style) with two devices on one day.

### S11. Block K (SPEC-SCALE-SWITCHING §6.1) is not addressed

- **Where:** §7 Key session (line 368): "Rotation C … runs only from flexible minutes ≥ 3; D and E follow the Technique and Harmony need".
- **Problem:**
  - SCALE-SWITCHING adds K as a fourth rotating block (`ROTATION` C / D / E / K, `SHARE.rot` 0.20). Its SW rungs are Technique, and its CH rungs belong to Improvisation (§6.3 there).
  - The allocation spec never mentions K. Under segment budgets it is unclear whether K takes Technique minutes (and from which visit, the scale or the closing), whether it can host the Improvisation dose (CH rungs), and what happens to the C / D / E cadence when C is moved to flexible minutes. C then appears 1 day in 4 at most, and never at the preset lengths.
- **Fix:** Add a row: rotation slot = Technique segment (D, K), Harmony segment (E) or Repertoire from F (C). Rotate inside the hosting segment. CH rungs count as Improvisation feeders when that segment is hosted in keys. State the resulting C frequency at the preset lengths and in Q11.

### S12. Sub-daily paces versus HOLISTIC-2 due checks, the guard slot and the H10 numbers

- **Where:** §3.2 (line 141): an axis outside today's rotation is pulled in at ≥ 3 due checks or ≥ 3 days overdue. DA-EDGE-1 (line 600).
- **Problem:**
  - HOLISTIC-2 v19 §1.7 step 6 counts skipped due checks as misses. A planned area that is never opened "offers its due checks (they are unplayed)", under a 10 % skip-share gate (H19).
  - The spec does not say whether a check deferred by the rotation counts as "offered". If it does, a 3× learner can be pushed over the gate by the planner itself. The guard's reserved working slot is also served only on rotation days.
  - Every harness number (days per tier, H10 slopes) assumed the old offered-day pattern.
- **Fix:**
  - State that a due check of an axis not in today's plan is "not offered" (not a skip) until the pull-in rule fires.
  - Re-run `npm run measure-v19` with the allocation's offered-day schedule for the 3× and 1× paces, and quote days per tier per pace in §5.2. That gives the honest "slower progress" number the pace labels promise.

### S13. Learner tilt has no visible effect at the preset lengths

- **Where:** §8 Tilt (line 390); §3.2.
- **Problem:**
  - Tilt multiplies only the base share of F. At the preset lengths F is 0–1 min, and at 10–15 min it is 0–2. So "More Comping, by your choice" usually changes nothing, and Today would show a promise it does not keep.
  - The existing AI tilt (±0.1, workout2.ts:437, :533) "becomes a tilt on the Improvisation axis". How the two tilts stack is not defined.
  - Floors do hold under tilt (by construction): ✓.
- **Fix:**
  - Tilt also enters the §3.5 priority (+0.3 for "more", −0.3 for "less"), so on sub-daily paces "more" means more days. The weekly count still never falls below the pace target for "less".
  - Show the effect in the sheet, for example "Comping: 4× this week instead of 3×".
  - AI tilt and learner tilt multiply, clamped to [0.5, 1.5].

---

## Minor notes

1. **§4.1, voice check (line 251).** "15 ÷ 4 = 3.75×" should be ÷ 5 = 3.0× (5 dose axes, as in §6 line 330).
2. **§6, piano at 15 (line 326).** "5 a day → 5×" requires both channel axes every day; the content axes then get 4.2×, not 5×. The model with first-fit gives 4 a day (min 4 on 7 days, 3 on 5). The worked days (lines 338–339) show 4 a day too.
3. **Edge share vs Coker (line 34, Q5).** Coker's weak-area share is 13 % of the **total**. 15 % of F at 30 min is about 1 minute, or 3 % of T. Either call it "inspired by", or set the edge share to max(0.15 F, 0.10 T) when T ≥ daily-from.
4. **Interim lag source (line 142).** `sectionRanks` sections do not map onto the axes:
   - keys has no Solo piano section;
   - guitar merges Comping and Time into "Rhythm & groove";
   - drums merge By ear and Sight-reading;
   - Voice and Ear have no `COURSE_SECTIONS` (courseSections.ts:24–66).

   Give a mapping table, or use lag = 0 (pure rotation) for unmapped axes.
5. **Practice days are a count, not weekdays** (practiceSession.ts:54). `practiceDaysLeft` (line 214) needs a definition. I suggest min(days left in the week, practiceDays − sessions this week).
6. **Preset lengths and chips.** 15 and 25 are not on the chips (`LENGTHS`, Workout.tsx:335; `INTAKE_MINUTES`, practiceSession.ts:50). Picking chip 20 on piano drops "every skill daily", which only the 4-second line explains. Add the pace's own length as a chip.
7. **Wiseheart 2017 (§2.2 line 91).** "Spacing needs some forgetting first" is the Learning Scientists' critique (Kuepper-Tetzel 2017), not the paper's finding. The paper reports no spacing effect for novices with a 15-min final test. Attribute it accordingly.
8. **Cash 2009 (line 103, §5.1).** Verified, but the participants were 36 **nonmusicians** on a 5-element key-press sequence; add that caveat. The paper's finding is about early rest, not session length. It supports "short sessions can consolidate" more than "10 min".
9. **K7 classification (line 196).** SPEC-SKILL-MAP §3.0 "Transfer forms" makes a chart at sight **primary** Sight-reading content, while SM-MULTI-3 treats it as a pool attempt. K7 (Harmony primary + Sight-reading pool) follows SM-MULTI-3. Flag this for SPEC-SKILL-MAP to settle before G-prog.
10. **minTakes vs floor (line 536).** Rubato spine rungs (`k-sharm` 7ths over 2 octaves) take about 70 s free time (`takeMs`, keyCoach.ts:440–445). Three takes do not fit a 3-min Harmony floor with brief and Ready. Either allow `minTakes` = 2 for takes over 45 s, or set the floor by item length.
11. **Scale budget stretch (keyCoach rule "S10", not this review's S10).** keyCoach stretches the scale's budget to half the session while A-3 is open (keyCoach.ts:1336–1340). §7 must say segment budgets override it, or a beginner's Technique eats the other floors.
12. **Today card (§9.1).**
    - The mock shows the axis chips on 3 lines, but the spec says "2 lines max". Define the overflow ("+2 ›").
    - Nine 16-px week cells, each a tap target, cannot meet 44-px targets in 288 px of width. Make the whole strip one tap target that opens a sheet.
    - The pace pill beside the eyebrow will wrap in Hebrew ("כל מיומנות 3 פעמים בשבוע"). Put it on its own row, or use a short label ("קצב: 3×").
13. **Zeros.**
    - "Below pace: {axis} will get {j} of {k}" can render j = 0.
    - The week-strip `aria-label` "Comping: 0 of 3" is a zero.
    - The Partial line "from 10 min a skill moves forward" contradicts §10.1, where a 5-min session can feed an axis. It also reads as discouraging after real practice. Use "Short practice · counts for your streak", plus the fed axes when any.
14. **Copy gaps.** No he / en strings are given for:
    - "Along the way: …";
    - "More / less", "Edit ›";
    - the tilt sheet (title, "More of", "Less of", the effect line);
    - the "opens later" sheet rows;
    - §6.2's "measured with MIDI only", which differs from §9.1's "Touch is measured with MIDI only".

    Hebrew number agreement is also undefined: 1 → "מיומנות אחת", 2 → "פעמיים", 1 → "פעם אחת". English needs "1 skill".
15. **Definitions beside names.** The owner rule asks for the translated definition *beside* the English axis name. §9 shows it only on tap. That is acceptable on the Today card for space, but the pace sheet and the chip row should show it, and the skills strip in a run can use the brief.
16. **§9.5 skill map.** `CourseSectionsMap` serves only keys / guitar / bass / drums. Voice and Ear use `EarSkillMap` (SkillMap.tsx:37), which needs the same week and today lines.
17. **Teacher (line 377).** `withTeacher` shrinks T for the rest (workout2.ts:230). The status line should then say why coverage dropped ("Teacher's work today · {n} of {m} skills").
18. **Focus sessions.** SPEC-SKILL-MAP §6.2 hosts the slot in key and family foci. State whether the channel doses still run there, since the allocation is "off".
19. **Drums at 10–12 min.** There is only a keys block, so Grooves (hosted by `improv:grooves`) and Fills & form have no host. Say that the keys block hosts them below 15.
20. **Ledger.** Active minutes for "partial" come from the per-device ledger. Across devices, a 6 + 6-minute day reads as two partial days.
21. **File references.** All of them check out. Two small offsets: the `SuggestInput` construction is at App.tsx:2976 (cited :2980), and `sightForToday` (:328) is the function to change for the 2-item dose, not only `sightDrill` (:277).
22. **Four flagged sources, verified:**
    - Carter & Grahn 2016: Front. Psychol. 7:1251; n = 10; 12-min blocked vs 3-min interleaved; raters disagreed. ✓
    - Abushanab & Bishara 2013: Mem. Cogn. 41:928–937; 25 trained pianists; faster at a 2-day retention test; illusion of competence. ✓ Note that the outcome was speed only.
    - Duke, Simmons & Cash 2009: JRME 56(4):310–321; 17 pianists. ✓
    - Cash 2009: see note 8.

    Remove "(unverified)" from all four.

---

## Owner questions: reviewer's view

| # | Spec recommendation | View |
|---|---|---|
| Q1 | Default 3× (15 × 5 or 10 × 7) | **Disagree in part.** Drop "10 × 7" (S4). The current default is already 30 min, which is above every "daily from". Lowering new learners to 15 min cuts practice the app currently asks for. I recommend **"Every skill daily"** as the default where the learner's chosen minutes allow it, with 3× at 15 × 5 as the shorter option. |
| Q2 | 10 active min; partial line | Agree on 10. Reword the partial copy without "partial" after real practice (minor 13). |
| Q3 | 3 / 2 / 1 labels | Agree. Quote the harness days per tier per pace once S12 is run. |
| Q4 | Floors 3 / 2 / 2 | Agree as a start. Make the floor item-length-aware for long rubato rungs (minor 10). |
| Q5 | Edge 15 % of F, cap 40 % | Edge: as minor 3. Do not force the edge axis in daily on sub-daily paces (S4). |
| Q6 | Tilt × 1.5 / × 0.5 | Agree only if tilt also moves the rotation (S13). Otherwise it is cosmetic. |
| Q7 | Don't promise channel axes on guitar / bass / drums until GEN-1–3 | Agree. Also gate By ear on a working-tier ear dose (S9a). |
| Q8 | Sight and ear both daily from "daily from" | Agree, given supply. The 2-item sight dose needs a `sightForToday` change (S9b). |
| Q9 | Non-axis reviews wait ≤ 2 days | Acceptable. It only works once axis reviews are defined (S5); otherwise every review day is short. |
| Q10 | Approve base tables as starting values | Agree, but they barely matter at the preset lengths (F ≈ 0–1). The rotation and floors decide coverage, and the tables decide only the 30+ minute days. |
| Q11 | Licks in the key session from F ≥ 3 | Agree, with S11 resolved. State that at the preset lengths C (licks) appears almost never, and add a weekly minimum (1×) so Repertoire upkeep does not vanish. |

**Next round should see:**
- S1–S5 resolved, with the presets and §6 regenerated from a model that runs on the real `shapeCore`;
- the phase-0 dependency list widened (S6, S9);
- the merge redesign (S10);
- explicit rows for block K, the H2 rota and HOLISTIC-2 offered-check semantics (S8, S11, S12).
