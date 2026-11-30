# Review: SPEC-PROGRESS-MODEL v8, round 7

**Reviewer.** Independent. I read the spec cold on `58ef7831` (PM v8), the latest commit on `redesign-v2`; HEAD includes 0.150.3 (`1c82cbd4`).

**Method.**
- **Scans.** I wrote my own literal tokenizer (`r7rev/scan.py`: 47 957 lines, 95 220 strings plus JSX text, interpolations replaced by "⟨x⟩"). `r7rev/pats.py` runs 20 patterns, every G7 pattern exactly as §9.7 writes it among them, and matches each hit against the `file:line` pairs the spec cites (±1 line). I also ran per-locale scans of the 8 catalogues for the D8 Level and Degree words, and a twin-pair scan (en and he strings on one line) for G7's סיבוב rule and for G9.5 / G9.7.
- **Simulation.** `r7rev/sim.py` is my own vectorised model of §3.2–§3.3. It is not a port of gate12:
  - the Beta tail comes from a precomputed threshold table built by numerical integration;
  - practice **continues during a cooldown** (gate12 stops all practice until the cooldown ends);
  - it adds an **easy-practice adversary**: readiness trials at a true q_prac, round items at a lower q_round.
- **It reproduces gate12** (40 000 learners): 3-choice, 7 days a week, 20 a day, carry-over **6.15 % ± 0.24** (spec 6.26 %); 4-choice 3.56 % (3.30 %); 5-choice 2.48 % (2.6 %); open answers 0.27 % (0.3 %). Continuing practice during the cooldown changes nothing (6.21 % without it), because readiness, not the cooldown, is the bottleneck for an honest learner (1.4 rounds a year).
- **Code runs.** The real generators run through vitest from the scratchpad (`r7rev/vt/fp.test.ts`, no repo file touched): the §3A.1 fingerprint is computed for `k-ear` 10, 11 and 2 and `b-read` `nashville` / `chartroots` in keys 0, 5, 7 and 11.

**Verdict: NOT CLEAN.** There are 5 blockers:
- **R1 (gate):** the 365-day gate holds only while practice and round items have the same true accuracy. Practising easier items breaks it.
- **R2 (guard):** G9.7 can't be built outside de.
- **R3 (wrong-sense rename):** the new "גרופטו" lands on lines that are not ornaments.
- **R4 (guard vs inventory):** G9.5 contradicts §8.10, and its Step test is not decidable.
- **R5 (defined nowhere):** the round record behind the cooldown and resume rules.

Round 6's R1–R5, R7 and R10 are fixed. R6, R8 and R9 are fixed for what they named, but each fix opened a new gap (R2–R4 here).

---

## Blockers (ranked)

### R1. The 365-day gate assumes the round tests exactly what readiness measured. A learner whose practice runs a little easier than the round is falsely promoted 10–33 % of the time

**Mechanism.**
- §3.2 pools every counted trial at tier t into one p̂. Its only breadth condition is that trials exist on ≥ min(3, available) exercises.
- The round (§3.3) draws fresh items from ≥ 2–3 exercises, interleaved, with no tie to how the practice was spread.
- So a learner who practises mostly the exercise they find easiest becomes ready on that exercise. They then face a round whose true q is lower.
- Every harness cell (gate12, and mine) sets q_prac = q_round. Under that assumption readiness is a strong filter (P(ever ready) 26–78 %). §3.3 calls the round "the real filter" and says the cooldown "bounds how often it can be tried".
- **The cooldown alone is not a bound.** At 3, 6, 12, 24, 48 and 96 days it allows about 6 rounds in a year. At 4.3–5.6 % per round (α 0.05, q 0.5), that compounds to about 25–30 %.

**Measured** (my model, 20 000 learners, never quits, 365 days, round q_round = 0.5):

| Practice q | Round q | Cell | Promoted in 365 days | Rounds per learner |
|---|---|---|---|---|
| 0.8 | 0.5 | 3-choice, 7 days a week, 20 a day | **26.1 %** | 6.2 |
| 0.8 | 0.5 | 4-choice, same | **29.3 %** | 6.1 |
| 0.8 | 0.5 | 5-choice, same | **32.9 %** | 5.9 |
| 0.8 | 0.5 | open answers, same | **26.2 %** | 6.2 |
| 0.8 | 0.5 | 4-choice, 3 days a week, 10 a day | **29.1 %** | 6.1 |
| 0.7 | 0.5 | 3- / 4-choice, 7 days a week, 20 a day | **26.6 / 28.4 %** | 6.1 |
| 0.6 | 0.5 | 3-choice, 7 days a week, 20 a day | **23.3 %** | 5.3 |
| 0.6 | 0.5 | 4-choice, 3 / 5 days a week, 10 a day | **10.4 / 16.0 %** | 2.3 / 3.5 |
| 0.55 | 0.5 | 4-choice, 7 days a week, 20 a day | 9.7 % | 2.1 |

