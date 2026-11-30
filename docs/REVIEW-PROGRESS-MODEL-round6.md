# Review: SPEC-PROGRESS-MODEL v7, round 6

**Reviewer.** Independent. I read the spec cold on `085c8743` (PM v7).
- **HEAD has moved on** to `3d162874`. Since PM v7, DA v11 (`fcb4dde9`), TV v19 (`e84b5f76`) and BADGES v9 (`3d162874`) have been committed.
- **No committed `src/`, `supabase/` or `public/i18n` change** since `9285313b`.
- **The working tree** has an uncommitted coordinator change to courseStart.ts. It adds 2 lines after :154 (m2).

**Method.**
- **Scans.** I wrote my own tokenizer: `r6rev/scan.py`, 208 503 strings plus JSX text, with interpolations replaced by "⟨x⟩".
  - `r6rev/pats.py` runs 22 patterns, including every G7 / G4 pattern exactly as §9 writes it.
  - `r6rev/cites.py` parses every `file:line` the spec cites (276 files, 4 256 lines). Hits are matched against them with ±1-line tolerance.
  - I also ran a per-locale scan of the 8 catalogues for each D8 word used in another sense.
- **Simulation.** `r6rev/sim.py` is my own vectorised model of §3.2–§3.3. It is not a port of gate10.
  - It models every rule as the spec states it: two-choice items excluded, the recency-weighted p̂, weighted n with `deff`, the v7 `n_eff` cap, Beta(1+p̂n, 1+(1−p̂)n) with P(q ≥ 0.65) ≥ 0.9, n ≥ 20 on ≥ 3 days, the 3-day cooldown with fresh trials, the 4-per-365-days cap, lifetime α halving, the 10 / 30-item SPRT with truncation, the four policies with the spec's abandonment rules, and the 7-day close.
  - **It reproduces gate10:** the worst v7 cell (360 days, 7 days a week, 20 a day, pure) is **9.00 % ± 0.28**, against the spec's 8.92 %.
  - On top of gate10 it adds: 3-, 5-choice and open answers; carry-over at 360 days; a 1–3-year horizon; and a **learning learner** (q rising over time).
- **Code reads** for E0: `genKeysEar` / `genKeysProgEar` (generate.ts:3546–3640), `voiceChords` / `voiceLead` (progGrid.ts:418–455, form.ts:44), `pitchIn` (soloPiano.ts:55), `rootOf` / `overProg` (bass.ts:73, :330), and the `nashville` kind (bass.ts:1918).

**Verdict: NOT CLEAN.** There are 10 blockers.
- **Two are gate failures that gate10 cannot see:**
  - 3-choice items break the one-year gate;
  - a learner who improves gradually is locked out by the yearly cap.
- **One is a freshness bug:** the fingerprint is not transposition-invariant, and two of G8-c's own fixtures fail.
- **One is a cross-spec contradiction:** SM v7 still defines "fresh" by `patternIdOf` + seed.
- **Three are guard defects:** G7 on catalogue values; G9's de pattern; G7's Step lookahead.
- **Two are unclassified word-sense leftovers:** Hebrew סיבוב; Step / Stage / Tier cross-sense pairs.
- **One is a stale amendment:** A-H2-7 still has two-choice at 0.25.

Round 5's R2 and R6 are fixed. R1, R3, R4 and R5 are fixed as stated, but new gaps sit next to each fix.

---

## Blockers (ranked)

### R1. The one-year gate fails on 3-choice items (up to 11.3 %), and the time gate is at its edge there. The cumulative harness only simulates 4-choice items

**Why gate10 can't see it.** gate10 hard-codes `g = 0.25` for every readiness trial and every round item (gate10.py:56, :79). The spec's per-round targets cover k = 3, 4, 5 and open answers. The cumulative gates (90 and 360 days) were run only at k = 4. Yet Ear's quick formats are very often 3-choice:
- perfect / imperfect / interrupted;
- 2, 3 or 4 time;
- root, 3rd or 5th;
- major / minor / diminished.

**My model.** q 0.5, never quitting, 40 000 learners per cell, 360 days, **3-choice** (readiness trials and round items):

