# Review: SPEC-DAILY-ALLOCATION v3, round 3 (independent)

**Reviewed.** docs/SPEC-DAILY-ALLOCATION.md v3 (uncommitted, 995 lines), on `redesign-v2` at 798fddaf. Read-only.

**Method.**
- **The shaper, rebuilt from the spec text first.** I wrote my own allocation (§3.1–§3.2) and `shapeSegments` (§4.2 rules 1–10) before I opened the writer's code: `scratchpad/r3/shape.mjs`, run by `run.mjs`, `run2.mjs` and `run3.mjs`. The full path is `C:\Users\user\AppData\Local\Temp\claude\c436aed9916024df\7d95a6bd-c8e4-46b3-b5db-c36d5288cc2e\scratchpad\r3\`.
  - It reproduces all 14 worked days of §4.3 to the minute.
    - It needed one unstated choice: the 45-minute row requires edgeMin = round(4.5) = 5.
    - Two rows differ only by my edge axis or by where the overhead sits inside keys.
  - Then I ran an adversarial sweep of **80 080 cases**:
    - 11 profiles: piano jazz / pop / classical, guitar pop / jazz with Chord-melody, bass, drums, voice jazz / pop, Ear, Ear exam;
    - T = 10–180 in 22 steps; 0 / 1 / 3 / 9 / 20 due; guide / choose;
    - every non-carrier path axis × every game axis;
    - family day on / off; tilt on / off.
  - Then I compared it with da4's `hostsOf` / `shapeSegments` (da4.test.ts:95–184).
- **The ledger.**
  - I re-derived the decay, the target and the normaliser by hand.
  - I re-ran da4's section C with 32 seeds and 4 decimals: `scratchpad/r3/v/tests/v.test.ts`, a sed copy of da4 that changes only the seed count, the precision and the run list.
- **The cover row.**
  - I checked the merge algebra by hand.
  - I estimated the size as stored jsonb, not text, following PostgreSQL's jsonb layout: `scratchpad/r3/size.mjs`. The server cap is `pg_column_size(state) <= 32768` (20261211000000_toneturn_drill_items.sql:10), checked on the uncompressed datum.
- **Cross-spec.** I read every place that Appendix C (SKILL-MAP v7) and Appendix D (HOLISTIC-2 v20) cite. I spot-checked 25 code citations; all are correct except the one noted in minor 18.

## Verdict: **NOT CLEAN**

- **Round 2's nine issues are addressed in substance.**
  - The per-day plan record removes the gated-axis debt (S2).
  - The additive decay is right and pure given the stated inputs (S3).
  - The row fits the caps (S4).
  - The basis is v7 / v20 (S5).
  - S8 is closed; S6, S7 and S9 have amendments.
  - `shapeSegments` does what §4.2 says on the cases the writer tested.
- **New problems found.**
  - **The path block cannot host an axis segment as §4 assumes.** It runs the unit's open steps of any axis and never works ahead. Path steps on Touch and Time, and path on Improvisation, are undefined (S1).
  - **The warm-up breaks HOLISTIC-2's cold-check-first rule** every day on the first segment's axis (S2).
  - **Not hosted at all:** the lick, phrase and piece add-ons, and classical Repertoire (S3).
  - **The ledger compares planned wall-clock minutes with effective seconds**, so a perfect follower builds debt (S4).
  - **The ±15 % promise already fails** in the writer's own output, and with more seeds (S5).
  - **The plan record's write rule is undefined** (S6).
  - **Four row defects:** restore detection, clock skew, the window and the start-minute width (S7).
  - **A3 cannot be met in a 2–3-minute segment** (S8).
  - **Early stops trip the 10 % skip gate** on the deficit-last axes (S9).
  - **The 1× correction latency is stated as fact,** but 8 weeks is a lower bound (S10).

---

## Round-2 issues: status