Over 1 095 days at a practice q of 0.8, 3-choice: 32.9 %. The gate is "< 10 % in any 365-day window, in every cell".

**This is not only an adversary.** A gap of 0.05–0.1 between practice and round arises without any intent:
- **aided items** count at weight 0.5 with their aided (higher) scores, while the round has no hints (§3.3);
- written-out dictation counts toward readiness but never appears in a round (§3.3 "Items");
- carry-over rows come from other formats;
- learners naturally repeat the exercise they like.

The owner's top measurement rule (memory: challenge-rises-without-rank, only-verified-theory) is that a level means the skill.

**Fix** (choose, then re-run the full gate matrix with heterogeneity cells):
1. **Balanced readiness.** Compute p̂ (and `n_eff`) **per exercise** at t, and require readiness on every exercise the round will draw from. Alternatively, use the unweighted mean of the per-exercise p̂, with each exercise's own n ≥ 6–8 on ≥ 2 days.
2. **Matched round.** Draw round items in fixed equal shares over those same exercises (≥ half from hi in a group stays).
3. **Aided trials:** either out of readiness (like two-choice items) or scored with a discount fitted in the harness.
4. **Harness:** add cells with q_prac − q_round ∈ {0.05, 0.1, 0.3} at every guess rate and schedule to the ship gate (§3.3), and a "q 0.85 on one exercise, 0.35 on two" cell.

With per-exercise readiness, the q_prac 0.8 / q_round 0.5 cell becomes ready only when the weak exercises are ready too, so it falls back to the honest rates.

### R2. G9.7 (Degree purity) is unbuildable outside de: the D8 Degree words of ja, ko and zh occur in thousands of catalogue values, and the other locales' collisions are not inventoried

§9.9 item 7 runs "in every locale" with "the locale's Degree word (de `/stufe/i` as a word part, he דרגה, es grado, …)". Only de gets a pattern and a census (S.4b). My scan counts catalogue values that contain the D8 Degree word while their en key has no degree / step / interval word:

| Locale | Degree word | Hits | Hits left after removing interval numbers and obvious non-senses | What they are |
|---|---|---|---|---|
| ja | 度 | 1 419 | 228 | 4度 (a fourth: the interval word), 何度も "many times", もう一度 "again" |
| ko | 도 | 2 403 | 1 135 | 도미넌트 "dominant", 도착 "arrive", 도 레 미 (solfège "do"), the particle "also" |
| zh | 级 | 439 | 380 | 等级 (the old Level word), 级力度 (dynamics), I 级 (a chord on a degree) |
| es / pt / fr / it | grado / grau / degré / grado | 27 / 20 / 8 / 23 | — | partly real leftovers: it "Un grado in ogni area" (en "A rank in every area"), es "Más allá del grado 8" (grade); partly degree prose whose en says "the 7th" |

- G9.7 says an unclassified hit fails. So G9.7 either fails on most ja / ko catalogues, or a builder narrows it by hand.
- The ja and ko words are also questionable as the *scale-degree* word, not only as patterns: 度 / 도 are the interval-number words. This is for native review (D8 R4).
- **The he arm.** G9.7 names he דרגה, but the twin scan gives 54 he lines with דרג whose en twin has no degree word. Most are AL-able: "מדרגות" (stairs), "בהדרגה" (gradually). Two are **uninventoried leftovers** in the grade sense, cited nowhere in the spec:
  - content/mini/familyKeysGuitar.ts:80: "graded classical pieces" → "יצירות קלאסיות לפי דרגות";
  - content/mini/familyBass.ts:333: "a graded study" → "ואטיוד לפי דרגות".

  G2-e can't catch them, because they are outside the render set.

**Fix.**
- Give every locale an explicit Degree match pattern in `LEVEL_TERMS`. ja and ko need a context pattern, not a bare character: for example ja `音度|度数` or `第\d+音`, and ko `음도|도수` (native to choose), or drop G9.7 for ja / ko / zh and rely on G9.3 / G9.6.
- Census each locale in S.4b as was done for de.
- Classify the two he lines (→ "לפי רמת קושי" / "בסדר עולה", native review).
- Add fixtures for 4度 (interval, passes), 도미넌트 (passes), and it "Un grado in ogni area" (fails: rank).

