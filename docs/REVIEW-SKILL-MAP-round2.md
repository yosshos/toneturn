# Review: SPEC-SKILL-MAP v2, round 2 (independent, 2026-11-29)

**Verdict: NOT CLEAN.** I found 8 substantive issues.

v2 is a large step up from v1. These parts now hold, and I checked them against the code:
- the label model and the family map;
- the level moves;
- the end states (`material-top`, `opens-later`);
- Repertoire;
- the Improvisation sources;
- the migration rules M1–M4.

Four areas still fail when checked against the code:
- **Technique on speed rungs.** The pass rule cannot tell one rung tier from another, and some speed rungs sit outside Technique.
- **The H block.** H1 and its band variant assume a "comping rung of the main style" that, for most styles, does not exist.
- **The daily slot.** Voice has no technique share. At short sessions the slot removes the technique block.
- **Appendix A.** It leaves half of SPEC-HOLISTIC-2 §1.10 on the old areas.

The other substantive issues are thinned takes leaving `passLog` (S4), the tier-audit gate and the Appendix B proposals (S5), the Ear "current level" (S6) and the no-zeros traps at the Stage B epoch (S7). None of the eight needs a new idea. Each one needs a defined rule.

**Method.** I read these documents:
- the spec;
- the round-1 review, used only to check its items;
- AUDIT-SKILL-MAP;
- SPEC-HOLISTIC-2 v19 §1, and REVIEW-HOLISTIC-round20 for the v20 direction (N1L adopted);
- RESEARCH-TOP-TIERS §1–§6.

**Code version.** I read the cited code at 6b780806. HEAD moved to f3c61db7 (0.149.0) during the review. That release only adds the guitar rungs `g-cadlib-11` to `-13` (T2–T4, Harmony) and changes no axis.

**Scripts.** I ran throw-away vitest scripts from the scratchpad, over the real catalogue. Nothing in the repo was changed except this file. The scripts did five things:
- listed the block-H style rungs per course and style;
- checked the spec's family map against every level-test strand variant;
- checked rung coverage for each (level, option);
- listed the speed-span rungs outside Technique;
- checked the Appendix B "R" values against `topRungs`.

---

## Round 1: is each item resolved?

| Item | State in v2 |
|---|---|
| S1 `contentTierOf` | **Mostly.** The order, no `styleRungTier`, the anchors and the gate are right. Open: coverage claim, gate strength, App B sanity (S5) |
| S2 bass / drums Technique | **Partly.** `playerTier` is gone. The rung pass target and the bass arpeggio rungs are open (S1) |
| S3 Voice / Ear | **Voice resolved. Ear is open (S6)** |
| S4 Time | **Mostly.** `takeLog`, `tol`, thinning order and Q2 are fixed. Open: band source (S2) and the `passLog` side effects (S4) |
| S5 slot / feeders | **Partly (S3)** |
| S6 channel classes | **Resolved**, except freshness of salted attempts (S3e) |
| S7 zeros | **M2–M4 resolved.** The Stage B epoch is open (S7) |
| S8 level test | **Resolved in rule.** Facts are stale (minor 2) |
| S9 end states | **Resolved** |
| S10 fork from HOLISTIC | **Partly (S8)** |
| Q10 | **Resolved in direction.** It needs harness backing and the right correction rule (S8, minor 8) |
| Minor 1–20 | Resolved, except new citation drift (minor 1) |

---

## Substantive issues

### S1. Technique on speed rungs: the pass cannot tell rung tiers apart, and some speed rungs fall outside Technique

**(a) The pass rule.**
- §4.3 says each nps rung is "one exercise at its tier". It then gives the pass as `itemPass(st, start, itemTargetBpm(d)).target`, "the catalogue target" (spec:348–349, and §4.4 row "Stage A pass", spec:388).
- One item has one catalogue target. So a `b-scale-2` major row with rungs at T0, T2, T3 and T5 (topLadder.ts:326, `steps: [2, 3, 5]`) passes all four or none.
- SM-TECH-1 ("its T2 / T3 / T5 rungs only at those speeds", spec:607) assumes per-rung speeds that the pass rule never defines.
- The key session itself climbs to `speedNps(tier)` (stages.ts:305–401), which is the player's tier, not the rung's tier.
- The per-rung target already exists: `rungTargetNps(t, inst, factor)` (stages.ts:97). `itemPass` takes any target (ladder.ts:41), and `passLog` keeps up to 60 takes.

