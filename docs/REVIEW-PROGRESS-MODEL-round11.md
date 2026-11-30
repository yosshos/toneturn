# Review: SPEC-PROGRESS-MODEL v12.4, round 11

**Reviewer.** Independent. I read PM v12.4 (HEAD `e17997ce`, branch `redesign-v2`) against:
- REVIEW-PROGRESS-MODEL-round10.md (all 7 majors and 18 minors);
- the changelogs §0.15–§0.18;
- DA v16.4, TV v32.3, BADGES v13.8, LT v2.11 / PL v3.12 with RELAY-LEVEL-TEST-TO-PM.md, SOCIAL v2.6 (§9.1), SM v7 and SPECS-INDEX;
- the code: src/version.ts, src/engine/licks.ts, src/ui/LickTrainer.tsx, Menu.tsx, Arcade.tsx, src/content/mini/skills.ts, and the live migrations 20261127 (`toneturn_set_profile`), 20261203120000 (activity CHECK) and 20261230 (league);
- the harness `gate17.py` and its outputs (`d80_*.json`, `f17_all.jsonl`).

## Verdict: NOT CLEAN

There are 0 blockers, 2 major findings and 8 minor ones.
- **Round 10:** all 7 majors are fixed in the rule. All 18 minors are fixed, except m1 / m17's relay hygiene in §14.1, which is still untidy (m1 below).
- **New since round 10:** the coverage rule, the working tier, the 0.8 / 0.9 threshold split with G5-th, the 180-day horizon and its exceptions, the seal rule, the `CHANGELOG_ARCHIVE` scope, Month in review and the LT v2.9–v2.11 relays are sound. The harness reproduces every new figure.
- **The two majors are both in places this pass did not touch:**
  - SOCIAL's A-SOC-PM-3 (a minors' privacy guard in a PM-owned server body) was never applied (M1);
  - the new placed-only rule contradicts PM's own content gate, which fails phase E on today's Improvisation content (M2).

**Method.**
- **Tallies.** I re-tallied all 368 rows of `f17_all.jsonl`, and every published v12.4 figure reproduces:
  - liveness at 180 days: dense cells 27 / 32, the 5 exceptions at 86.35–89.83 %, population medians 9–29 days;
  - time gate at |E| = 6: G6 162 / 216 hold (population median ≤ 30), every one of the 96 dense cells holds, P(promoted in 90 days) 0.76–0.99, failing medians 31–81 with none missing;
  - false promotion: B6gap max 7.06 % (4-choice, 5 days a week, 20 a day); subset practice (Sub4gap) max 0.34 %;
  - A6 and S6p ≤ 0.01 %; learning (H6) ≥ 94.04 %; P(ever ready) for an honest learner at |E| = 6 ≤ 0.3 %.
- **Spot-checks.** I copied `gate17.py` to a temp folder and reran 4 cells at N = 8 000 with `RETRY=a0.005 RTF=0.75 GAPMODE=bal`. The results are in the table further down.
- **Model vs spec.** I read the harness line by line against §3.2 and §3.3.
- **Code.** I grepped the code and the other specs for every cross-reference.
- All throwaway scripts are deleted.

---

## Major

### M1. SOCIAL's A-SOC-PM-3 is not applied: PM's `toneturn_set_profile` body still lets a player raise their own birth year (§10.2 step 2b)

**What SOCIAL v2.6 says (CLEAN).**
- §9.1a (A-SOC-PM-3, v2.3) and the §2.6 column table (SOCIAL:469): "**PM owns `set_profile`, step 2b**". A `birth_year` is accepted only when the stored year is null, or when the new year is later (younger): `birth_year = case when birth_year is null or p_birth_year > birth_year then coalesce(p_birth_year, birth_year) else birth_year end`.
- SOCIAL's fixture `social-profile-columns` (SOCIAL:562) expects `toneturn_set_profile(p_birth_year => 1990)` on a player born 2015 to keep 2015.

**What PM says.** Step 2b (:1946) rewrites `toneturn_set_profile`, writing "country, icon, privacy and birth year in its main UPDATE". It has no rule for the year.
- The live body is `birth_year = coalesce(p_birth_year, birth_year)` (20261127000000_toneturn_course_levels.sql:60).
- PM never mentions A-SOC-PM-3: a grep finds no "younger", no "A-SOC-PM" and no `toneturn_activity_kind_check`.
- Yet the header and A-SOCIAL (:2149) say "SOCIAL §9.1 applied".