### R3. "גרופטו" is applied to lines that are not the turn ornament: contour turns, a change of direction, and 3-note neighbour figures

S.3 (v8, R8) maps 12 lines to "גרופטו", and §6.17 gives the Run Catcher labels as "גרופטו של 3 צלילים". The app already uses גרופטו correctly for the ornament: written.ts:256, :266; ornaments.ts:30; keysRead2.ts:205; topicsWritten.ts:1424. Reading the 12 lines against their notes:

| Line | en / he today | What it is | גרופטו? |
|---|---|---|---|
| content/mini/path.ts:1328, :1330 | "a turn — up and back" (plays 60 62 64 62 60) / "סיבוב — למעלה ובחזרה" | a contour (an arch) | **no** |
| engine/drills/generate.ts:1829 | "pivots: 1-3-5-7 up, **turn on the octave**, down" | a change of direction (Harris pivot) | **no** |
| engine/runCatcher.ts:33 | "Turn up" [0, 2, 0], "Turn down" [0, −1, 0] | 3-note neighbour figures | **no** (a gruppetto has 4–5 notes) |
| engine/gameTiers.ts:734 | "3-note turns" (Run Catcher level 1 = the line above) | the same | **no**: "גרופטו של 3 צלילים" contradicts itself |
| runCatcher.ts:34 "Full turn" [0, 2, 0, −1, 0]; :36 "Turn into a run"; licks.ts:202 and generate.ts:4768 "triplet turn(s)"; gameBadges.ts:46 "Quick Turns"; gameTiers.ts:735; harrisLines.ts:62 | — | ornament-like turns | yes |

- Shipped as written, the Hebrew lessons would call an up-and-back arch and a change of direction by the name of a specific ornament. That is a wrong term in teaching text, and the owner's rule is "only verified theory".
- G7's new סיבוב rule forces a rename of every one of these lines, so the inventory's target decides what ships.

**Fix.** Split the class in S.3:
- ornament → "גרופטו";
- contour turn → "קשת" / "עולה וחוזרת";
- change of direction → "מסתובבים באוקטבה" / "חוזרים מהאוקטבה" (physical turning, AL);
- 3-note neighbour → "צליל שכן מלמעלה / מלמטה", and the Run Catcher level 1 label "צלילים שכנים" (all native review).

Re-word §6.17's "גרופטו של 3 צלילים".

### R4. G9.5 contradicts the inventory it guards, and its Step test can't be decided mechanically

**The standards ladder gets three words.** One concept, the bassNiche2 standards ladder, is assigned three different words:
- §8.10: bassNiche2.ts:16–62 (the lesson) and badges.ts:885 → he **"סט / סטים"**, with en "tier" kept;
- S.3 R9: bassNiche2.ts:517–521 (the drill titles "Tier 1: …" / "דרגה 1: …") → **Stage / שלב**;
- G9.5: "if the en twin has a Stage-class word (stage, **tier**, rung, ladder level), the he must use שלב, and the en must say Stage".

So §8.10's own target ("Tier one is the blues…" / "סט 1 …") fails G9.5, and the learner sees "Tier" or "set" in the lesson, "Stage" on the drill and "סט" on the badge. My scan finds 17 same-line pairs with en stage / tier / rung and no שלב in the he: 14 are this ladder, plus sound.ts:121 ("A mix is a stage" / "במה", AL).

**The Step test isn't decidable.**
- G9.5's Step arm fires on "a Step-class word (a path step, a numbered method step)", which is a sense, not a pattern.
- Read literally (`\bsteps?\b`), it fires on **597** same-line pairs whose he has no צעד: "half step" / "חצי טון", "whole step", "by step"…
- The AL lists only procedural prose.

**Fix.**
- Pick one word for the standards ladder (Stage / שלב, or set / סט with en "set") in §8.10, S.3 and badges.ts:885 alike. Then name the exception in G9.5's AL, or drop "tier" from G9.5's Stage class.
- Define the Step class as a pattern: G7's numbered Step patterns, plus `next step`, `steps of Unit`, `step one|two|…` in UI files, with scale "half / whole step" and "by step" excluded by pattern.

### R5. The round record behind the cooldown, resume and 7-day rules is defined nowhere: `ax:ear:log:round` holds only ids, "union"

§3.2 condition 4 and §3.3 depend on per-round state:
- **k** = "the count of **failed or closed** round ids", so the outcome is needed;
- "only trials **newer than that round**", so a time is needed;
- resume "keeps its LLR and its answered items", so the LLR and the item count are needed;
- "a **resumed** round abandoned again is a fail", so a resumed flag is needed;
- "open > 7 days closes", so the start date is needed.