**(b) Speed rungs outside Technique.**
- `topRungs` carries nps spans in two families that the spec maps away from Technique:
  - bass `b-chord-4`, `-5`, `-6`, `-7`, `-11`, `-12`, `-13`. These are the triad and 7th-arpeggio rows, with `steps` (topLadder.ts:375–389), and §3.3 maps them to **Lines & harmony**;
  - guitar `g-harm-1`, a T2–T4 span, mapped to **Harmony**.
- D1 says every axis except Technique ranks by content, and §2.3 says Lines "tempo a sub-band". So the spec does not say what these rung steps count for on those axes.

**(c) Appendix A contradicts §3.3.**
- A.1 says "Bass: Technique ⊃ scales, arpeggios/chord tones". But §3.3 puts `b-chord`, the family that holds the bass arpeggio rungs, in Lines & harmony.
- In Stage B the bass Technique rank is the 2nd-best sub-area. With almost nothing in the arpeggios sub-area, the rank stays at the scales-only level or none.

**Fix.**
1. Stage A pass for an nps-rung exercise at tier t: `itemPass(st, start, bpmOf(rungTargetNps(t, inst, factor), drill)).target` on the cell's main item, full click only. The home tier keeps the catalogue target.
2. `LEVEL_HOME` the bass arpeggio rung levels (`b-chord-4` to `-7`, `-11` to `-13`, and the arp-nomax ones you mean as technique) to Technique. Keep `b-chord-1`, `-8`, `-9` and `-10` (walking chord tones) in Lines. Decide `g-harm-1` the same way.
3. Add SM-TECH-3: no rung with `max`/`steps` maps to a non-Technique axis, and the rung exercise at T5 passes only at its own speed.

### S2. The H block: H1 and its band variant rest on content that, for most styles, does not exist

**(a) H1 = "a comping rung of the main style, every session" (§6.1, spec:490).**
- Block H holds `styleRungs` only: styled, keyable levels (keyIndex.ts:340–355). My script listed what that gives at tier 8:
  - **piano jazz:** `k-comp-7` **and `k-odd-7`**, which is Time;
  - **piano New Orleans:** `k-nola` (Solo piano);
  - **piano pop:** `k-pop` (Repertoire);
  - **piano classical, prog:** nothing;
  - **guitar jazz:** **nothing**, because `g-jblues`, `g-jazz` and `g-rhythm` are untagged jazz core (styles.ts:88–109). Guitar styled rungs are `g-brazil`, `g-guajeo`, `g-soul`, plus Technique and Time add-ons;
  - **bass:** grooves only, which is Time & groove. Bass has no Comping axis, yet §6.1 still gives it H1.
- So for the owner's own target learner, a jazz guitarist, Comping has no daily feeder. Neither has piano Comping outside jazz, Brazil, Afro-Cuban and soul.

**(b) H picks by `styleRungTier`, not by content tier.**
- `styleRungTier` = ⌊(level − 1) / 3⌋ capped at T5. §4.1 keeps it as the H scheduling helper.
- So H offers `k-comp-7` (audited T5, §4.2) to a learner whose technique tier is 2. That breaks SPEC-HOLISTIC-2 §1.3 entry (≤ t + 1).
- It also means the band take that the T2 band condition needs lands on a T5 exercise, never on a T2 one.

**(c) The band condition has no source on several axes.**
- §5.1 (spec:462) applies the band condition to Time from T2 and names one source, the H comping band variant. Three axes have no such variant:
  - **Voice Time** (no H block);
  - **guitar-jazz Time** (no H1);
  - **bass Time & groove** (no comping rung). The bass groove drills get `drill.band` only when drums and a chart are set (bass.ts:308).

**(d) Stage A has no band step.** §4.5 shows the "band" missing piece, but `deriveRank` / `RANK_FIX` have no band step. A.3 adds one only for Stage B.

**Fix.**
1. Define H1 as the **Comping axis's working-edge exercise by `contentTierOf`** (any family on the axis, styled families first when in focus, core comping otherwise). Do the same for H2's Solo-piano, Chord-melody and Time picks.
2. Keep `styleRungTier` only as an order inside the H candidates.
3. Make the band variant a property of any comping or time exercise with a chart, not of style rungs.
4. Per course, state the band source or that the band condition is waived:
   - bass: groove cells with `band` (generate them);
   - voice Time: waived, or a band backing take;
   - drums: n/a.