**Why it matters.**
- PM main runs first in SOCIAL §6's order, and PM is the owner of this body. Built from PM, the migration keeps the age-raise hole.
- The defaults depend on age: `'levels'` for young players and an unknown year, `'activity'` for 13+ (§4, §10.3 Privacy). So a child can switch themselves to the adult default through the API.
- SOCIAL's own fixture would then fail against PM's body.

**A-SOC-PM-2 is also unapplied.** It asks step 6b to write the `level` clause into the same constraint name, `toneturn_activity_kind_check`. That is the live name (20261203120000:9–10), but PM does not say it. This half is cosmetic.

**Fix.**
- In step 2b, write the birth-year expression above into the main UPDATE, and cite A-SOC-PM-3.
- Add a dry-run line: "set_profile(p_birth_year => 1990) on a 2015 player keeps 2015; 2015 → 2016 is accepted; a null year stores 1990".
- In step 6b, name `toneturn_activity_kind_check` (A-SOC-PM-2).
- List A-SOC-PM-1 … 3 in A-SOCIAL as applied. A-SOC-PM-1 is already satisfied, because step 4 is left to S1.

### M2. The placed-only rule contradicts §3.4's grouping bullets and the Ear-MAP-2 content gate, which fails phase E on today's Improvisation content (§3.4, §9.10)

**What v12.2 added (§3.4 Improvisation, :853).** For "any area or tier with no round-eligible exercise", the status is placed-only:
- no round is offered, and no level is awarded;
- the area shows `placedTier` hollow ("Placed: Level N · a check needs new exercises");
- Ear-MAP-2 lists it as a "**blocking content item** for that area's levels".

**What the older text in the same section still says:**
- §3.4 grouping (:759): "If nothing is above a tier with |E| = 0, it is never awarded; the area is **`material-top`** there". SM :517 defines `material-top` as "Top of the current material (T5)", which is a different status, with different copy, for the same case.
- §3.4 (:760) and §9.10 Ear-MAP-2 (:1908): "a group with |E| = 0 **fails**", and §9.10 is a CI content gate.

**What today's content gives.**
- Improvisation T1–T3 have |E| = 0, because `call-response` is two-choice.
- T4 is empty. T5 has no round-eligible content until the ABRSM G5 answer exists (DA :468 says so).
- T6–T8 are again `call-response`.

So Improvisation is a run of content-less tiers with no |E| ≥ 1 tier above it, which is exactly "a group with |E| = 0". **As written, Ear-MAP-2 fails the phase-E build on day one**, and the screen has two candidate statuses. The v12.2 intent ("blocking for that area's levels", not for the build) is not carried into the gate.

**Fix.**
1. In §3.4 and §9.10, write: "Ear-MAP-2 **reports** an area or tier run with no round-eligible exercise at or above it as a **placed-only content gap** (a warning that blocks that area's levels, not the build). It **fails** only on an `EAR_TIER` entry without `inRound`, or on a content-less tier being awarded".
2. Replace :759's `material-top` sentence:
   - `material-top` applies only when the area **has a level** and no content tier lies above it;
   - placed-only applies when the area has **no** round-eligible tier at or above its level and placed tier.
3. Add an Ear-MAP-2 fixture: today's Improvisation (T1–T3 `call-response`, two-choice) passes the gate with a placed-only warning, and the area renders "Placed: Level N · a check needs new exercises" (or "No level yet").

---

## Minor

**m1. PM's §3.2 coverage text is not yet in the shape DA must adopt, and §14.1 still carries the defective v11 relay.** DA v16.4 §3.6 (:468, :1837) and DA-COV-EAR-1 wait on PM. Four gaps remain:

- **(a) Granularity.**
  - PM §3.2 and the §14.1 v12.2 relay say "the first 5 Ear-dose picks of **each Ear session**".
  - DA places the picks as "the first 5 strengthen answers of **each under-covered area segment**", after the round, the due checks and the path's item-4 steps.
  - The harness models one area receiving 5 picks a **day** (`j < GAPSERVE`; §3.3 bullet: "of a day").
  - Read literally, PM's "per session" would split 5 picks across 3–5 area segments, which would put the liveness figures out of reach.
  - Fix: write "the first 5 Ear-dose picks **of each area's segment** in each Ear session (with one Ear session a day, this is the harness's 5 a day)", and align the §3.3 harness bullet.
- **(b) Gating.** DA's "under-covered area segment" and "has an eligible exercise below coverage (… median Kish)" are v11 and v12.1 gating. PM v12.2 says to serve "whatever their coverage" until the tier is ready. The §14.1 relay should say explicitly that DA's coverage condition becomes "the area's working tier is offerable and not ready".
- **(c) A stale relay.** §14.1 still lists "**A-DA-COV (new, v11 M2)**: while an area's highest not-yet-ready tier has an eligible exercise below coverage (… or below the tier's median Kish size)…" (:2166). That is exactly the wording round 10 M2 found wrong. It sits beside the v12.2 replacement (:2169) without being marked superseded. Delete it.
- **(d) Pins and layout.**
  - "DA's next version re-pins PM v12.1" (:2165) is stale; it should be v12.4.
  - The `### 14.1` heading (:2151) sits **before** `## 14. Owner questions` (:2159), and PM's own relays still trail under §14 after "No owner question is open" (round 10 m17).
  - Move §14.1 after §14's text and put every relay under it.

**m2. "Offerable" for a tier is undefined for multi-unit tiers, and the word collides with §3.3's "offerable day" (§3.2 condition 1).**
- §3.2 says "while the working tier is offerable (**its unit** reached on the Path)".
- A 6-exercise tier such as Harmony L7 spans several units.
- The liveness cell that justifies the rule assumes coverage serves "one exercise never reached by the path". That is only possible if the tier counts as offerable once **some** unit of it is reached, and coverage may then serve an exercise whose unit is not yet reached.
- The other reading (every unit reached) reproduces round 8's stall (0 % promoted).
- Fix:
  - define "the working tier is **open** when the first Path unit holding an exercise of E(t) is reached; coverage then serves every exercise of E(t), including those in units not yet reached";
  - use "open", not "offerable", so §3.3's "offerable day" keeps one meaning;
  - DA :468 points here.

**m3. The seal rule is "one rule" except for technique nodes (§5.3).**
- The rule (:1081) counts a step in `everTicked` as done for the seal.
- The instrument bullet (:1086) still says "every concept ✓, **every technique node closed**, every other required step closed or done for the seal".
- A technique node whose ✓ is kept (order (2) of `stepLadder`) but has slid to "learning" seals under the rule and does not seal under the bullet. `nearMastery` / `missingFor` will disagree with the seal check.
- Fix: say which applies, either "technique nodes: closed, or in `everTicked`", or "technique nodes must be closed; `everTicked` counts only for non-technique steps". Add it to the G5 fixture.

**m4. An Ear area that can never get a level still counts in the Ear course majority (§2.3, §3.4).**
- Ear Improvisation is counted when an improvising style is main or "also" (SM :212). That covers every jazz learner, the app's main audience.
- Under placed-only it holds lv = −1 for ever, so the Ear course needs 4 of the other 5 areas instead of the designed majority.
- Fix: in §2.3, an area with no round-eligible tier at or above its level and placed tier (placed-only, M2) is `not-measured` for N until content lands. Add a fixture.

**m5. The time gate's pass bound is not stated, and two liveness cells sit inside the CI of the bound (§3.3).**
- The time-gate bullet (:738) reports "holds in 162 of 216" but never states the criterion. The tallies reproduce only with **population median ≤ 30 days**, a bound that appears today only in the v6/v7 changelog rows (:331, :340). `measure/ear-gate.py` is a ship gate, so state it in the bullet.
- Dense liveness "holds" at 90.26 % (3-choice, 7 days a week, 10 a day, pure) and 90.28 % (3-choice, 5 days a week, 20 a day, pure). With 40 000 learners the CI is ±0.29 points, so a re-seeded phase-E run can flip either one.
- Fix: state a tolerance (for example, "holds at ≥ 89.5 % at 40 000 runs", like the ± 2 points on per-round rates), or name the two as near-margin.