| Schedule | pure | two-choice-heavy | carry-over-heavy |
|---|---|---|---|
| 3 days/week, 10 / 20 a day | 6.3 / 7.0 % | 5.2 / 6.0 % | 6.8 / 7.5 % |
| 5 days/week, 10 / 20 a day | 9.1 / 9.6 % | 7.6 / 8.7 % | 9.6 / **10.1 %** |
| 7 days/week, 10 / 20 a day | **10.7 / 11.0 %** | 9.3 / **10.2 %** | **11.1 / 11.3 %** |

- **6 of 18 cells are ≥ 10 %.** The precision is ± 0.3 at 95 %.
- **Why 3-choice is worse:** a wrong answer is worth −½ (not −⅓). So p̂ is noisier, and readiness fires more often: P(ever ready) is 0.99 at 7 days a week.
- **For comparison, at 360 days, 7 days a week, 20 a day:**
  - 4-choice: 9.0 % pure, **9.5 % carry-over** (not in the spec's 360-day gate);
  - 5-choice: 7.9 %; open answers: 1.8 %;
  - the policies at 4-choice: quits when losing 7.8 %, random calls 7.0 %, ahead-and-away 5.4 %.
- **90 days at 3-choice:** 4.5 % (7 days a week, 20 a day, pure) and 4.7 % (carry-over), so the 90-day gate holds.
- **The time gate at 3-choice** (q 0.75, 3 days a week, 5 a day, half two-choice):
  - never quits: median day **30**, P(promoted) 0.87;
  - quits when losing: median **32**, P 0.85 (40 000 learners).

  The spec states the gate as "≤ 30 days … of the honest policies", so this cell fails.

**Fix.**
1. Put k ∈ {3, 4, 5} and open answers into the cumulative matrix of `measure/ear-gate.py` at both horizons. Add the carry-over mix and all four policies to the 360-day gate as well.
2. Choose a remedy and re-run the full matrix. R2's measurements show which remedies also fix the lockout. With **readiness at P(q ≥ 0.70) ≥ 0.9** the 3-choice worst cell drops to **4.9–5.2 %** (20 000 learners). Its cost is the time gate's sparse cell (median 37 days, see R2).

### R2. A learner who improves gradually is locked out for months: the 4-per-365 cap and lifetime halving use up the rounds while the learner is still learning

**What the gates assume.** Both gates hold q fixed from day 0, at 0.5 or 0.75. A real learner rises *through* the ready zone.
- Readiness fires at P(q ≥ 0.65) ≥ 0.9, so a learner at q ≈ 0.65–0.7 is offered rounds.
- The SPRT is tuned to pass q 0.75. At q 0.65 a first round passes **32 %**; at k = 4 or 5 it passes **16 %**.
- So the 4 yearly rounds are spent before the learner is good. After that, the learner waits until the oldest round is 365 days old, at α₅ = 0.003, where even **q 0.8 passes only 71 % per round** (3-choice: 63 %).

**Measured** (my model, 20 000 learners). q rises linearly 0.5 → 0.8 over 180 days and stays at 0.8. Horizon 360 days:

| Rules | 7 days/week, 20 a day, 4-choice | same, 3-choice | 3 days/week, 10 a day, 4-choice |
|---|---|---|---|
| **v7** (P(q≥0.65), 4 per 365 days) | **55.4 % promoted** (median day 76) | **44.5 %** | 83.4 % |
| v7 without the 4/yr cap | 89.3 % | — | — |
| Readiness P(q ≥ 0.70), 4 per 365 days | 77.9 % | 65.7 % | — |
| P(q ≥ 0.65), **growing cooldown 3·2^(k−1) days** instead of the cap | 94.7 % | 84.0 % | — |
| **P(q ≥ 0.70) + growing cooldown** | **98.4 %** (median day 112) | **93.1 %** | — |

- **The daily learner is worst off.** Under v7, **45 % of daily learners at q 0.8 end the year without the level**, and the 3-choice figure is 56 %. This is the target user (streaks, DA's daily plan).
- **A step improvement shows the same.** q 0.5 for 270 days, then 0.75: by day 450, **83.3 %** are promoted at 4-choice and **65.9 %** at 3-choice.
- The level would lag the skill by most of a year. That contradicts §3.3's claim that "a q 0.75 learner who fails a round passes a later one", and the owner's rule that progress stays visible (memory: challenge-rises-without-rank).

**What each remedy does to the other gates** (20 000 learners):

| Rules | q 0.5, 360 days, 7 days/week, 20 a day, 3-choice | time gate, 3 days/week, 5 a day, two-choice, quits when losing, 3-choice |
|---|---|---|
| v7 | 10.8 % | median 30 (P 0.85) |
| P(q ≥ 0.70), cap 4 | 4.9 % | median **37** (P 0.73) |
| P(q ≥ 0.65), growing cooldown | **11.6 %** | median 30 (P 0.85) |
| P(q ≥ 0.70), growing cooldown | **5.2 %** | median **37** (P 0.73) |

**Fix.**
- Replace the hard "4 per 365 days" with a **growing cooldown**: 3 · 2^(k−1) days after the k-th failed or closed round, which stays lifetime.
- **Align readiness with the SPRT's H₁:** P(q ≥ 0.70) ≥ 0.9.
- **Add a learning-learner time gate:** a q ramp of 0.5 → 0.8 over 180 days, ≥ 90 % promoted within 360 days, at 3, 5 and 7 days a week.
- **The sparse cell** (2.5 counted trials a session) then becomes the named exception (median ≈ 37). Or the owner accepts a 35-day bound there.
- Since this trades a measured cost, show the owner the four-row table above.

### R3. The E0 fingerprint is not transposition-invariant: generators fold registers by key, so transposed repeats come out "fresh". Two of G8-c's own fixtures fail

**The definition (§3A.1).** `shapeKeyOf` hashes (pitch − the lowest pitch, onset, duration). The premise is that a transposition keeps every interval. The generators do not transpose: they **place each key into a fixed register window**.
- **`k-ear` 10–16** (`genKeysProgEar`, generate.ts:3546) voice chords with `voiceChords` → `voiceLead(pcs, prev, 55|52, 74|72)` (progGrid.ts:448–451). The bass comes from `bassMidi`, and the answer bass is folded under the right hand (generate.ts:3562–3563).
  - So ii–V–I shells in C and in F get **different inversions**, and the relative pitches differ.
  - G8-c's first case, "a `k-ear` 10 item … in a second key → `ear-known` (same fingerprint)", is false on HEAD.
- **`b-read` `nashville`** (bass.ts:1918–1925): `overProg` → `rootOf(tu, key + c[0])` = `floorOf(tu) + mod(pc − floor, 12)` (bass.ts:73), so every root is folded into one octave above the open string.
  - I–vi–IV–V in C gives roots 36, 33, 29, 31, so the shape is [7, 4, 0, 2].
  - In F it gives 29, 38, 34, 36, so the shape is [0, 9, 5, 7].
  - G8-c's third case, "a `b-read` 6 Nashville chart in a second key → `page-known`", is false.
- **`genKeysEar`** places triads with `pitchIn(p, 55)` and the bass with `pitchIn(deg, 40)` (generate.ts:3587–3588), and `pitchIn` is `lo + mod12(pc − lo)` (soloPiano.ts:55). So every by-ear item's context chords change inversion per key.

**Consequence.** For every ALL12 family, the same material in each new key counts as `ear-fresh` / `page-sight`:
- `k-ear` 10–16 are ALL12: up to 24 fresh row-2 trials per level from one progression.
- The bass charts, and the guitar and bass shapes, are folded the same way.

That is the exact leak E0 exists to close (P12, "fresh material only"), and it feeds readiness at full weight. G8-c would fail at build, or a builder would weaken it.

**Fix.**
- Key the fingerprint to the **drill's key**: per event, ((pitch − tonicPc(s.key)) mod 12, onset, duration), rounded and sorted. Optionally add the melodic contour (the sign of each step) so register-only changes collapse while real reshapes stay distinct.
  - A key-seeded new melody (`k-ear` 1–9, `g-ear`, `b-ear`) still has new degrees, so it stays fresh.
  - A folded transposition collapses.
  - Drum voices keep the GM note.
- Rewrite G8-c with the real `k-ear` 10 and `b-read` `nashville` items in keys 0 and 5, asserting equal fingerprints.

### R4. SM v7 still defines "fresh" by the item id plus a seed, and PM has no A-SM amendment for it, so the app gets two novelty rules

- **SM v7 §R3 fresh** (SPEC-SKILL-MAP:613) defines the shape key as "the item id without the key, `patternIdOf`, channelPlan.ts:57, plus the seed". It adds a per-(family, level) `channelSeedHW` (§4.8) and C6's shared `spec.seed`, which mixes into every `rng` (SM:615), and the `channelLog.shape` field (SM:617).
- **PM §3A.1** says the key is the note-shape fingerprint, with "no seed and no generator change". It names no amendment to SM. A-SM-1 … A-SM-8 do not touch freshness.
- **Where they clash.** SM's channel axes (an instrument's By ear and Sight-reading passes: "the reading-and-transfer pass test per tier over fresh attempts", SM:618) would use round 5's R3 key, which is wrong for key-seeded generators. PM's `defaultChannel` and Ear credit would use the fingerprint. One take can be `ear-fresh` for Ear and not fresh for the piano's By ear, or the reverse.

**Fix.** Add **A-SM-9**:
- SM §R3 (a) and (b) read "first exposure of the §3A.1 fingerprint in `channelSeen`";
- `channelSeedHW` waits for C6 (as PM phase E0 already says);
- `channelLog.shape` stores the fingerprint.

Then SM's next version copies it.

### R5. G7 runs its English patterns over catalogue *values*, so after D8 every de / zh skill "Level" fails it

- **The scope (§9.7).** "`stringsOf()` over all of src, **plus the keys and values of `public/i18n/*.json`**". The English level pattern is `/\blevels?\b/i`.
- **D8 makes the de and zh Level word the Latin "Level".** Every generated de / zh value ("Level 3", "Level in {course}", "dein Level"), and every hand-translated LW-class value, contains that word.
- **G7's allow-list is "a `LEVEL_WORDS` en / he value, or an S.1 AL text"**, which covers none of them.
- So G7 in fail mode (phase 5) rejects the design itself: today de.json has 1 value with "Level", and after phase 0 it has hundreds.

**Fix.** G7 scans catalogue **keys** only, which are the en text. Locale values belong to G9. Alternatively, allow by text every value G9.2 regenerates from `LEVEL_TERMS`, plus values of LW-class keys. Add a de fixture: "Level 3" in de.json passes G7.

### R6. G9's de pattern `\bStufen?\b` misses German compounds, and no check keeps the Degree word to the degree

**Compounds.** For de values whose en key has "level(s)", 266 contain "stufe" in any form, but only 211 match `\bStufen?\b`. The other **55** are compounds:
- "Stufentest" (level test), "Stufencheck", "Startstufe", "Bereichsstufe(n)" (area level);
- "Improvisationsstufen", "Gesangsstufen", "Ausdauerstufe" …

G9.6 ("in de, the old 'Stufe' for an en 'level'") and the Degree check of G9.1 use the bare-word pattern. So these values pass.
- Some of them sit on en lines that keep their text, such as prose with "level test", which is LW class. Those keep the de Degree word in the skill sense.
- U15 ("Stufe appears only as the scale degree") is a screenshot audit, not CI.

**No purity check on the Degree word.** G9.3 checks only the Level word against Stage / Round / Step. de "Stufe" is used today for:
- en **tier** (17 values: "Five tiers of tunes" → "Fünf Stufen …", "In tier three …"; the bassNiche2 ladder);
- **stage** (11: "Stage {0} of {1}" → "Stufe {0} von {1}", "Next stage." → "Nächste Stufe.");
- **grade** (17) and **rank** (5).

The keys renamed in phase 5 are purged (G9.4). The tier values keep their en text, so they ship with the Degree word in a Stage sense. D8's "Stufe keeps only the degree" is then false.

**Fix.**
- de's Level-word and Degree patterns match substrings case-insensitively (`/stufe/i`), with a short AL of degree compounds: "Stufenfolge", "Stufenzahlen", "Tonstufe".
- Add **G9.7, Degree purity:** a value containing the locale's Degree word whose en key has no degree / scale-step word must be classified, using the S.4 classes.
- Fixtures: "Stufentest" (fails for a Level key), "Fünf Stufen von Stücken" (fails, tier → Etappe).

### R7. G7's English Step pattern misses one of the spec's own targets ("Step 1: …") and every multi-digit step

`/\bsteps?\s*(?:\d|⟨x⟩)(?=\s*(?:of\b|·|$|\)))/i` takes **one** digit and allows only `of`, `·`, end of string or `)` after it. Tested:

| String | Caught? |
|---|---|
| "Step 1: the home note" (topicsProgGames.ts:211–214, S.3 "Counter" target) | **no** (":") |
| "Step 12 of 20" | **no** ("1" then "2") |
| "Step 3 — the bass", "Step 2 / 4" | **no** |
| "Step ⟨x⟩ of ⟨x⟩", "step ⟨x⟩", "Unit 3 · step 4", "⟨x⟩ of ⟨x⟩ steps" | yes |
| "a half step ⟨x⟩ the root" (rush.ts:242) | no (correct) |

- topicsProgGames' en lines now look covered only because their he twins ("שלב 1: …") match the he Stage pattern. That is the twin-masking R5.3 fixed for G4 in round 5.
- **Fix:** `/\bsteps?\s*(?:\d+|⟨x⟩)(?=\s*(?:of\b|[·:—–/)]|$))/i`. Fixtures: "Step 1: the home note" and "Step 12 of 20" (positives); rush.ts:242 (negative).

### R8. Hebrew סיבוב, the D1 Round word, already carries other senses in about 20 unclassified lines, including "chorus"

**The claim.** §1.1 says Round / סיבוב has "only meaning: inside one game run", and D1's list of allowed other meanings has only "First steps" and the scale step.

**What my scan of all 110 סיבוב lines finds** (outside version.ts): about 20 lines with another sense, none of them cited anywhere in the spec:

| Sense | Lines |
|---|---|
| **turn** (the melodic ornament or run shape) | gameTiers.ts:734, :735 (Run Catcher Stage labels "סיבובים של 3 צלילים", "ראנים וסיבובים של 5"); gameBadges.ts:46 ("סיבובים מהירים", Quick Turns); runCatcher.ts:33, :34, :36; licks.ts:202; generate.ts:1829, :4768; path.ts:1328, :1330; harrisLines.ts:62 |
| **rotation / turning** | bassNiche.ts:424, :1176 ("סיבובי 7/8" = "7/8 rotations", while S.3 maps rotation → מחזור); familyBass.ts:264 (wrist); familyKeysGuitar.ts:243 (turning a key); theoryFacts.ts:387 (around the circle) |
| **a cycle / pass** | soloPiano.ts:205; latinStyles.ts:142 |
| **chorus** | **jazzEar.ts:358** "כל סיבוב בצורה נקרא כורוס" ("each time through the form is called a chorus"), while S.3 defines סבב as the chorus |

- No guard sees these, because G7's he Round pattern needs a number after the word.
- **Fix:**
  - classify every סיבוב line in S.3;
  - rotation → מחזור (as S.3 does for סבב);
  - jazzEar.ts:358 → סבב (chorus);
  - for the ornament, either add "turn / סיבוב" to D1's allowed music terms, matched by text as "צעד בסולם" is, or use another word (native to choose);
  - add a fixture: gameTiers.ts:734 must not pass as a Round.

### R9. Step / Stage / Tier cross-sense pairs, and one level line, are uninventoried; G9.5 has no rule to find them

Under D1 each sense has one word pair: Step = Step / צעד, Stage = Stage / שלב. My scan pairs each he שלב line with its en twin. These **UI** lines break that rule, and none of them is cited:

| Site | en / he | Sense, and what D1 needs |
|---|---|---|
| ui/App.tsx:3818 | "Next step" / **"לשלב הבא"** | a path step (`openNextStep`): he must be "לצעד הבא" |
| engine/drills/coach.ts:647 | **"New step: …"** / "שלב חדש: …" | a family-level promotion (`toStep(fam, c, c.step + 1)`) is a Stage: en "New stage: …" or noun-less |
| ui/Drills.tsx:2825; ui/encore/EncoreRun.tsx:196; ui/encore/Encore.tsx:935 | "tempo steps", "{n} steps" / "שלבי טמפו", "שלבים" | ladder rungs: one word in both languages (Stage, or "rungs" / "שלבי סולם") |
| engine/practiceMethod.ts:184 (`LICK_STEPS`, rendered LickTrainer.tsx:850) | "opens the next step" / "פותחים את השלב הבא" | numbered method steps: noun-less, or one pair |
| ui/HarrisWay.tsx:30; ui/ScaleRotation.tsx:29 (he "שלב", per ScaleRotation.tsx:376); ui/Repertoire.tsx:239 "Tiers"; engine/drills/bassNiche2.ts:517–521 "Tier 1: blues …"; engine/badges.ts:1107 "the Advanced tier" | **"Tier"** / שלב | a fifth progress word in en for a Stage sense (and de "Stufe", R6): → Stage |
| ui/PracticeKeys.tsx:374 | "… each at your level" / "כל אחד ברמה שלכם" | not in S.1 (S.1 cites only :145, :211, :333, :406, :433). It is LW or DF: classify, or G7 fails on it |

- **G9.5** says "no he string outside levelLabel.ts uses שלב for a Step". It gives only fixtures, not a detection rule.
  - If it compares against the en twin, it also fires on prose: theoryEar.ts:576, :580, :797, :802 "שלב ראשון / שני" for "Step one / two"; heads.ts:121–149; licks.ts:77; soloPiano.ts:93; soulNolaStyles.ts:118, :146.
  - If it doesn't, it misses App.tsx:3818.
- **Fix:**
  - add these rows to S.3;
  - define G9.5: an he string whose en twin has a Step-class word must use צעד, unless its text is on an AL list of procedural prose ("שלב אחר שלב", "שלב ראשון:");
  - decide "Tier" (→ Stage, except pricing "Free tier": AL).

### R10. A-H2-7, the amendment H2 will copy, still sets two-choice items at weight 0.25 and omits the `n_eff` cap

- **The text** (§13, A-H2-7): "exactly as §3.2 condition 3 … **the trial weights in n (two-choice 0.25, aided 0.5, rows 4 and 6 0.5)**".
- **§3.2 since v6:** two-choice items are excluded (weight 0, R1). v7 also adds the `n_eff` cap. A-H2-7 mentions neither.
- **Why it matters.** H2 v20 has not absorbed A-H2-7 yet (no match in SPEC-HOLISTIC-2.md). Copied as written, it reinstates the rule that round 5 measured at 9.3 % in 90 days and that §3.2 says "raised false readiness".
- **Fix:** rewrite A-H2-7 as "two-choice items are not in the record; aided 0.5; rows 4 and 6 0.5; `n_eff` = min(n/deff, (Σ r v)² / Σ (r v)²)". Better still, have it cite §3.2 condition 3 instead of restating it.

---

## Minor notes

- **m1. Version drift** (A-PM-3 copy drift is settled, so this is informational).
  - DA v11 (`fcb4dde9`) is committed and points to PM §3.3 (DA:349–356). PM's header and A-DA still say "DA v10 (being written now)".
  - TV v19 and BADGES v9 are committed. BADGES v9 says PM now copies only v9's **badge-specific** A-PM-3 steps (1–4b, 7, 8, 8b, 9), with TV §4.2 canonical for `flushTally`, test ids, `testsDone`, `xp-carry`. Step 0b also gains `resultAreas` / `firstRow`.
  - PM's §3A.8 is v7's full text, and its header's "verified against HEAD `05b7e98b`" predates its own commit.
- **m2. The courseStart.ts working-tree change** (DRILL_PREFIX `keys` excludes `v-`) adds 2 lines after :154.
  - Once committed, S.3's courseStart.ts:325, :578–605 and A-PM-3's :197, :206–210 shift by +2.
  - The `keys` exclusion itself belongs in A-PM-3 step 5, next to the new `voice` entry (BADGES-owned).
- **m3. α halving is coarse.** Because the LLR moves in discrete steps, per-round false passes at q 0.5 for k = 1…5 are **4.7, 3.4, 3.2, 1.1, 1.2 %** (4-choice, 200 000 runs). They are not 4.7, 2.4, 1.2 … as the table "(0.05, 0.025, 0.0125 …)" suggests. State the realised rates.
- **m4. Lifetime figure.** At 7 days a week, 20 a day, q 0.5 (4-choice):
  - 360 days: 9.0 %;
  - **720 days: 12.6 %**;
  - **1 095 days: 14.2 %** (40 000 learners).

  The yearly cap restarts each year. Report a 2- or 3-year figure beside the one-year gate (R2's growing cooldown also bounds it).
- **m5. gate10's random-call policy resumes every call.** It never applies "≥ 5 answered and LLR < 0 → fail" (gate10.py:59–60). My model applies the rule and gets 7.0 % for random calls at 360 days (gate10 has no 360-day call cell). The leniency makes gate10 conservative, so this is harmless, but `measure/ear-gate.py` should model the stated rule.
- **m6. The `n_eff` cap is buildable as written.** It needs a third running sum, Σ (r v)². Two things to state:
  - age a is the rank by `at` after the sync merge;
  - the cap uses the same record as p̂ (trials at t since the last failed round).
- **m7. G2-a2's he pattern `מאסטר(ו)` has no right boundary.** It matches "במאסטרינג" (mastering, the he twin at sound.ts:153), but the allowance names only the en "Mastering". Add the he fixture.
- **m8. G7 and catalogue placeholders.** `{0}` / `{n}` are not "⟨x⟩", so "Round {0}. …" keys never match the numbered patterns. Say that `{…}` is replaced too.
- **m9. Path.tsx:678** "⟨x⟩ of ⟨x⟩ steps" / "⟨x⟩ מתוך ⟨x⟩ צעדים" (the sr-only path counter) matches G7's second en Step pattern. The sense is correct, but the line is not in S.3: route it through `count` / `unitStep` or AL.
- **m10. `family:level:` in the fingerprint** makes the same material at two levels fresh twice. That is conservative, but say so. Also state that onsets are taken relative to the item's first onset, so a different lead-in or count-in never makes a repeat look new.
- **m11. The yearly-cap row's copy** ("reads as a fail does") changes if R2 replaces the cap.

---

## Round 5 status

| Item | Status |
|---|---|
| R1 cumulative gate | **Fixed for 4-choice:** two-choice excluded, α₁ 0.05, lifetime halving, 3 / 5 / 7 days a week, 360 days. My model reproduces gate10 (9.00 % vs 8.92 %). **3-choice fails at 360 days** (R1 here), and the cap causes the learning-learner lockout (R2) |
| R2 7-day loophole | **Fixed.** Closed without a pass, counts for α_k, fail if LLR < 0. G8-i has the "LLR 1.2 after 5, reopened 8 days later" case. Ahead-and-away at 360 days: 5.4 % |
| R3 novelty key | **Fixed in concept** (fingerprint, not `patternIdOf`; per-item `time-fresh` by onset fingerprint; `d-time` never qualifies). **The fingerprint is not register-invariant** (R3 here), and SM v7 still has the old key (R4) |
| R4 Hebrew סבב | **Fixed.** My scan finds 103 סבב lines and all are classified; the 3 apparent misses are the courseStart.ts working-tree shift. The Round word סיבוב has its own unclassified senses (R8) |
| R5 guard gaps | **R5.1 fixed for pt / it** (inflected patterns); de compounds escape (R6). **R5.2 fixed for "⟨x⟩"**; "Step 1:" and multi-digit escape (R7). **R5.3 fixed** ("From f, after a count-in" matches) |
| R6 DA | **Fixed.** DA v11 points to PM §3.3 and quotes it verbatim (DA:349–356). PM's A-DA still names DA v10 (m1) |
| m1 versions | Partly: stale again (m1) |
| m2 TV flags | Closed in TV v17+ |
| m3 A-PM-3 practice-day path | Fixed (step 4b) |
| m4 voice level test | Fixed (§3A.8 PM addition; G8-j) |
| m5 U4 / U15 | Fixed |
| m6 A-PM-7 / A-PM-8 refs | Fixed |
| m7 mechanism stated | Fixed (§3.2) |
| m8 precision | Fixed |
| m9 round answers | Fixed (§3.2, G8-i) |

**Checked and sound:**
- **The S.1 level inventory.** Every en / he level hit is cited, apart from PracticeKeys.tsx:374 and code-only strings.
- **S.3's stage / round / he stage / he round / he step hits**, and the §8.3 rating keys.
- **The SPRT and its per-round rates.**
- **The 90-day gate at 4- and 5-choice.**
- **The time gate at 4-choice.**
- **The `n_eff` cap definition.**
- **The 7-day close.**
- **DA v11's round section.**
- **TV's `PROGRESS_FIELD_CLASS` route** for the `ax:` rows: they travel in `toneturn_drill_items` (SM §4.8), so they fall under drill items `merge`.

## Verdict

**NOT CLEAN.** There are 10 blockers and 11 minor notes.
- **R1–R2 (gates):** 3-choice items at 360 days, and the improving-learner lockout under the yearly cap. Both need a design choice: the table in R2.
- **R3–R4 (freshness):** a register-invariant fingerprint, and SM's matching amendment.
- **R5–R7 (guards):** G7 on catalogue values, de compounds and Degree purity, G7's Step lookahead.
- **R8–R9 (leftovers):** סיבוב senses; the Step / Stage / Tier pairs and PracticeKeys.tsx:374.
- **R10:** the stale A-H2-7.

Scripts and outputs are in the scratchpad `r6rev/` folder: `sim.py`, `out1.txt`–`out4.txt`, `scan.py`, `pats.py`, `cites.py`.