| # | Status | Note |
|---|---|---|
| S1 hosting | **Partly** | `shapeSegments` reproduces §4.3 and passes my 80 080-case sweep under my reading. The path-block semantics (new S1), the warm-up (S2) and the add-ons (S3) are new problems. |
| S2 target | Resolved | P = 0 on uncoverable days gives exactly 0 debt by construction (gatedDev 0.0000 in my 32-seed run). Caveats: S4, S6. |
| S3 decay, purity | Resolved | D ← λD + [session](P − C) with λ = 0.5^(1/10) halves in exactly 10 days; the 0.50 is an identity. The input list is complete for the formula as written. The unit mismatch (S4) and the normaliser edge cases (S6) remain. |
| S4 row | **Partly** | The merge is commutative, associative and idempotent. There are four defects (S7). |
| S5 basis | Resolved | `measure-v20` exists (package.json:32); SM v7 / H2 v20 cited correctly. |
| S6 sub-daily H2 | **Partly** | A1 / A2 / A5 written. The latency is a floor, not an estimate (S10). |
| S7 quotas | **Partly** | A3 is written but has no numbers and cannot be met in floor segments (S8). |
| S8 H block | Resolved | `per.H` ≤ 2, the `family` block, bass H1 and CH as non-rank all match SM v7 (SM:663, :676, :688), with C2 / C3 as SM v8 edits. |
| S9 skip gate | Resolved for "Something else" | A4 matches H2:228–231, :891. The early-stop case is open (S9). |

**Round-2 minor notes.**
- 1–12 and 14–24 are folded as Appendix B says.
- **13 (gender-free Hebrew) is only partly folded:** three new strings agree in gender (minor 15).
- **3 (any number due)** is true for the daily-from column but not for the "≤ 3 reviews due" column (minor 1).

---

## Re-run numbers

### The shaper

**Worked days (§4.3).** All 14 reproduce. My blocks equal da4's output (out.txt, section A) except:
- the 45 / 60 / 90 / 120 main chunks, where the overhead sits in a different chunk. Both are allowed; §3.1 says the first chunk, and da4 does that.
- drums 25, where my edge axis was Grooves (largest base) and the writer's was Coordination.

**Sweep.**
- 0 sum, minimum, hosting, path-lost or review-lost errors in 80 080 cases, **with path axes restricted to non-carrier axes** as da4 does (da4.test.ts:81 lists no Touch or Time for piano or guitar).
- With Touch or Time as the path axis: **538 cases with a 1-minute path block** (rule 3 minimum 2), plus collisions with the family block (S1).

**Maximum blocks** (§4.2 table vs found):

| T | Table | Found | Example |
|---|---|---|---|
| ≤ 20 | 4 | 5 | §4.3's own 20-minute row: rubato · review · path · keys · improv |
| 25–35 | 5 | 6 | piano 30, 1 due, family day: rubato · review · path · family · keys · improv |
| 45–60 | 6 | 7 | same at 45 |
| 90 | 8 | 9 | |
| 120 | 10 | 11 | guitar pop 120, path = Technique: three path blocks of 15 / 14 / 14 |
| 150–180 | — | 14 | over `LIMITS.maxBlocks` = 12 (workout2.ts:62) |