**m6. `lickStatus` replaces `lickStars`, but its numeric readers are not mapped (§5.1).**
- `lickStars` (licks.ts:601) has these numeric readers:
  - the Path step's 0–3 stars, `onPathDone(Math.min(3, … lickStars))` (LickTrainer.tsx:499), which feed `stepLadder`'s learning / near at 3★;
  - the "known / Use it" gate `LICK_KNOWN_STARS = 3` (LickTrainer.tsx:493);
  - the `AbsorbFlow` and list displays (:600, :606, :789);
  - TV's `leaveMeasured` credit, `stars !== null && stars > 0` (TV :146).
- §5.1 defines only the four statuses plus `keys12`.
- Fix: give the step's path stars from the status (new 0 · learning 1–2 by keys at target · near 3 · closed 3 + `secured`), keep "known" = ≥ 3 keys at target, and list these call sites in §8.1.

**m7. The `LevelUp` log row is used by more readers but has no record definition (§2.8).**
- Month in review (§6.21), the Insights card (§6.18) and BADGES L01–L06 (with a `LevelUp` `at`) read `ax:<course>:log:level`.
- PM gives only the id `<course>:<area>:<to>`. It gives no fields (`at`, `from`, `to`), no merge (union by id, earliest `at`), no retention (SM's log rows keep the newest 200, SM :560), and no id for a **course** rise, which has no area.
- Fix: define `LevelUp = { id, course, area | '*', to, at }`, merged as a union by id with the earliest `at`, never trimmed (it is bounded by the number of areas × 9 levels), and the course-rise id `<course>:*:<to>`.

**m8. Small items.**
- **Figures.**
  - The §3.3 gate table's gap-0.8 row says "7.0 % ± 0.25", while the v12.4 line above it, and the data, give 7.06 %.
  - The lifetime bullet's "within any one year at most 7.0 %" should be 7.1 %.
- **Harness wording.** The §3.3 harness bullet says "the first 5 Ear-dose picks **of a day**", while §3.2 says "of each Ear session" (see m1 a).
- **Save key.** §5.1 says "its own `pathstep:<id>:pquick` save". LT v2.10 §6.2 builds it from the tick key: `pathstep:${tickKey(course, id)}:pquick`.
- **Archive scope.** The guard skip list for `CHANGELOG_ARCHIVE` (§8.11) names G2, G7, G9.6 and G2-j, but not G4, whose all-`src` report mode will flag archived "climb to mf" (version.ts:639). Add G4. Also extend `changelog-archive-not-rendered` to version.ts's own readers (`unseenChanges`, :2394).
- **Header.** The header's "Verified against HEAD `8a9fb91f`" predates v12.4 (`e17997ce`).

---

## Round 10 status

| Item | Status |
|---|---|
| M1 LT / PL relay | **Fixed**, now at LT v2.11 / PL v3.12. The starts rows, `drillStartOf`, `pquick`, `ax:all:ticked:8:<k>` / `marks:8:<k>`, `pquickCount` / `quickPassed` / `ownAnswered` as `rebuilt`, structural `u<n>` scope, tick-key save keys and post-render `newlyTicked` are all present (§2.2, §5.1, §5.3, §10.1). The save-key nit is in m8 |
| M2 coverage tier | **Fixed.** The working tier is defined through §3.4 grouping, null and placed areas, never a higher tier, served `bal`, never stopping. The DA-adoption shape is m1; multi-unit "offerable" is m2 |
| M3 seal | **Fixed** (one rule, G5 fixture). The technique-node residue is m3 |
| M4 G1-j | **Fixed** (planned ≥ 20261231000000; live files out of scope, with fixtures) |
| M5 G8-i | **Fixed** (the R5 fixture is device-bound; "unless already shown as a pass" is on both merge lines and the Offered row) |
| M6 changelog | **Fixed** (marked `CHANGELOG_ARCHIVE`, extractor skip, guard and fixture). The G4 / `unseenChanges` nit is in m8 |
| M7 Month in review | **Fixed** (reads the `log:level` row, with a fixture). The row definition is m7 |
| m1–m18 | **Fixed**, spot-checked: `promptVersion` in the hash (:1432), the k = 0 header (:1183), the Ear after-placement row (:1305), the G3-bar top exemption (:1822), `targetAt` (:1144), the Home sheet only for due axes (:1424), the source allow-list relay (:2171). The m1 / m17 relay hygiene is still untidy (m1 c–d) |

## New since round 10

| Item | Status |
|---|---|
| Coverage: least-covered-first, never stopping | Sound and measured; the model implements it as `GAPMODE=bal` (`argmin(nn + today's count + U·0.5)` over the first `GAPSERVE` = 5 picks of the day). DA shape: m1. "Offerable": m2 |
| Working tier, null level, placed area | Consistent with DA's examples, except DA :468 "Theory or Improvisation with no level → T1": Improvisation T1 has |E| = 0, so under PM it has no working tier today (DA's text to correct when it adopts; see M2) |
| Placed-only gaps (Improvisation T1–T3) | Contradicts :759 and Ear-MAP-2 (M2); course-level effect (m4) |
| 0.8 for |E| ≥ 5, 0.9 for ≤ 4; G5-th | Correct in §3.2 condition 3, §3A.4, A-H2-7, G8-g and G5-th. The model applies `PROB5 if E >= 5 else 0.9`, with E = the number of eligible exercises, as stated. No other spec quotes the 0.9 threshold (grepped DA, LT, PL, TV, BADGES, SOCIAL, SM, H2), so "no relay needed" is true |
| 180-day horizon and exceptions | Figures reproduce; near-margin cells (m5) |
| Seal rule | Sound; technique residue (m3) |
| `CHANGELOG_ARCHIVE` scope | Buildable: the renderers read `CHANGELOG` only (Arcade.tsx:182, :222; Menu.tsx:181, :202). Nits in m8 |
| Month in review from `log:level` | Correct source; row undefined (m7) |
| LT v2.9–v2.11 relays | Applied (§5.1 order (2), placed bullet; §5.3 write timing matches LT v2.11 m2; §10.1 classes) |
| `lickStatus` | Named as BADGES asks; numeric readers unmapped (m6) |