5. Add the band check to the Stage A derivation.
6. Extend SM-FLOW-1 to guitar jazz focus and piano pop / New Orleans focus.

### S3. The Sight-reading / By ear slot: no source on Voice, starves short sessions, and the arithmetic is wrong

**(a) Voice has no technique share.**
- `technique` is true only for keys, guitar, bass and drums (App.tsx:2977). Voice runs `suggestEar` (workout2.ts:394), which has no technique share.
- So "from the technique share" gives Voice no slot. Yet §6.4 lists "Voice … Sight-reading: slot (3–4)", and SM-FLOW-1 includes voice.
- Voice Sight-reading (`v-sight`, `v-quick`) therefore has no daily feeder.

**(b) The arithmetic.**
- The technique share applies after the fixed parts: the warm-up (2 min at 20 min, workout2.ts:296) and reviews (2–4 min).
- At 20 min the key session gets 0.56 × (20 − 2 − 2…4) ≈ **7.8–10.1 min**, not 11.2. After a 3-minute slot, 4.8–7.1 min remain, not "≥ 8".
- At 11–14 min with reviews due, the share is 0.56 × (T − 2…3) − 2. That is below `SHAPE.minInstrument` = 4 (workout2.ts:284), so `shapeCore` folds the technique block into a neighbour and Technique gets nothing that day.

**(c) Starving the key session.**
- Sight and ear alternate daily, so the slot takes about 30–40 % of the key session every day from 11 min up.
- In the same session §6.1 doubles block H, §6.3 adds F line rungs and §6.4 adds a lens take.
- No test checks the existing guarantee that every open rung is visited twice a week (`WEEK_VISITS`, keyIndex.ts:826–834), or that technique counting takes do not collapse.

**(d) Mode-focus sessions.** These are listed as hosts (spec:507), but `targetFocusBlocks` with `kind: 'mode'` is a single improv or licks block (workout2.ts:641–644), with no technique share.

**(e) Freshness of salted attempts.**
- §5.3 says a salted attempt "updates the base item's state".
- `defaultChannel` calls a take fresh only on the item's first take (`!st.takes`, channel.ts:21–29).
- So every salted attempt after the first is classed `ear-known` / `page-known`, and the channel pass, which needs ≥ 8 fresh attempts, never fills.

**Fix.**
1. Voice: the slot comes from the vocal block. Ear: none, or state it.
2. Size the slot after the fixed parts, and only when (technique minutes − slot) ≥ `minInstrument`. Otherwise give 1 item, or skip that day.
3. Drop mode focus from the hosts, or take the slot from the mode block.
4. Freshness for salted attempts = a seed not yet in `channelLog`, passed as `TakeOpts.channel`.
5. Add SM-FLOW-2: at 20 min, with the slot and H2, `keyWeekCoverage` still holds and technique counting takes per week drop by ≤ 20 %.

### S4. Removing thinned takes from `passLog` changes existing behaviour far beyond rank

§4.3 and §5.1 (spec:350, :464) skip `passLog` for thinned, no-click and band takes "from this build". But `passLog` feeds much more than rank:
- `itemPass` → `levelStars` (plan.ts:184) → path ✓, stars and level pass;
- the key matrix's days at target (keyMatrix.ts:158);
- the progress snapshot (snapshot.ts:344);
- plateau detection (plateau.ts:45).

On HEAD, the coach starts thinning right after the first clean take at the target (`thinStart`, keyCoach.ts:908–918, entry level ≥ 1). So a visit gives one full-click take at the target per item. With this change, path stars and the matrix would slow for everyone, not just the skill-map rank. That is a visible regression the owner has not chosen. It also touches the "0 clean" surfaces that no-discouraging-zeros protects.

**Fix.**
- Keep writing these takes to `passLog`, with a tag (`click?: ThinClick | 'none' | 'band'`).
- Filter by the tag only in the axis-rank pass and the Technique exercise pass.
- SM-TECH-2 then reads: "never in a Technique pass", not "never in `passLog`".

### S5. `contentTierOf`: the "wholly on rungs" claim is false, the audit gate is self-certifying, and several Appendix B proposals are not sane against RESEARCH-TOP-TIERS