**Path absent in guide mode** (F before the path's +1 = 0):
- piano 20–25 with reviews, piano 25 with 9 due;
- guitar / bass / drums 20 with 1–3 due and 22 with 9;
- voice jazz 20 with ≥ 9.

### The ledger (da4 section C, 32 seeds, 4 decimals)

| Run | da4 (8 seeds, 2 decimals) | 32 seeds |
|---|---|---|
| Piano 30, under | st 0.15, **s15 = 27** | **0.1535**, s15 = 27 |
| Guitar 25, over | 0.14 | **0.1756**, s15 = 33 |
| Ear 20, over | 0.12 | **0.1521**, s15 = 24 |
| Binge s20 (piano / guitar / ear) | 11 / 11 / 12 | 11 / 11 / 12 (holds) |
| Gated deviation | 0.00 | 0.0000 |
| Piano 10 × 3 at 1×, gated: min weekly count | 0 (out.txt) | — |

s15 = 27 at 8 seeds already means some day ≥ 28 was above 0.15: the printed "0.15" is rounded down.

### The cover row

| | Text | jsonb (estimated) |
|---|---|---|
| da4's row, 3 devices | 10 533 | ≈ 11 080 |
| Realistic fields, 5 weeks, 3 devices | 11 077 | ≈ 11 650 |
| Realistic fields, **6 weeks** (needed for 35 days), 3 devices | 13 277 | ≈ 13 950 |

- "Realistic fields" means: 4 header fields; 2-character T and planned values at 120 min; a 3-character start minute; the `dv` table.
- All sizes are under the 24 KB / 32 KB caps.
- The 6-week row is over DA-SYNC-2's own 12 KB bound.

---

## Substantive issues

### S1. The path block is not an axis host; path steps on Touch, Time and Improvisation are undefined

- **Where:** §4.2 rule 3 (line 263), rule 4 (264), rule 9 (269); §3.6 (232); §0 S1 (35); §4.3 (305–312); DA-SHAPE-2 / -3 (881–882).
- **Problems.**
  - (a) **What the path block actually runs.** §4 counts the whole path-axis segment as hosted by the path block. Examples: path 8 [Solo 8] at 90, and in my sweep 41 min of path blocks when the path step is Technique at 120.
    - The path block runs the current unit's open steps **of any area, in order**, and "never works ahead" (workout2.ts:971, :981–997). Steps are 1.5–2 min (STEP_MIN / CHECK_MIN, :64–65).
    - So after the first step, its minutes go to other axes' steps, or to free play once the unit's open steps run out.
    - Hosted ≠ allocated in the real run, and DA-FILL-1 ("every segment feeds") cannot hold for the path axis.
  - (b) **Touch and Time steps are path steps.** Every catalog family is one (path.ts:854–860), including `control`, `k-pedal`, `k-rhythm` (:769, :790) and `k-odd`.
    - `axisOfStep` maps them to Touch / Time, which have no floor (§3.4).
    - "floor + 1" gives a 1-minute path block, under rule 3's minimum of 2.
    - On a family day, path = Time collides with rule 5.
    - A `control` step for a mic learner sits on a non-coverable axis.
    - da4 never sees any of this: its piano and guitar courses have no Touch or Time axes (da4.test.ts:81–83).
  - (c) **Path on Improvisation (piano / guitar / bass) or Grooves (drums).** Rule 3 and rule 4 both claim the segment, and the spec gives no precedence.
    - da4 lets the path win (da4.test.ts:129–135). The improv / grooves block then vanishes on those days, along with K5's band chorus.
    - §0's "improv and Grooves blocks are kept on every 28-day run day" is measured as "some block holds an improv segment" (da4.test.ts:294), not as a block.
  - (d) The game axis can equal the path axis (rule 6 vs rule 3): same collision.
- **Fix.**
  - Make the path block exactly the step's time: ⌈STEP_MIN⌉ = 2, or CHECK_MIN rounded = 2, plus the +1. Charge it to `axisOfStep(step)` of the step that runs.
  - The rest of the path axis's segment goes to its normal host (keys, improv, game).
  - For a Touch / Time step: path block = 2 min charged to Touch / Time, from F. On a family day the step runs inside the family block. A non-coverable step (Touch on the mic) waits, and the next open step fits.
  - State the precedence: path block (2–3 min) first, then improv / grooves / game for the rest of the segment.
  - Add Touch and Time path axes and every `WORKOUT_GAMES` axis to DA-SHAPE-2. Change DA-SHAPE-3 to assert the improv **block**.

### S2. The warm-up warms the first segment's due cold checks (HOLISTIC-2 cold-check-first)

- **Where:** §4.2 rule 1 (line 261); §7 "Offered checks" (421); §4.3 (every piano row warms Harmony).
- **Problem.**
  - H2 requires every planner to play the cell's cold check before any other sounding take of that cell (H2:138). Coldness is per item, cell **and exercise in any key**, ≥ 1 h (H2:128).
  - A due check whose exercise sounded in the last hour is "not offered" and waits (H2:139). A cell sounded before its due check is a warm-first skip, always a miss (H15, H2:47, :189, :226).
  - Rule 1 plays "the rubato start of the first segment" before the review block and before that segment's due checks. The first segment is fixed by course order: on piano it is Harmony every day unless the path is Harmony.
  - So, every day, either Harmony's due checks are postponed for the session (H2:139), or they become warm-first misses. The review block's FSRS probes on that axis are hit the same way.
- **Fix.**
  - Choose the warm-up material from an exercise with no due cold check, FSRS probe or guard probe today. Fall back to the next segment, then to no warm-up.
  - Rotate the first segment across days rather than fixing it by course order. Name the order per course: piano Harmony → Comping → Solo; drums Coordination → Fills (state whether Rudiments counts as "Technique"); voice Range → Pitch.
  - Add a test: no due check is warmed by the warm-up, over 28 days on every course.
  - Voice is fine: H2:142 wants 2–3 min of warm-up before a voice cold check.

### S3. Add-ons and Repertoire have no host

- **Where:** §4.2 rule 10 (line 270); §3.3 classical rows (166, 170, 177) and the Repertoire note (181); Q9 (918).
- **Problems.**
  - (a) **Add-ons.**
    - `withLicks` and the piece review run **after** the shaper (workout2.ts:234–275). They take 2–3 min from the review block, else from the **largest** block: keys, or now a path / improv block.
    - That changes hosted minutes after DA-SHAPE-2's check.
    - §4.2 has no rule for licks, Encore phrases, `piecesDue` or `repDue`. Q9's "from F ≥ 3, wait ≤ 2 days" is in no rule and no harness (no "lick" in da4.test.ts).
  - (b) **Classical Repertoire.**
    - The base tables give Repertoire 25 % (piano), 15 % (guitar) and 6 % (voice). Rule 10 runs it only from F ≥ 4 at ≥ 60 min, and §3.2's weights are "over the axes in today's plan", which excludes it.
    - So below 60 the share is unallocated, and a classical learner loses today's repertoire block (`improvMode` → 'repertoire', workout2.ts:425, :466).
    - My classical piano 30: rubato · path · keys 22, with no repertoire at all. That is a regression.
- **Fix.**
  - Make add-ons non-axis lines with a rule: a 2–3-min line taken from F (when F ≥ 3), placed after the review, and counted in Σ = T. Never taken from a hosted segment.
  - Add licks / pieces due to the sweep and the 28-day runs, with the ≤ 2-day wait checked.
  - For classical, either give Repertoire a host (the improv slot in `repertoire` mode, sized from its base share of F, feeding Time as §3.3 says), or drop it from the tables and say that classical repertoire moves to the Piece coach.

### S4. The ledger compares planned wall-clock minutes with effective seconds

- **Where:** §9.1 (lines 444–448), §9.2 (454–456), §9.3 (484), §11.2 plan-record encoding (793–795).
- **Problem.**
  - P = credit(planned **minutes**). C = credit(e), where e = Σ min(the take's **active** seconds, 2 × cost) over **fed** takes.
  - Briefs, count-ins, listening, reading the page and started-but-unfed segments are not in e. So e < planned minutes for a perfect follower, by a different fraction per axis: Ear answers cost 15 s, channel items 60 s, content takes 42 s.
  - With efficiencies of 0.6–0.9 across axes (mean 0.75), a follower's credited share is off by e_a / ē − 1 ≈ −20 % … +20 %.
  - The low-efficiency axes build debt for ever: their factor rises toward 1.5, and the zoom-out says "less By ear than planned" every week.
  - "A follower has D ≡ 0" (§9.3) holds only because the harness sets practised effective minutes = planned minutes (da4.test.ts:389, :408).
- **Fix.** Put both sides in the same unit.
  - Recommended: the plan record stores **expected effective seconds** per axis, from the segment's planned takes × min(take length, 2 × cost). The row already has the field ("planned credited eff / 10 s").
  - Or: count C as the segment's wall minutes when the segment is fed.
  - Then add a harness case with per-axis efficiencies 0.6–0.9: a follower's |balance| ≤ 0.05.

### S5. The ±15 % promise does not hold; the 1× count fails for gated axes

- **Where:** §1 (line 63), §9.8 (533, 556–560), DA-LED-1 (888), Q14 (923), §9.8 gated note (553).
- **Problems.**
  - Piano 30 "under" already exceeds 0.15 in da4's own output: st prints 0.15, but s15 = 27, which requires a day ≥ 28 above 0.15. With 4 decimals it is 0.1535.
  - With 32 seeds: guitar 25 over **0.1756**, Ear 20 over **0.1521**.
  - At 1× (piano 10 × 3), the gated axis had a **0** week (out.txt). That contradicts "the count promise holds on the days the axis is available".
- **Fix.**
  - Promise ±20 % steady, which holds at 32 seeds, with ±15 % as the median-seed target.
  - Or tune and re-measure with ≥ 32 seeds, printing 3 decimals and keeping a margin.
  - For gated axes at 1×, either let rotation priority favour an axis on its available days, or say "at least once in two weeks" for gated axes.

### S6. The plan record's write rule and the normaliser are undefined

- **Where:** §9.2 (lines 454–458, 472), §9.5 (505–507), §9.6 (513–519), §7 Re-entry (420) and Focus (418), §11.2 merge (802).
- **Problems.**
  - (a) **When is the plan record written,** and what is "[session that day]"? It could be opening Today, pressing Start, the first fed take, or ≥ 10 active minutes. The answer decides most of §9.5:
    - On a focus-only, "Something else", teacher-only or template day, is P the zero-deficit plan (the other axes take debt) or empty (surplus only)?
    - On the re-entry day, is P the re-entry plan or the zero-deficit plan?
    - With two sessions in a day, does the evening session replan?
    - Can a Start tapped and abandoned after 10 s write a record that then wins "earliest start"?
  - (b) **Two devices.** "Earliest start wins" takes one device's coverable set for the whole day. A MIDI laptop's record makes Touch owed in the phone's (mic) session later that day.
  - (c) **Division by zero.** N(a) = credit(normal) × planned days per week is 0 for an axis with no planned day this week (not coverable all week, or a 1× rotation). r = D / 0 is undefined; da4 uses max(1, …) silently (da4.test.ts:367).
  - (d) **N from the current settings rescales history.** A daily → 1× change divides N by about 10–20 and multiplies every residual r by the same factor the next day. §9.6's "a pace change changes future records only" is not true of r.
- **Fix.**
  - Define the write: the record is written with the **first fed take** of the day, from the plan then shown; focus, "Something else" and template days write the zero-deficit plan; re-entry writes the re-entry plan.
  - Define "session that day" = ≥ 1 fed take.
  - Union the coverable sets when a second device's session adds an input, or accept the case and say so.
  - Set N(a) = the trailing 4-week mean of P(a) per week from the records, floored at one floor's credit. That makes the ledger independent of the current settings, and it drops "pace, length, tilt" from the input list.

### S7. The cover row: restore detection, clock skew, the window and the start-minute width

- **Where:** §11.2 (lines 781–817), DA-SYNC-1 / -2 (896–897).
- **Problems.**
  - (a) **Restore detection is unsound.**
    - A restored or cloned copy of local storage carries the **same** `installAt` as the original. "Own id with a different `installAt`" therefore never fires for the case it targets.
    - Two live clones both keep the id, and max-merge loses one device's counts.
    - Separately, two tabs of the PWA on one device are two writers of one grow-only cell, unless each write is recomputed from the persisted local log.
  - (b) **Clock skew.**
    - A device whose clock is ≥ 5 weeks ahead writes a future week. Because the trim is inside the merge, every device then permanently drops all real weeks.
    - Stale pushes are safe; future pushes are not.
  - (c) **The window.**
    - Keeping weeks > newest − 5 holds 5 buckets. On a Monday the 35-day window reaches into Tuesday of week n − 5, so up to 6 days of the window are always missing.
    - Six buckets fix it, but measure 13.3 KB text / ≈ 14.0 KB jsonb at 3 devices in the heavy case: over DA-SYNC-2's 12 KB, though under the 24 KB cap.
  - (d) **Start-minute width.**
    - "Fixed width" is not given, and da4 uses 2 base-36 characters (da4.test.ts:489), which hold only 0–1295.
    - Any start after 21:35 becomes 3 characters and sorts **first**: '104' < 'bo'. An evening record then beats the morning one.
  - (e) `dv` is never trimmed: one entry per install, for ever.
  - (f) The size test omits `dv` and uses 3 header fields where the spec has 4, with 1-character values.
- **Fix.**
  - Detect a foreign writer when the pulled cell for the own id exceeds the device's own counter for that day: take a new id and re-push.
  - Derive cells from the persisted local take log keyed by take id (multi-tab safe).
  - Ignore buckets more than 1 week ahead of the merging device's today (or the server time).
  - Keep 6 weeks and set DA-SYNC-2 to ≤ 16 KB **measured as `pg_column_size`** of the jsonb.
  - Use 3 base-36 characters for the start minute.
  - Drop `dv` entries with no cells in kept weeks.

### S8. A3's in-segment quotas do not fit floor-sized segments, and the quotas have no numbers

- **Where:** Appendix D A3 (line 992), A2 (991), §11.1 `minTakes` (766–767), §4.2 rule 2 (262).
- **Problems.**
  - (a) **Capacity.** A 2-minute By ear / Sight-reading segment holds 1–2 takes, and a 3-minute content floor holds 2–4. A3 puts all of these inside each segment:
    - due checks and FSRS probes;
    - a confirmation slot;
    - "at least one new item per segment in guide mode";
    - strengthen;
    - A2's guard-reserve slot.

    There is no precedence and no "when it does not fit".
  - (b) **No numbers.** "The workout2 shares stay as quotas across the day's segments" gives none.
    - `shapeSegments` makes "new" = the path block (4 of 30 min = 13 %) and "review" = `reviewMinutes`, which is 0 with nothing due.
    - H2 refers to SHARES 0.22 / 0.48 / 0.30 and DAY_SHARES.path 0.2 (workout2.ts:163, :422; H2:587). Today, Ear from 30 keeps a review block even with 0 due (workout2.ts:412); v3 drops it.
    - So A3 keeps the quotas in name only.
- **Fix.**
  - State the precedence inside a segment: due checks → guard reserve → new item (only from 3 takes up) → confirmation (≤ 1 a session per area) → strengthen.
  - State the day-level quota numbers that replace SHARES, or declare SHARES retired for allocated plans, as an A3 amendment that v20 re-measures (A5).

### S9. An early stop puts the deficit-last axes above the 10 % skip gate

- **Where:** §9.4 segment order (line 494), §9.5 "Ends early" (506), §7 Offered checks (421), Appendix D A4 (993), DA-MEAS-1 (902).
- **Problem.**
  - Planned due checks are "offered" whether or not the area is opened (H2:228). Unplayed ones count against the 10 % skip share and become misses above it (H2:229–231, H19).
  - Deficit-first order puts the same surplus axes last every day. The §9.8 "under" learner (stops at 60 % on 30 % of days) therefore leaves those axes' due checks unplayed on about 30 % of days: three times the gate.
  - That is not a "Something else" case, so A4 does not cover it. It turns the ledger's balance promise into placement misses on exactly the axes the learner was ahead on.
- **Fix.** Any of:
  - (i) front-load: all of today's due checks of planned axes run in the review block or in the first third of the session (the plan already does this for reviews);
  - (ii) an A6 amendment: a due check in a segment the session never reached is "not offered" when the session stopped before it, keeping the H19 gate for areas skipped while the session went on;
  - (iii) keep H2 as is and say so in §9.5, with the miss notice.

  In every case, add early stoppers to DA-MEAS-1.

### S10. The sub-daily N1L latency is a floor, stated as an estimate

- **Where:** §5.3 (lines 369–375), §10.2 "Why?" (675), Appendix D A1 (990).
- **Problem.**
  - N1L needs ≥ 24 cold attempts **and** ≥ 8 offered days (H2:106). The attempts are the first cold take of the day per cell at `placedTier`.
  - A 3-minute floor segment with 2–4 takes touches about 1–2 cells, so 24 attempts take about 12–24 offered days. That is **12–24 weeks at 1×** and 4–8 weeks at 3×, not "~8 weeks" and "~3 weeks". Those figures are only the day floor.
  - The Hebrew and English "Why?" copy states the floor as fact.
  - Is it acceptable? An over-placed learner on 1× then works at too high a tier for 3–6 months. That is a product cost the owner should decide, not a footnote.
- **Fix.**
  - Until DA-MEAS-1 measures it, the copy should say "at least 8 weeks" / "לפחות 8 שבועות".
  - Put an owner question: at sub-daily paces, require ≥ 24 attempts on ≥ 4 offered days (which needs the v20 noise check), or plan 2 cells at `placedTier` per segment for an area with an open N1L count.

---

## Minor notes

1. **§5.1 "≤ 3 reviews due" column** (lines 324–330).
   - Ear 15 does not fit: 12 + 2 + 2 (review) = 16 > 15 even without the path. That contradicts §6 Ear 15 = 6 / 4.
   - Guitar, bass and drums 20 fit every axis but have no path block on review days (F before the +1 = 0).
   - Say "every skill daily; the path step waits on review days", or use 21.
2. **Rule 3 "F ≥ 1"** uses F before the +1, but §3.1 defines F after it. Write "F (§3.1) ≥ 0", as da4 does (da4.test.ts:100–103).
3. **edgeMin rounding** is unstated. The 45-minute worked day needs round(4.5) = 5; da4 rounds both terms (:106).
4. **Rule 4's "≥ 4"**: say whether it is counted before or after the warm-up carve.
   - Drums 30, path = Coordination: the warm-up falls on Grooves in course order, and the Grooves block is lost.
   - da4 picks Rudiments instead (:125).
   - See S2 for naming the first segment.
5. **Maximum-blocks table** (lines 278–280): see the re-run table. Family days add a block, §4.3's own 20-minute row has 5, and 150–180 min reaches 14 > `LIMITS.maxBlocks` 12.
6. **Rule 5 (`family`)** leaves four points open:
   - which 2 days;
   - F in §3.1 already excludes the family block, so "4 min from F" subtracts it twice;
   - when F < 4 on every practice day, the owed dose has no carry rule;
   - Touch's "2 doses a week from T3" (§3.4, line 213) has no minutes source at all.
7. **Rule 6 map** (line 266).
   - Ear jazz games are unmapped: rush-voicing, reharm, holdnote, thirdjump, whichpair, mirror (workout2.ts:143).
   - Voice's `rush-interval` maps to Melody, which is not a voice axis.
   - da4 pins one day's game (`'2026-11-30'`, da4.test.ts:138), so rule 6 is barely exercised.
8. **The slipping-items warm-up** (2 min from 15 min, workout2.ts:451) disappears without mention.
9. **§0 line 35**: "improv and Grooves blocks kept on every 28-day run day" → "Improvisation minutes hosted" (S1c).
10. **Ear has no warm-up** in da4 (:126). Rule 1 should say so.
11. **dayZone scope.**
    - Is the canonical day app-wide: streaks, H2's offered days and 30-day skip share, SM's "≥ 3 days", `workoutGame`'s day (workout2.ts:156)?
    - If not, the plan and the H2 counters disagree near midnight.
    - The Monday week start is a product choice for a global app (Sunday in Israel and the US). Add it to Q16.
12. **dayZone change westward** creates buckets dated after the new "today". Say the ledger runs to max(today, newest record) or folds them into today.
13. **DA-ZERO-1 vs "{T} min of practice"** (line 714): a few seconds of activity renders "0 min". Floor at 1, or use the no-number line.
14. **Plan record on the re-entry day** (§7, line 420): which record it writes (see S6).
15. **Hebrew agreement** (round-2 minor 13). These three verbs agree with an English subject in `<bdi>`:
    - "Touch נמדד רק ב־MIDI" (line 638);
    - "{axis} · ייפתח בהמשך" (640);
    - "{axis} · לא נמדד בקלט הזה" (641).

    Use "Touch: מדידה רק ב־MIDI", "{axis} · בהמשך הדרך" and "{axis} · אין מדידה בקלט הזה".
16. **he / en completeness.**
    - §10.6's skill-map and AreaProgress lines are English only: "This week: {k} of {t} · in today's plan, {n} min", "next on {weekday}", "Next to work on".
    - No strings exist for the dayZone row in Settings (Q16) or its explanation, for "{feeder words}" (lines 640, 707), or for the weekday names.
17. **Height budget** (lines 600–603). The sum is right: 446 + 120 = 566.
    - It omits today's focus row (plan / areas / modes / key / exercise sheets, Workout.tsx:410–431). §7 keeps focus sessions, but §10.1 does not say where the row goes.
    - Several status lines are 50–75 characters, which is 2 lines at 288 px.
    - With both, about 630 ≤ 720: still fine, but state it.
18. **Citation.** §7 line 421 cites "due checks run at the front of each segment (H2:891)". H2:891 is the 10 % notice; the rule is H2:138.
19. **Magill & Hall 1990** is verifiable (*Hum. Mov. Sci.* 9:241–289). The other §2 corrections match round 2's verified details: Wiseheart PLOS ONE 12(8):e0182986 with the 5-min test; Simmons 59(4):357–368 and its doi; Cash 57(3):252–266; Platz as a meta-analysis; Zhukov unverified; CML reworded; Evans' structure caveat.
20. **DA-LED-4's "within ±15 % ≤ 3 days after re-entry"** is partly true by construction. The 14-day trailing window contains mostly post-lapse days. Measure r, not the share, after re-entry.
21. **The cap's "normal minutes"** (§3.2 line 135) and N's "normal segment" are not defined. The harness uses a 14-day mean of zero-deficit plans.
22. **§3.4 K2** ("fits in the floor for takes ≤ 45 s") vs A3's in-segment quotas (S8): the lens take competes for the same 3 minutes.

---

## Owner questions: reviewer's view

| # | Spec recommendation | View |
|---|---|---|
| Q1 | Every skill daily at 30; daily covers the path step | **Agree on axes.** "Daily path progress" holds only at the preset length, and only once the path block is the step's own 2–3 min (S1). At the "≤ 3 due" lengths the path waits on review days (minor 1). |
| Q2 | 10 active minutes, summed across devices | Agree. Needs the multi-writer fix (S7a). |
| Q3 | 3 / 2 / 1 labels with "Why?" | Agree. "Why?" must say "at least 8 weeks" (S10). |
| Q4 | Floors 3 / 2 / 2; `minTakes` 2 for long takes | Agree, but A3 cannot fit in them as written (S8). |
| Q5 | Edge share | Agree. State the rounding (minor 3). |
| Q6 | Tilt | Agree. |
| Q7 | Channel promises after GEN-1–3 | Agree. |
| Q8 | Sight and ear daily, given supply | Agree. |
| Q9 | Add-ons from F ≥ 3, wait ≤ 2 days | **Not yet supported:** no rule, no harness, and `withLicks` still takes from the largest block (S3). |
| Q10 | Base tables as starting values | Agree, except that the classical Repertoire share has no host (S3b). |
| Q11 | Approach licks from F ≥ 3, ≥ 1× a week | Agree. |
| Q12 | H = 10, ±0.10, 0.5–1.5, cap 1.5×, deficit-first, 42 / 60 / 15 s | Agree with the constants. The cost constants must not be compared with wall minutes (S4). Deficit-first needs S9's answer. |
| Q13 | Diminishing returns, ledger and Keep going only | Agree. |
| Q14 | ±15 % steady | **Change to ±20 %,** or re-tune with ≥ 32 seeds (S5). Keep "±20 % ≤ 12 days after a binge": it holds at 32 seeds. |
| Q15 | Ship after phase 0 | Agree. |
| Q16 | Day zone at sign-up, changeable | Agree. Also decide: app-wide (streaks, H2 counters) or plan-only; the Monday vs Sunday week start; and the behaviour on a westward change (minors 11, 12). |

**Next round should see:**
- path block = the step's own 2–3 min, charged by `axisOfStep`, with Touch / Time / Improvisation path steps and every game axis in DA-SHAPE-2;
- a warm-up that never sounds an exercise with a due cold check;
- hosted add-ons and classical Repertoire;
- the ledger in one unit, with an efficiency-spread harness case;
- a promise that holds at 32 seeds;
- the plan-record write rule and a settings-free N;
- the four row fixes, sized as `pg_column_size`;
- A3 precedence and numbers;
- an answer for early stops against the skip gate;
- the latency copy as a floor.