§3.3 "Ids" stores only `ear:<area>:<t>:<localDay>` "in `ax:ear:log:round` (union)". A union of ids can hold none of these. Across devices, a union can't express the state change open → failed or closed. So a round abandoned on one device and resumed on another may never count as "abandoned again", and the cooldown never starts.

That is the policy G8-i tests, and the bound R1 relies on.

**Fix.** Define the record, for example `{id, area, t, startAt, state: 'open'|'resumed'|'passed'|'failed'|'closed', llr, n, lastAt}`, with this merge per id:
- state by precedence: open < resumed < {passed, failed, closed};
- max of n and lastAt;
- llr from the record with the larger n.

Add a two-device G8-i case.

---

## Minor notes

- **m1. Version pins are stale at the spec's own commit.**
  - TV v21 (`f982a898`) and BADGES v11 (`7c5af77e`) were committed **before** PM v8 (`58ef7831`), yet the header, §3A.8, §10.1, §10.3, A-TV and A-BADGES pin TV v20 and BADGES v10.
  - "No `src` … change since `9285313b`" is false since 0.150.3 (`1c82cbd4`: cloud.ts, courseStart.ts +2, version.ts). This is harmless: courseStart.ts after :154 is cited by symbol, cloud.ts is not cited, and the new changelog entry ("voice level test", "מבחן הרמה") is covered by §8.11's trim.
  - BADGES v11 already knows PM v8 points (BADGES:10, :356).
- **m2. §14 is stale.** It still says Q1 "is closed … option (b), the 4-rounds-per-365-days cap, plus (c)". v8 has no cap.
- **m3. Pointers to files that aren't committed.**
  - docs/AUDIT-FRESH-ITEMS.md (AF, the source of phase E0 = "AF B.4", and of the rows marked "as listed (AF B.4 rows)") is **untracked**.
  - SPEC-EAR-INTELLIGENCE exists only as `docs/SPEC-EAR-INTELLIGENCE.he.md`; its "§4.6" is item 6 of §4.
  - Commit AF, and name the file.