**(a) Coverage.**
- Appendix B omits 20 families as "wholly on rungs" (spec:711). My script counted, per family, the levels with at least one option that no rung covers:
  - `scales`: 20 levels (e.g. `scales-1`, `-2`, `-3`, `-5`);
  - `arpeggios`: 8;
  - `k-sharm`: ≥ 20 (e.g. `k-sharm-1` 7/7 options, `-2` 6/6);
  - `g-harm`: 11 (`-2` to `-9`, `-14` to `-16`);
  - `g-cadlib`: `-1`, `-4`, `-9`;
  - `b-cadlib`: `-1`, `-3`;
  - `b-tpair`: `-1`, `-2`;
  - `g-tpair`: `-1`;
  - `g-scales`: `-7`;
  - `b-scale`: `-11`.
- These have no tier from any of the three steps, so SM-MAP-3 fails at the start of phase 2a.
- The "R" values that App B does give are correct: I checked every one against `topRungs`.

**(b) The gate does not really gate.**
- SM-MAP-4 asks only that each family carries `audit: { basis, date }`. A builder can stamp the rating proposal itself (`basis: 'rating'`) and pass.
- "Stage A refuses to start" is not defined as a runtime check or a CI check.

**(c) Sanity against RESEARCH-TOP-TIERS §1.2.**
- **Bass ignores step 2.** For bass, §1.2 puts the RSL grade where the material first appears (step 2) ahead of path ratings. App B gives bass only path-rating "r" values.
- **Rating saturation.** Ratings saturate at T8, and §1.2(5) says they "are not a calibrated tier scale". Whole families sit at one tier: `k-mmhm` 1–26 r8, `b-latin` 2–9 r8, `b-prog` 1–8, `b-poly` 1–7, `b-jform` 1–7, `k-theory` 3–7, `k-keys` 8–12, `k-ctx` 5–13, `k-tex` 10–20, `k-organ` 4–11, `accomp` 12–18, `k-sixdim` 5–13, `d-prog` 5–11.
  - Under the Stage A rule, three warm passes in `k-mmhm` give Technique T8. That rank is permanent until the epoch, which is the inflation Q6 / Q4 of round 1 warned about.
  - A basic tumbao (`b-latin-2`) at Diploma is not credible.
- **Ranges, not values.** `harris-9`, `-10` and `-13` are given as "r5–r6". The drum family rule gives ranges ("paradiddles T2–T3", "flams and drags T3–T5").
- **Disagreements with research §6.3:**
  - it puts `d-stick-2` (16ths) at T7, but the rule's "sticking permutations in 16ths … T8" puts it at T8;
  - it puts `d-stick-6` in Coordination, but §3.4 puts all of `d-stick` in Rudiments;
  - `d-strokes` (dynamics, accents) and `d-rolls-8` / `-9` (speed ladder, endurance) fit no rudiment family.

**(d) The comping rule is incomplete.**
- `max(voicing, rhythm)` (spec:329) is a sound floor, but the spec's own §4.2 row breaks it. "`voicings-17` … T8 for the rootless option on Giant Steps" rests on a chart anchor and a two-task anchor (comping while soloing). Neither is a voicing or a rhythm.
- Tempo is not mentioned. For comping it should be a sub-band, as RESEARCH-TOP-TIERS §1.1 says.

**Fix.**
1. Give App B entries for every uncovered level / option.
2. Make `basis` an enum {`rung`, `syllabus:<ref>`, `anchor:<id>`, `owner`}. `rating` / `grade` are allowed only as a recorded proposal, never as the basis. Make SM-MAP-4 a CI test that blocks the phase 2b merge.
3. Add an audit check: a block of ≥ 4 consecutive levels at one tier from ratings must be split or justified.
4. Tier bass by RSL grade first.
5. Give single values, not ranges.
6. Align the drum rule with §6.3, or state each departure.
7. Comping tier = max(voicing, rhythm, progression, task) anchors, with tempo as a sub-band.

### S6. The Ear "Current level: T3" makes a grade claim from an uncalibrated Elo and shows T2 to unmeasured learners

**What §2.6 does.** It applies `tierOfRating` (tiers.ts:47) to "the confidence-weighted value" of an axis's skills.

**Three problems.**
- **Wrong scale.** `tierOfRating` is the path-rating → grade map (⌊(r − 700) / 90⌋). Ear skills are Elo values with `START_RATING` = 1000 (rating.ts:13), and the confidence weighting shrinks toward 1000 (rating.ts:298–311). So an untested learner, and a barely tested one, reads "Current level: T2". A real beginner is shown Grade 2–3.
- **A deferred claim.** Mapping Ear Elo to an RSL grade is exactly the claim the owner deferred until a linking study (ear decision 2, 2026-11-27: "covers grade-6 content" until then).
- **It can fall.** Promotion-not-full-bars asks for "rank + bar to next" and a level that reflects the hardest items beaten. A visible T-level that drops after a hard session runs against it.
- No zero is shown, so no-discouraging-zeros is not broken, but the value is wrong.

