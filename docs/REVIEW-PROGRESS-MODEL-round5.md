# Review: SPEC-PROGRESS-MODEL v5, round 5

**Reviewer.** Independent. I read the spec cold on `aa7e62fb` (HEAD is now `7846a1bc`, a TV review). No `src/`, `supabase/` or `public/i18n` file has changed since `25776371`, the HEAD that Appendix S was run on. I reviewed the other specs at their committed versions: DA v9 (`afdb6cb3`), TV v12 (`c1645a1e`), BADGES v3 (`ce6091ba`), SM v7 and H2 v20. The working-tree edits of SPEC-BADGES and SPEC-TEACHER-VIEW (TV v13 in progress) were not reviewed.

**Method.**
- **Scans.** I wrote my own literal scanner (scratchpad `r5rev/scan.py`, `scan2.py`, `diff.py`).
  - It reads strings and JSX text in `src/**/*.{ts,tsx}`, skipping tests, `measure/sim`, `dev/` and `version.ts`, and replacing interpolations with "⟨x⟩".
  - It runs every G7 and G4 pattern exactly as §9 writes it, plus the grade, metal, master, rank, rating, band, almost, tier, "Lv" and degree classes.
  - Every hit was diffed against every `file:line` the spec cites.
  - I also scanned all 8 catalogues and the prototype, and grepped the Hebrew סבב by sense.
- **Simulation.**
  - `r5rev/sim.py`: an exact port of gate7.py with a faster Beta tail (continued fraction), 8 processes.
  - 40 000 learners for the gate cell, 10 000–20 000 for the sensitivity cells.
  - It adds a days-per-week switch, a 360-day horizon (`sim365.py`) and a "quit when ahead" policy.
  - The SPRT per-round rates were re-run at 40 000 runs per cell.
- **Code reads** for R7: `itemIdOf` (generate.ts:395), `patternIdOf` (channelPlan.ts:58), and the generators' `rng` seeds.

**Verdict: NOT CLEAN.** There are 6 blockers.
- **The leftover inventory for `src` is complete at `file:line` level.** Every level, stage, round, step and pp–ff hit my scan finds is cited, apart from code fragments. The prototype is clean. A-PM-1 … A-PM-8 match SPEC-BADGES v3 word for word.
- **The two-choice gate cell settles at 9.3 %, under 10 %.** But the fallback the spec names (weight 0.125) makes it worse, and the cumulative gate fails for anyone who practises more than 3 days a week.
- A new loophole: the 7-day truncation rule.
- R7's shape key is wrong for most by-ear and reading generators.
- Hebrew סבב still means "game round" in at least 10 strings.
- Three guards have false negatives on the spec's own targets.
- DA v9 still states the void-abandonment and F-funding rules that PM v5 withdraws.

---

## Blockers (ranked)

### R1. The cumulative false-promotion gate holds only at 3 days a week, and the named fallback (two-choice weight 0.125) makes it worse

**The cell you asked about is settled.** At 40 000 learners per cell, 3 days a week, q 0.5, with α-halving:

| Mix, trials a day | none | quits losing | random calls |
|---|---|---|---|
| two-choice-heavy, 5 | 5.41 % | 4.44 % | 4.47 % |
| two-choice-heavy, 10 | 7.75 % | 6.40 % | 6.43 % |
| two-choice-heavy, 20 | **9.32 % ± 0.28** | 7.93 % | 7.93 % |

The 95 % interval of the critical cell is 9.04–9.60 %. It is under 10 %, but by 0.7 points. The spec's "9.5 % ± 1.2" is consistent with it.

**The fallback the spec names fails.** At the same critical cell (40 000 learners):

| Two-choice weight | P(promoted) | P(ever ready) |
|---|---|---|
| 0.25 (v5) | 9.32 % ± 0.28 | 0.857 |
| **0.125 (§3.3 fallback)** | **10.26 % ± 0.30** | 0.907 |
| 0 (excluded from readiness) | **5.54 % ± 0.22** | 0.558 |