- **m4. The time gate as stated.**
  - The median ≤ 30 holds outside the sparse cell.
  - But "P(promoted in 90 days) ≥ 0.88" is false in 6 honest cells of gate12's own output: 3-choice 3 days a week, 5 a day, carry-over 0.878 (never quits) and 0.859 (quits when losing); 4-choice carry 0.870; open answers pure losing 0.877, carry losing 0.854, two-choice 10 a day losing 0.876.
  - "Quits when losing" is undefined in the spec. gate12 quits only at LLR ≤ 0.6 · ln(β/(1 − α)).
  - A learner who leaves as soon as LLR < 0 after item 5 (a fail by §3.3's own rule) has median **35 days** at 3-choice, 3 days a week, 5 a day, carry-over (P 0.77; my model, 20 000 learners).
  - Define the policy, and state the figure.
- **m5. The fingerprint for voice.** `VocalItem` has no key: its `steps` are offsets from the first note, resolved into the singer's range (vocal.ts:702–710). "(pitch − tonicPc(s.key))" is undefined for row 3 (§3A.1 voice row, G8-j). State the basis (the first note, or the item's resolved tonic).
- **m6. What the fingerprint collapses.**
  - mod 12 also merges register and direction: P5 up and P4 down, unison and octave, a 3rd and a 10th get one fingerprint. So a different interval item can read `ear-known`. This is conservative, but say so, or add the step-sign contour (round 6's optional R3 fix).
  - The opposite holds for `family:level:`. The same material in two families or levels is fresh **twice**, which is liberal, not "conservative" as §3A.1 says. Either state that, or key shared banks (the `*-phrase` licks) by material.
  - Verified: G8-c's fixtures hold on the real generators. `k-ear` 10 (op 0, 1), `k-ear` 11, and `b-read` `nashville` / `chartroots` give equal fingerprints in keys 0, 5, 7 and 11. `k-ear` 2 differs per key (key-seeded).
- **m7. G7's Step lookahead** still misses "Step 2, then …" and "Step 2. Play it again" (comma and period). No current string has them; add `,` and `.` or a fixture.
- **m8. H2 §1.14 is still contradicted after A-H2-4.**
  - Its third guard, "theory and exam-prep evidence still moves the Ear level", conflicts with §3.1 ("no other way to get an Ear level").
  - Its "head-based sight-singing … never the Ear course skills" conflicts with §3A.2 row 3 (a fresh sung fixed melody is credited).
  - A-H2-4 should strike or qualify both.
- **m9. DA v12 (in progress) asks PM for two things** (DA:66, :1321, :1323):
  - the **cold-round** rule (a round only as an Ear session's first block; a declined round waits for the next session's start);
  - "Offered … at most one session later", where DA measures ≤ 2 sessions at 1×.

  PM §3.3 states neither yet.
- **m10. The worst-case size is given twice, differently:** §8.5 "worst case measured 9 058 B", §2.10 "8 362".
- **m11. Undefined terms and classes.**
  - "The locale's grade-hint word" (G9.1, G9.6, S.4b "→ the grade-hint word") is defined nowhere: `LEVEL_TERMS` has six columns, and the hint copy names only the board.
  - S.4b "other 26" includes de "Stufenleiter" for "ladder", which is a Stage sense, not the loudness AL.
- **m12. Twin pairing.** G7's סיבוב rule and G9.5 need the en twin. 43 he סיבוב strings have no same-line twin: the `TX = { en: {…}, he: {…} }` objects (BeginnerShell.tsx:87–103, GuideToneRunner.tsx:47–65). Say that twins are paired by object key.

---

## Round 6 status

| Item | Status |
|---|---|
| R1 3-choice gate | **Fixed.** k = 3, 4, 5 and open answers are in the matrix. Readiness is P(q ≥ 0.70). My model: 3-choice 6.15 %, 4-choice 3.56 %, 5-choice 2.48 %, open answers 0.27 %. Policies at 3-choice: losing 4.3 %, calls 4.9 %, ahead 4.0 %, all ≤ never-quits. **New gap: R1 here** |
| R2 lockout | **Fixed.** The growing cooldown is in. Learning learner: 99.5 % (3-choice, 7 days a week, 20 a day), 99.9 % (3 days a week, 10 a day, two-choice), 100 % (open answers). Sparse cell median 37 (spec 35–37) |
| R3 fingerprint | **Fixed.** Verified on the real generators (m6) |
| R4 A-SM-9 | **Fixed.** It replaces SM R3 (a) and (b) cleanly. R3 (c) and (d) and `channelLog.shape` stay consistent with §3A.1's `defaultChannel` |
| R5 G7 on values | **Fixed.** Keys only; the de "Level 3" fixture |
| R6 de / Degree | **Fixed for de.** `/stufe/i`, and I reproduce the census: 662; degree 279, level 261 (54 compounds), step 49, tier 18, grade 15, stage 9, rank 5, other + loudness 26. **G9.7 is broken outside de (R2)** |
| R7 Step pattern | **Fixed.** "Step 1: …" and "Step 12 of 20" match; rush.ts:242 doesn't (residual: m7) |
| R8 סיבוב | **Classified.** I count 110 lines (111 strings); every one is cited by line or by file. **The turn class is mis-sensed (R3)** |
| R9 pairs | **Inventoried, and PracticeKeys.tsx:374 is LW.** **G9.5 conflicts with §8.10 and is undecidable for Step (R4)** |
| R10 A-H2-7 | **Fixed.** It cites §3.2 conditions 2–4 |
| m1 | Recurs (m1 here) |
| m2–m11 | Fixed. m10's "conservative" wording is half wrong (m6) |

**Checked and sound:**
- **The S.1 level inventory.** Every he level line is cited. The 41 en lines not cited are all tokenizer artefacts (code inside templates).
- **S.3.** The stage / round / he stage / he round / he step hits are all cited, and all 103 סבב lines are classified (courseStart.ts by symbol).
- **Pattern fixtures.** G4's prepositions and bare pattern, G2-a2 with "במאסטרינג", and G7's he Round / Step / Stage patterns behave as §9 says.
- **TV v21 §4.2 and BADGES v11 §10** contain every symbol §3A.8 lists.
- **DA v12** quotes PM v8 §3.3 verbatim.

## Verdict

**NOT CLEAN.** There are 5 blockers and 12 minor notes.
- **R1:** the gate breaks under any practice/round difficulty gap. It needs balanced, per-exercise readiness and heterogeneity cells in the ship gate.
- **R2:** G9.7 for ja / ko / zh, and the missing non-de census.
- **R3:** גרופטו on non-ornament turns.
- **R4:** G9.5 against §8.10's bassNiche2 "סט", and the undecidable Step class.
- **R5:** the round record.

Scripts and outputs are in the scratchpad folder `r7rev/`: `sim.py`, `runA.py`, `advA.txt`–`advD.txt`, `scan.py`, `pats.py`, `fixtures.py`, `vt/fp.test.ts`.