**Fix.** Until SPEC-EAR-INTELLIGENCE's level exists:
- show each Ear axis as `not-started` when its skills have no attempts;
- otherwise show the content it covers ("covers T3 content", from the hardest items answered correctly, sticky);
- never show a T-level from Elo;
- once the Ear level ships, show that level and its uncertainty range (ear decision 4).

### S7. No-zeros traps at the Stage B epoch and in the bar text

**(a) The radar collapses at the epoch.**
- At the epoch every rank resets (M5), and the posterior form starts as `unmeasured`.
- §8.1 draws "no rank and no form → a gap marker". So on the day Stage B ships, every radar point becomes a gap, after months of practice. SPEC-HOLISTIC-2 §1.10 says "Nothing ever looks lost".

**(b) The bar text can read "0 of 3".**
- The text is "have of need" (§4.5, §8.3). With have = 0 it reads "0 of 3 exercises". That happens on every axis right after the epoch, and on any ranked axis whose next tier has no pass yet.
- SM-ZERO-1 forbids exactly that text, and the spec gives no other copy.

**(c) M5 is undefined for an axis with no Stage A rank.** `max(lowest non-empty, null − 1)` has no value, and the probe has no tier.

**Fix.**
1. The radar draws `placedTier` (hollow) when there is no rank.
2. Bar copy when have = 0: "Next: T3 · 3 exercises" (he: "הבא: T3 · 3 תרגילים"), never "0 of".
3. M5 for an unranked axis: no `placedTier`, and status `started` per M4.
4. Add SM-ZERO-2 for the epoch.

### S8. Appendix A leaves SPEC-HOLISTIC-2 half on the old areas, and Stage B's new mechanisms are not in the harness

**(a) The §1.10 family table is not remapped.** A.1 replaces only the area list. v19 §1.10 (SPEC-HOLISTIC-2.md:405–422) still routes six kinds of evidence to areas that no longer exist:
- learn-a-tune transfer forms → "the instrument's line or harmony area";
- accompanying a singer → harmony/voicing;
- **pop levels' transfer forms → harmony/voicing**. This contradicts §3.1 / §7, where `k-pop` is Repertoire and "Repertoire families never pass";
- bass transfer evidence → "scales" / "walking/groove";
- drums transfer evidence → "grooves/styles" / "reading";
- unseen licks at sight → "line-jazz".

A.5's guard test ("every family × instrument resolves to an existing area") then fails by construction.

**(b) §1.2 is not fully amended.** The "Rhythm / time: subdivision level → T, with the timing SD band" row stays and contradicts the time-cell tiers by click condition. The voice row needs the two new voice axes. A.2 only adds rows.

**(c) Technique sub-areas do not cover technique content.** A.1's sub-areas (scales, arpeggios, independence) leave out several families, so the Stage B Technique rank (2nd-best sub-area) is undefined for them:
- guitar `g-picking`, `g-legato`, `g-lead`, `g-fingerstyle`, `g-flamenco`;
- bass `b-slap`, `b-pick`, `b-ext`, `b-up-*`;
- piano `k-mmhm`, `k-keyx`, `fingers`;
- drums (no sub-areas at all).

**(d) Repertoire's definition changes without an amendment.** v19 §1.10 Repertoire counts "tunes and pieces completed to the cold memory step". §7 adds closed drill tunes and licks.

**(e) Not in the harness.** A.6 covers neither M5 (placement at Stage A rank − 1 plus a 3-check probe) nor the band condition. The probe passes a learner with true cold p 0.4 at that tier 35 % of the time (≥ 2 of 3). Under N1L, with step-downs floored at `placedTier` (REVIEW-HOLISTIC-round20 S5), that costs measurable hopeless days.

**(f) Not written against v20.** It should be: the owner approved N1L, which becomes H21 in v20.

**Fix.** Add these to Appendix A:
- A.1b: the §1.10 family table remapped row by row (pop / learn-a-tune transfer forms → Comping or Harmony, or coverage, decided explicitly);
- A.2: the replaced Rhythm / time row;
- the full Technique sub-area membership per instrument;
- the Repertoire amendment;
- M5 and the band condition in A.6, with targets (false over-placement rate, hopeless days in the first 30 days).