**Why a lower weight makes it worse.** `n_eff` comes from the weighted *raw* count, which keeps growing with practice. p̂, however, is a recency-weighted mean with only about 29 effective trials (Kish, half-life 10).
- Down-weighting half the trials leaves `n_eff` almost unchanged: it is driven by trials per day and `deff`.
- But it shrinks p̂'s effective sample. The variance factor per pair of trials rises from 0.297 to 0.339.
- So p̂ spikes over 0.65 more often while the posterior stays just as tight.

**The gate is not robust to practice volume and frequency.** These are all at q 0.5, never quitting, α₁ 0.08 with halving. None of these cells is in the gate, which fixes 3 days a week and ≤ 20 trials:

| Schedule | Mix (two-choice weight) | P(promoted, 90 days) |
|---|---|---|
| 3 days/week, 30 / 40 a day | two-choice (0.25) | 10.06 % / 10.45 % |
| 3 days/week, 30 / 40 a day | two-choice (0.125) | 11.13 % / 11.21 % |
| 3 days/week, 20 / 30 / 40 a day | pure | 6.5 / 7.1 / 7.5 % |
| **5 days/week, 20 a day** | **pure** | **10.78 %** |
| 5 days/week, 20 a day | two-choice (0.25 / 0.125) | 13.26 % / 14.07 % |
| **7 days/week, 10 a day** | **pure** | **11.13 %** |
| 7 days/week, 20 a day | pure | 12.72 % |
| 7 days/week, 10 / 20 a day | two-choice excluded | 9.18 % / 11.57 % |
| 7 days/week, 20 a day | two-choice (0.25) | 15.19 % |
| 3 days/week, **360 days**, 10 / 20 a day | pure / two-choice (90-day retry window) | **20.5–27.9 %** |
| 3 days/week, 360 days, 10 / 20 a day | pure / two-choice (lifetime retry count) | 15.1–18.5 % |