## Gate spot-checks (`gate17.py` as written, `RETRY=a0.005 RTF=0.75 GAPMODE=bal`, N = 8 000)

| Cell | Spec (40 000) | Mine, `PROB5=0.8` | `PROB5=0.9` | `uc`, 0.8 |
|---|---|---|---|---|
| Dense liveness worst at 180 days: 3-choice, 5 days a week, 10 a day, half two-choice | 86.4 %, population median 29 | **86.7 % ± 0.7, population median 29** | 83.2 %, 44 | 77.3 %, 38 |
| Worst gap cell at |E| = 6: 4-choice, 5 days a week, 20 a day, practice 0.8 / round 0.5 | 7.06 % ± 0.25 | 6.45 % ± 0.54 | 7.03 % | 7.20 % |
| Subset practice: 3-choice, 7 days a week, 20 a day; 4 practised at 0.9 (round 0.75), 2 at 0 | 0.34 % | **0.36 % ± 0.13** | 0.08 % | 0.29 % |
| G6 time, dense: 4-choice, 5 days a week, 10 a day, half two-choice | holds | population median **24**, P 0.83 | 37 (fails) | 25 |

The 0.8 threshold delivers what §3.2 claims: faster readiness at |E| = 6, at the cost of a small rise in subset-practice false promotion (0.08 → 0.36 %, far under 10 %). `bal` beats `uc` on liveness, as stated.

**What the model implements:**
- readiness over every exercise, with the harmonic `n_eff` and the mean-only floor;
- the split threshold;
- the per-day cold cap (`CAP5`);
- `bal` coverage over the first 5 picks of the day;
- equal-share rounds over exercises with no due check, and the item floor min(2, |E|);
- the first and retry α with the ¾ truncation;
- the growing cooldown with a fresh record.

`pre = mean ≥ RT` is a speed prefilter, and it is implied: P(q ≥ 0.70) ≥ 0.8 puts the median above 0.70.

**What it does not model** (stated in §3.3): the 8-hour cap window, practice during a cooldown, the 7-day close, multi-tier targeting and cross-device rounds. Coverage picks also go through the two-choice drop in "half two-choice" cells, which is conservative.