State "against SPEC-HOLISTIC-2 v19/v20 (H21 N1L)".

---

## Minor notes (fixable in the build)

1. **Citations.**
   - coach.ts `ThinClick` is at :115, and the ladders at :116–117 (the spec says :114, :115–116).
   - snapshot.ts `EAR_AREAS` is at :85, and `areaOf` at :183–188 (the spec says :68–76, :166–171).
   - On HEAD f3c61db7, `topRungs` is at topLadder.ts:433 and `rungTiers` at :453.
   - statusLadder.ts:137 is `improvLadder`'s comment. Its 0.8 means "almost" on the best score, not a median rule.
   - `drumStyleBlock.ts` is under `engine/drills/`.
2. **Level-test facts are stale (§8.4).** Results on HEAD with the spec's own map and `LEVEL_HOME`:
   - piano `comp` has 16 rungs: Comping 7, Solo 6, Harmony 2, Repertoire 1. That is 44 %, so the strand title still applies;
   - **guitar `rhythm`** has 14 rungs: Comping 9, Time 5. That is 64 %, so the 60 % rule heads it **Comping**, not Time as §8.4 says;
   - `fills-bass` is 4 of 4 Improvisation (dominant, not mixed);
   - the classical style strand is 100 % Repertoire, so the rule must count ranked axes only;
   - guitar `jazz`'s title "Jazz comping" collides with the axis name, as piano's did.
3. **`TakeLogEntry` gaps.**
   - `click` lacks the `Drill.click` values `'and'` and `'fade'` (types.ts:424).
   - `'none'` has no time-cell tier.
   - Piano `driftOk` from `TouchReport.drift {from, to}` needs a threshold.
4. **Repertoire "learned".** It uses `TECH_DONE_STARS`, which is 1 star = "opened" (ladderFacts.ts:122). "Level closed" is `LEVEL_DONE_STARS` = 3 (plan.ts:221).
5. **`d-first` mixes axes.** `d-first-5` (rock beat) belongs in Grooves and `d-first-7` (snare reading) in Sight-reading. Move them with `LEVEL_HOME`.
6. **`available`.** It should exclude the upright-only `b-up-*` and extended-range `b-ext` families for players without that instrument (as `strandsFor` / `ladderFamiliesFor` do). Otherwise bass bars ask for material the player cannot play.
7. **Ear Melody includes `absolute`.** The optional pitch-memory track (ear decision 7) should be excluded, like `timbre`.
8. **M5 cites N1L for every axis.** N1L is the non-tempo correction. Technique and other tempo areas use §1.3's tempo-area rule.
9. **Guitar and bass sight supply.** These have no generator seed (channelPlan.ts:296: "no generator seed to move"), so "salted" needs a generator. Transposed repeats are not fresh sight under HOLISTIC §1.2. Also, `sightDrill` has no `salt` parameter.
10. **`opens-later`.** It names the "related axis" only for Chord-melody. Give the mapping for every axis, or say that only Chord-melody uses it.
11. **Stage A vs Stage B Technique.** In Stage A, Technique ranks over all technique exercises. In Stage B it ranks by the 2nd-best sub-area. Note the semantic change, or use the sub-area rule from Stage A.
12. **Log sizes.** The synced logs (`takeLog` 600, `channelLog` 400, `improvLog` 400) are kept per course. Check the settings payload size.
13. **Voice Improvisation.** "Rule checks (chord-tone landings)": confirm that the vocal grader has a landing check for `v-scat*`, or specify it.

---

## Q1–Q10

| # | View |
|---|---|
| Q1 | **Accept** the block tiers and free comping T5 as proposals. Free comping goes through the S5(d) anchor rule. |
| Q2 | **Accept.** Add tiers for `'none'`, `'and'` and `'fade'` (minor 3). |
| Q3 | **Accept.** |
| Q4 | **Accept.** |
| Q5 | **Accept.** Watch the option-level split of `voicings-17`: two options count as two exercises. |
| Q6 | **Accept only after S5's gate is real** (a basis enum and CI). Without it, Stage A carries the rating inflation until the epoch. |
| Q7 | **Yes.** |
| Q8 | **Accept.** |
| Q9 | **Yes.** |
| Q10 | **Accept the direction** (Stage A rank − 1, then the probe). Measure the probe in the harness (S8e). Apply N1L only to non-tempo axes (minor 8). Define the case of an axis with no Stage A rank (S7c). |