- This app is a daily habit loop (streaks, DA's daily plan). A learner who does Ear on 5–7 days a week is the target user, not an outlier.
- Every extra practice day is another readiness check and, after each cooldown, another round.
- The 90-day retry window resets α_k, so over a year a q 0.5 learner is promoted about 1 time in 5.

**Fix.**
1. **Exclude two-choice trials from readiness** (weight 0), as the brief's second option says. Strike the 0.125 fallback from §3.3, because it fails.
2. **Add 5 and 7 days a week to the cumulative gate** (they are the normal case). Report a 180-day or 360-day horizon too.
3. **Make the retry count lifetime per (area, tier)** (no 90-day reset). Over a year that brings 20.5–27.9 % down to 15.1–18.5 %. That is still well over 10 %, so the owner should see a one-year figure, or the spec should adopt a tighter long-run rule, such as a fixed cap on rounds per tier or a growing cooldown.
4. **Raise α₁ to 0.05**, which §3.3 already names as the general fallback, together with fix 1. Measured (two-choice excluded, α₁ 0.05, halving, 10 000 learners):

   | Schedule, 20 a day | pure | two-choice mix |
   |---|---|---|
   | 5 days/week | 6.26 % | 5.44 % |
   | 7 days/week | 8.48 % | 7.57 % |

   The q 0.75 time gate still holds: P(promoted) 91.4–99.9 %, median day 5–14 at 7 days/week. The worst cell, 3 days/week at 5 a day with the two-choice mix, has a median of **28 days**, against the ≤ 30 gate.
   - An alternative that addresses the cause: cap `n_eff` at the recency weights' effective size, (Σr)² / Σr² over the window (≈ 29).
5. Put the full v5 matrix plus the 5- and 7-day rows into `measure/ear-gate.py`'s gate.

### R2. A round open for more than 7 days is decided by the truncation rule "on what it has", so quitting while ahead and staying away a week is a pass

**Rule** (§3.3, Abandoned): "A round open for more than 7 days is decided by the truncation rule on what it has."
- The truncation rule passes at LLR ≥ ½ · ln((1 − β)/α) = 1.12 (α 0.08).
- It has **no 10-item minimum** here. On 4-choice items, five right answers in a row (LLR 1.31) already clear it.
- At q 0.5 that happens with P(5 right first) ≈ 9.5 %. A random walk reaches +1.12 before the fail side far more often than that.

**Simulation** ("ahead" policy). The learner leaves as soon as LLR ≥ ½ · ln((1 − β)/α) on a first (not resumed) round, then does no Ear session for more than 7 days. 20 000 learners, 3 days a week, q 0.5:

| Trials a day | pure | two-choice-heavy |
|---|---|---|
| 5 | 11.0 % | 14.7 % |
| 10 | 15.5 % | **22.0 %** |

- No bad intent is needed. An honest learner interrupted early while ahead, who then takes a week off Ear, is promoted on 5–9 items.
- gate7 never exercises this path: its resumed rounds always come back 2 days later.

**Fix.**
- A round open for more than 7 days is **closed without a pass**. It counts as a round for α_k. It counts as a fail (cooldown) if LLR < 0, otherwise it is simply re-offered as a new round.
- Or apply the truncation rule only at ≥ 10 answered items with the full pass bound.
- Add the "ahead and away" policy to the harness and to G8-i ("a round left at LLR 1.2 after 5 items and reopened 8 days later does not pass").

### R3. R7's shape key (`patternIdOf`, the item id without its key) treats new material as known for most by-ear and reading generators

**The premise of §3A.1** is that every pool item is fixed material, so dropping the key leaves the shape. That holds for transposed generators. It is false for generators whose material is **seeded by the key**:
- `genKeysEar` (generate.ts:3581): `rng(\`k-ear:${s.kind}:${key}:${op}\`)`. Each key of `k-ear` levels 1–9 is a **different random melody**, not a transposition.
- The same holds for:
  - `g-ear` (guitarEar.ts:114, :150) and `b-ear` (bassEar.ts:66);
  - `b-read` (bass.ts:1849, :2329), `b-posread` (bass.ts:2518), `b-time` synco16 (bass.ts:754);
  - and 15 more generators (`grep -rn "rng(\`" src/engine/drills`).
- AUDIT-FRESH-ITEMS itself separates the "G-item, transposed" rows (AF:16, :43–45, e.g. `k-ear` 10–11) from the per-key-random rest. Its `enum.test.ts` fingerprints the **notes** ("Shape", relative to the lowest note), not the id.

**Consequences.**
- **Row 2 credit collapses.** `k-ear` T3 has 3 shape keys (`intervals` options 0–2 over keys [0, 5, 7]). So a pianist can earn at most 3 fresh row-2 trials at T3 in a lifetime, instead of 9 distinct melodies.
  - G8-g's fixture ("≥ 20 fresh `k-ear` trials on ≥ 3 days at T3") cannot occur with real items.
  - The P11 seeded round from by-ear playing is practically unreachable.
- **Row 4** (`b-read`, `b-posread`) decays the same way.
- **G8-c** asserts "a transposed repeat → `ear-known`". For `k-ear` 1–9 a new key is not a transposed repeat.
- **Row 6 activation is left to an "E0 scan"** with no definition of "distinct patterns".
  - From the code: `d-time` 1–9 and `b-time` 4–7 vary the click, not the played rhythm.
  - `k-rhythm` varies the rhythm.
  - So under a played-rhythm criterion row 6 activates for `k-rhythm` (and part of `b-time`), not for `d-time`. The spec does not say which criterion applies.

**Fix.**
- Define the shape key as **AF's "Shape" fingerprint of the generated notes**: pitches relative to the lowest note, plus onsets, computed from `drill.notes` at take time. It needs no seed and no generator change.
  - Transposed items collapse.
  - Key-seeded random items stay distinct.
  - Row 6 activation becomes per item: an onset fingerprint never seen is `time-fresh`.
- If that is too heavy, add a per-generator `materialKey: 'pattern' | 'item'`, listed for every family, with `k-ear` 1–9, `g-ear`, `b-ear`, `b-read`, `b-posread` = `item`.
- Rewrite G8-c (both cases), G8-g (fixture from real ids) and G8-k (state the criterion).

### R4. Hebrew סבב still means "game round" (and "rotation") in at least 10 unclassified strings, so he ships with two Round words

**The claim.** D1, §2.1 and S.3 say Hebrew Round = סיבוב, that "סבב (a chorus) is not a progress word and is not scanned", and that the 104 he סבב hits are the jazz chorus.

**The facts.** A grep for סבב on lines whose en side does not say "chorus" gives:

| Site | he | en | Sense |
|---|---|---|---|
| i18n/gamesText.ts:15 | זוכה בסבב | wins the round | Round |
| engine/rudimentRush.ts:227 | הסבב הבא מהיר יותר | Faster next round | Round |
| ui/Arcade.tsx:648 | בכל סבב | each round (Time Lock) | Round |
| ui/BhInTime.tsx:77 | סבב חדש | New run | Round |
| ui/BhInTime.tsx:96 | סבב תרגול | Practice run (S.1 cites :96 only for רמה) | Round |
| ui/DrumGame.tsx:36, :42 | סבבים שעברו; כשהסבב מאפשר | rounds passed; where the round allows | Round |
| ui/ImprovStudio.tsx:75, :76 | שלושה סבבים | Three rounds (trading) | Round |
| ui/ImprovStudio.tsx:80 | `round: 'סבב'` | the he twin of :68 (S.3 lists only :68) | Round |
| ui/ImprovStudio.tsx:71; engine/aiTilt.ts:104 | סבב סולמות | scale rotation | rotation |
| engine/badges.ts:1166 | סבב מלא | Full Rotation | rotation |
| engine/drills/dimColours.ts:212, :296 | הסבב המלא | the whole run | run |
| ui/Community.tsx:564 | הסבב החברתי | social round (feature) | feature name |

- After phase 5, the games converted through `roundLabel` say סיבוב, while these keep סבב.
- So one sense has two words, and סבב carries chorus, round, rotation and run.
- G7 never scans סבב, and G9.5 checks סבב / סיבוב only for a Stage. So no guard sees this.

**Fix.**
- Classify every סבב line in S.3:
  - chorus → AL by text;
  - Round → סיבוב through `roundLabel` / `roundOf`, including the un-numbered "next round", "each round", "rounds passed";
  - rotation → "רוטציה" or "מחזור" (native to choose), with the RBI rotation as a named concept;
  - run → "ריצה".
- Add G9.5b: a he string containing סבב must be on the chorus AL list. Fixtures: gamesText.ts:15 (positive), bassNiche.ts:21 (negative).

### R5. Three guards miss the spec's own targets (false negatives)

1. **G9.3 / G9.6 match the Level word as a singular substring, so plurals slip through in pt and it.**
   - pt "Nível" is not a substring of "níveis", and it "Livello" is not a substring of "livelli".
     - pt.json has **97** values with "níveis" and no "nível"; 84 of them have an en "levels".
     - it.json has 96 values with "livelli" and no "livello"; 85 have an en "levels".
   - So G9.3's sense-purity fixture fails in exactly these locales: **"7 levels" → "7 níveis" / "7 livelli" passes**.
   - G9.6 misses pt "Níveis 2–3" (en "Grades 2–3"), "mais {1} níveis até Master" (en "ranks") and "quatro níveis" (en "tiers").
   - S.4's pt count (41) does not reproduce: I get 54 with "nível" and 66 with plurals. (Round 4 had 54.)
   - es "nivel" ⊂ "niveles", fr "niveau" ⊂ "niveaux" and de "Stufe" ⊂ "Stufen" happen to work.
   - **Fix:** `LEVEL_TERMS` carries a per-locale match pattern with inflections (pt `n[íi]ve(l|is)`, it `livell[oi]`, es `nivel(es)?`, fr `niveaux?`, de `Levels?` / `Stufen?`). G9 uses it. Add fixtures pt "7 níveis" and it "7 livelli". Re-count S.4.
2. **G7's Step pattern needs a digit, but interpolations become "⟨x⟩".**
   - So G7 cannot see Drills.tsx:2505 en `Step ${…} of ${…}` → "Step ⟨x⟩ of ⟨x⟩", or ItemHead.tsx:157 "step ⟨x⟩" / "צעד ⟨x⟩". Those are the two R5 conversions.
   - My scan of `steps?\s*⟨x⟩` finds only those two plus rush.ts:242 and class names.
   - **Fix:** en `\bsteps?\s*(\d|⟨x⟩)(?=\s*(of\b|·|$|\)))` (rush.ts:242's "step ⟨x⟩ the" stays out) and he `צעד(?:ים)?\s*(\d|⟨x⟩)`, with those three fixtures.
3. **G4's every-string rule is case-sensitive on the preposition too.**
   - HearPlay.tsx:136 en "**From f**, after a count-in …; **ff** climbs to bebop lines" matches neither pattern: a capital "From", and a bare "ff" with no preposition.
   - It looks covered only because the he twin on the same line matches. A per-string guard would pass the en.
   - **Fix:** a case-insensitive preposition with a case-sensitive dynamic (`\b([Aa]t|[Ff]rom|[Tt]o|[Uu]ntil|[Pp]ast|[Ii]n|[Oo]n)\s+(pp|p|mp|mf|f|ff)\b`), plus the bare `\b(pp|mp|mf|ff)\b` on game blurbs and `gameTiers.ts` strings. Fixture: "From f, after a count-in".

### R6. DA v9 still states the rules PM v5 withdraws (void abandonment, overrun from F)

- **What PM says.** A-DA says DA v8 :316 "is superseded by this wording in DA v9". PM's header says DA v9 "is being written".
- **What DA v9 says.** DA v9 is committed (`afdb6cb3`, before PM v5), and it still reads:
  - **DA:316:** "the minutes past 3 come from the day's F first, then from the segments' caps (PM v4 A-DA)". The bullet right above it (:315) gives the last-segment rule, so DA contradicts itself.
  - **DA:317:** "**abandoned** (left mid-way: **void**, PM v4 A-DA): the round writes P = 0 … and is re-offered". That is the void rule R1 of round 4 removed. A losing or second abandonment is now a fail and is not re-offered.
  - **DA:315:** "2.5–3.5 minutes"; PM says 2.7–3.5.
- **Why it blocks.** A builder of DA's planner would implement void abandonment, which reopens round 4's R1 (24–35 % false promotion).
- **Fix.**
  - DA v10 rewrites :316–317 to PM §3.3: resume with LLR; a losing or repeated abandonment is a fail with no re-offer; the overrun comes from the last segment.
  - PM's A-DA cites DA v9's lines as they stand and drops "superseded".
  - DA's ledger harness adds the resumed round.

---

## Minor notes

- **m1. Stale versions.**
  - PM names DA v8 ("v9 is being written") and TV v11 (Inputs, §10.3, A-TV). Both DA v9 and TV v12 were committed before PM v5.
  - The header says "verified against HEAD `ce6091ba`".
- **m2. TV v12 has not applied PM's flags.**
  - TV:887 still has `{l, a}`.
  - TV:1098's Ear hint row says "only after the reliability gate", with no [S] basis. TV:97 has the right rule.
  - TV's `test` row (TV:651) paraphrases A-PM-3 steps 0 and 6. In substance it matches; it is not "word for word" as A-PM-3 claims.
- **m3. A-PM-3 misses one practice-day path that TV v12 found.**
  - App.tsx:4283 calls `store.markPracticeDay()` after 5 answers of any lesson session, `placement` included, whatever the result row's kind. TV v12:1168 lists it; the canonical A-PM-3 step 0 / step 3 do not.
  - SPEC-BADGES B6 ("`practiceDays` unchanged") would fail on an Ear level test.
  - Add it to A-PM-3, in both PM and BADGES.
- **m4. The voice level test is not covered by A-PM-3.**
  - VoiceLevelTest (Vocal.tsx:446) renders `VocalSession` / `TimedSession` in test mode. That is not `placement` or `technique-test`.
  - State what it writes: probably no result row. Its sung items should still enter `channelSeen`, or the next practice take of a tested melody is `ear-fresh` (row 3).
- **m5. Stale U-checks.**
  - U4 still says "Step = inside a session" (D1 / R5 made it the path-unit step).
  - U15 lists "Stufe" as a level word, but de Level is now "Level" and Stufe is the degree. U15 should check "Level" in de.
- **m6. A-PM-7's "(§6.2)" is SPEC-BADGES §6.2.** Copied word for word into PM, it now points at PM §6.2 (Progress by area). Prefix it with "SPEC-BADGES".
- **m7. Readiness is honestly described as weak.** But §3.2 should state its mechanism: a raw-count `n_eff` over a ≈ 29-trial p̂. That mechanism is why lower weights raise false readiness (R1). The spec's "P(ever ready) 41–88 %" reproduces: 54–86 % for the two-choice mix.
- **m8. §3.3 says gate5 ran "27 cells"** (3 mixes × 3 rates × 3 policies). The text calls them "all 27 cells". Fine; but say that 600 learners are ± 2.4 points at 95 %, not ± 1.2 (1.2 is one standard error).
- **m9. Answers in an abandoned round "count as ordinary Ear trials toward readiness".**
  - Neither gate7 nor the spec says whether answers of *completed* rounds count. §3.2's "never count" list excludes only two-choice contrasts in a round.
  - Decide this, and model it in the harness.

---

## Round 4 status

| Item | Status |
|---|---|
| R1 abandoned rounds | **Fixed in PM** (resume, losing = fail, repeat = fail). It opens the 7-day truncation loophole (R2 here), and DA v9 still says void (R6) |
| R2 readiness formula | **Fixed** (unfloored per-trial q, weighted n, A-H2-7). The cell settles at 9.32 % ± 0.28; the fallback and robustness fail (R1) |
| R3 pp–ff stage names | **Fixed in the inventory.** My scan finds exactly the 7 §8.9 lines. G4 misses the en HearPlay line (R5.3) |
| R4 locale terms | **Fixed** (de / zh "Level", it "Round", Degree column, G9.6). Plurals escape G9 (R5.1); S.4 pt count is off |
| R5 Step | **Fixed in text** (D1, `unitStep`, `count`, allowances). G7 cannot see the targets (R5.2); U4 is stale (m5) |
| R6 S.3 | **Fixed for the stage / round / step patterns** (en round + stage 41, he round 42, he stage 28, all cited). Hebrew סבב-as-round is unclassified (R4) |
| R7 novelty | **Not fixed correctly** (R3): `patternIdOf` is wrong for key-seeded generators, and the row-6 criterion is undefined |
| R8 SPEC-BADGES | **Fixed.** A-PM-1 … A-PM-8 match v3 word for word (normalised diff: no difference). A-PM-3 has a TV-found gap (m3) |
| R9 A-DA | **Fixed in PM**; DA v9 contradicts it (R6) |
| m1 §8.5 size | Fixed (16 384) |
| m2 §2.1 word list | Fixed |
| m3 figures | Fixed. SPRT re-run at 40 000: 4-choice q 0.4 / 0.5 / 0.75 = 1.9 / 9.0 / 80.6 %; 3-choice 2.2 / 9.3 / 76.1 %; 5-choice 1.3 / 7.2 / 77.5 %; item 30 reached 2.0–27.6 % |
| m4 TV refs | Partly: stale again (m1, m2) |
| m5 H2 | Fixed (A-H2-8) |
| m6 SM | Fixed. SM:513, :754, :762, :763, :829, :885 and :1057 resolve |
| m7 A-BADGES | Fixed |
| m8 Gold Rush | Fixed |
| m9 channel labels | Fixed |
| m10 dynamics lessons | Fixed (and with the case-sensitive pattern they never match anyway) |
| m11 "נפתחות בדרך" | Fixed |
| m12 generators kept | Fixed |
| m13 P(ever ready) | Fixed |

**Checked and sound:**
- **The `src` scan.** Every hit of the G7 level / stage / round patterns and of the S.2 pp–ff pattern is cited. Only code fragments are left, and the AST guard skips those.
- **Other word classes.** My grade, metal, master, rank, rating, band, almost, tier and "Lv" scans leave nothing uncited, except verdict "Almost" (kept by design) and the Hebrew twins of rows the spec renames by their en titles.
- **The prototype** has no stale Step, Round, metal or rank word outside slide 8.
- **The model core** (majority rule, `courseHW`, grouping) and the SPRT itself.

## Verdict

**NOT CLEAN.** There are 6 blockers and 9 minor notes.
- **R1–R2 are the Ear gate:**
  - the fallback that makes it worse;
  - the frequency and horizon sensitivity;
  - the 7-day truncation loophole.
- **R3** is the novelty key.
- **R4–R5** are leftovers and guards: סבב, plurals, Step with interpolation, G4 case.
- **R6** is the DA contradiction.

The leftover inventory itself is now complete for `src`.
