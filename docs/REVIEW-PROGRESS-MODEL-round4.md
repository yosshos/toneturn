# Review: SPEC-PROGRESS-MODEL v4, round 4

**Reviewer.** Independent. I read the spec cold on `f49c0ee4` (branch `redesign-v2`). No `src/` or `supabase/` file has changed since `9285313b`, and there is no working-tree change in `src/`, `supabase/` or `public/i18n`. Since v4 was committed, **TV v10 has landed (`3d3adee9`)**.

**Method.**
- **Scans.** I wrote my own literal scanner (`'…'`, `"…"` and `` `…` `` strings; comment lines skipped; interpolations replaced by "0" as G7 does; a case-sensitive id filter). It covers `src/**/*.{ts,tsx}` without `measure/sim`, `dev/`, `version.ts` or tests. Every guard regex in §9 ran over the same strings. I diffed the hits against every `file:line` the spec cites, and also scanned all 8 catalogues.
- **Simulation.** I re-ran the SPRT with 40 000 runs per cell. I also wrote a 90-day learner simulation: 3 days a week; 5, 10 or 20 cold trials a day; §3.2 readiness exactly as written; the cooldown; fresh trials after a fail.
- **DB.** Read-only catalog and aggregate queries only.
- **Other specs.** H2 v20, DA v8, TV v9/v10, BADGES v2 and SM v7.

**Verdict: NOT CLEAN.** There are 9 blockers.
- The model core is still sound: the majority rule, `courseHW`, the epoch, grouping, the size limit and the profile-save split.
- The new round rules let a failing learner erase failures, so the false-promotion gate fails.
- The readiness formula has a literal reading that also fails the gate.
- The leftover inventory still misses one class (pp–ff as stage names in game copy) and the non-English catalogues.
- The de Level word collides with the scale degree.
- The Step word has three meanings in en and he.
- S.3 is incomplete, so G7 and G3 fail on legitimate text.
- Generated-item novelty depends on a field that does not exist.
- SPEC-BADGES v2's amendments to PM are not absorbed.

---

## Blockers (ranked)

### R1. An abandoned round is void with no cost, so a learner who quits when losing turns failures into retries

**Rule.** §3.3, "Abandoned": a round left before deciding is **void**. It stores no decision and no cooldown, and it is re-offered at the next Ear session.

**Why that matters.** Quitting a check that is going badly is the most natural thing a learner does (back button, app closed). Nothing distinguishes that from a phone call.

**Simulation** (4-choice, true q 0.5; the "quit-when-losing" learner leaves once item ≥ 6 and LLR ≤ 0.6·ln(β/(1−α))):

| Policy | Pass | Fail | Void |
|---|---|---|---|
| Never quits | 9.1 % | 90.9 % | 0 |
| Quits when losing | 7.8 % | 6.5 % | 85.7 % |

- Because a void is retried at the next session, the chance of passing before a fail **once ready** is 7.8 / (7.8 + 6.5) ≈ **55 %**, against 9 %.
- In my learner simulation, a q 0.5 learner reaches §3.2 readiness at least once in 90 days **44–64 %** of the time (5–20 trials a day).
- So the cumulative false promotion is about **24–35 %**, against the **< 10 %** ship gate (§3.3). The harness as specified simulates only completed rounds, so it would not see this.

**Fix.** Pick one:
- **(a)** An abandoned round keeps its LLR and its items, and **resumes** at the next Ear session with fresh items. A round open for more than 7 days is decided by the truncation rule on what it has.
- **(b)** An abandonment after ≥ 5 answered items with LLR < 0 counts as a fail (cooldown and fresh readiness).

Either way:
- add a G8-i case ("quit-when-losing never raises the pass rate above the completed-round rate ± 2 points");
- add the quit policy to the cumulative harness gate;
- keep "a call" safe through (a).

### R2. The §3.2 readiness formula has a literal reading that fails the gate, and it is not H2 §1.6's rule

**The ambiguity.** Condition 2 defines q = (s − 1/k)/(1 − 1/k), **floored at 0**. Condition 3 then averages **per-trial** `q_a`.
- For a 0/1 answer, a per-trial floored q is 1 when right and 0 when wrong. Averaging it gives P(correct) = g + (1 − g)·q, so the guess correction disappears.
- My 90-day simulation, true q 0.5, 4-choice, everything else as written:

| Reading | 5 / day | 10 / day | 20 / day |
|---|---|---|---|
| Correct the weighted mean (no per-trial floor) | 4.7 % | 6.0 % | 5.8 % |
| Per-trial floor (the literal text) | **8.5 %** | **17.5 %** | **18.0 %** |

  The first row reproduces round 3's 2.9–6.5 %. The literal text fails the < 10 % gate. At q 0.75 both readings promote within 90 days.

**Raw counts ignore trial weight.** `n` = the raw trial count. So a two-choice trial (weight 0.25), an aided one (0.5) or a row-4/6 carry-over trial (0.5) adds a full trial to `n` and to `n_eff`, and certainty grows from low-information trials.

**Not H2's rule.** §3.2 says the effective sample follows H2 §1.6, "applied to the discounted record". But it sets `n_eff = n / deff` over the **raw** n, and its parenthesis rejects the discounted reading.
- H2:198 says the design effect is computed from the raw counts "**and applied to the discounted counts**".
- PM's rule may be the right engineering choice (it passes the gates; H2's reading would demand q ≈ 0.9), but it is a change.
- A-H2-7 lists the thresholds and the fresh-trials rule, not this.

**Fix.**
1. Write q per trial **without** the floor (q_a = (s_a − g_a)/(1 − g_a), which may be negative), and floor only p̂.
2. Make `n` = Σ trial weights (not the raw count), and `m_d` = weighted trials per day.
3. State in A-H2-7: "Ear readiness uses n_eff from the weighted raw counts with a recency-weighted p̂, not H2 §1.6's discounted-count posterior (reason: §3.3 harness)".
4. Add a harness fixture with two-choice-heavy and carry-over-heavy learners.

### R3. pp–ff still shows as a game stage name in game copy; none of it is inventoried, and G4 misses most of it

P7 retires pp–ff as a level everywhere outside Touch drills and notation. These visible strings name **game tiers** by dynamics. None is in §8.9, §8.2's 24 `dyn` sites, S.1 or S.2:

| Site | Text (en / he) | Shown |
|---|---|---|
| engine/gameTiers.ts:434 `OPENS` | "Opens at mp" / "נפתח ב־mp" | every advanced game card (`minTier: 'mp'`, :435) |
| ui/ChangesCrossword.tsx:22, :48 | "root, quality and, from mp, the bass" / "ומ־mp גם הבס" | game blurb |
| ui/HearPlay.tsx:136 | "From f, after a count-in …; ff climbs to bebop lines" / "מ־f — … ב־ff" | Play It Back blurb |
| ui/BhInTime.tsx:41, :72 | "from f a half step may lead into the next note" / "מ־f מותר חצי טון" | game rule text (S.1 lists :43, :65, :74, :96 only) |

**Guards.**
- G4's static rule looks only at JSX children, `aria-label` and `title`. `OPENS` is an `L()` call in an engine file, and the blurbs are object values, so none is static-checked.
- `/\b(pp|mp|mf|ff)\b/` cannot see a single "f" ("from f", "מ־f").
- The render rule catches them only if those cards are in the render set.

**Fix.**
- Add these to §8.9: "Opens at Stage 3" (`stageLabel`), "from Stage 4", "Stage 6 climbs…".
- Add an S.2 **pp–ff scan**: `(at|from|to|until|past)\s+(pp|p|mp|mf|f|ff)\b` and `[בלמ]־(pp|p|mp|mf|f|ff)\b` in strings, excluding pitch names. My run finds 69 raw hits; all but these 7 are note names (F, "to F") or lesson prose about real dynamics.
- Extend G4's static rule to every string in `gameTiers.ts`, game blurbs (`tx.blurb`) and `L()` calls, with single `p` / `f` after a preposition.

### R4. The per-locale term table: de "Stufe" is the German word for the scale degree

**Evidence.**
- de.json has 587 values with "Stufe". At least **268** are the scale degree ("1-2-3-5-Zellen von jeder Stufe", "Beginne mit der 2. Stufe", "in Stufen denken", "Welche Stufe?"), plus "Dynamikstufen".
- In German theory "die V. Stufe" is *the* degree term (Stufentheorie). In this jazz and theory app, "Stufe 3" (D8's skill level) and "die 3. Stufe" (degree 3) would sit on the same screens: the Degree row of §1.1 broken in de.
- G9.1 compares only the five progress words, so it cannot see this.

**Verdicts on the other words** (needs a native check where marked):

| Locale | Level | Stage | Round | Step | Place | Note |
|---|---|---|---|---|---|---|
| he | רמה ✓ | שלב ✓ | סיבוב ✓ (the standard game round; keeping סבב for the chorus is right) | צעד: see R5 | מקום ✓ | |
| de | **Stufe ✗** (degree) | Etappe (acceptable; native) | Runde ✓ | Schritt (also a melodic step, as in en) | Platz ✓ | |
| fr | Niveau ✓ | Palier (native) | Manche ✓ (already used 42×) | Étape ✓ | Place ✓ | |
| es | Nivel ✓ | Etapa ✓ | Ronda ✓ | Paso ✓ | Puesto (native; "Posición" is more usual) | |
| pt | Nível ✓ | Etapa ✓ | Rodada (pt-BR; confirm the variant) | Passo ✓ | Posição ✓ | |
| it | Livello ✓ | Tappa ✓ | **Turno** (native): "turno" already means a turn / "a turno" (alternately), e.g. "a ogni turno" in improvisation; it.json uses "Round" 24× | Passo ✓ | Posizione ✓ | |
| ja | レベル ✓ | ステージ ✓ | ラウンド ✓ | ステップ ✓ | 順位 ✓ | |
| ko | 레벨 ✓ | 스테이지 (native; 단계 is common) | 라운드 ✓ | 스텝 (native) | 순위 ✓ | |
| zh | **等级** (native): contains 级, which zh.json uses both for the scale degree (二级, 五级, 音级) and for exam grades (ABRSM 5 级), so a hint "≈ ABRSM 5 级" sits beside "等级 5" | 阶段 ✓ | 回合 ✓ | 步骤 ✓ | 名次 ✓ | |

**Fix.**
- Use de Level = **"Level"** or **"Niveau"** (native to choose). Keep Etappe, Runde, Schritt and Platz.
- Add **Degree** (and the grade-hint word) as a sixth column of `LEVEL_TERMS`. Extend G9.1 so the Level word is distinct from, and not a substring of, the degree and grade words (fixtures: de Stufe, zh 级).
- Add it, zh, ko and pt to the native-speaker list beside ja, ko and zh.

### R5. "Step" has three meanings, and G9.3 fails on the spec's own Level 0 name

**Level 0 is named with the Step word.**
- `LEVEL_WORDS.first` = "First steps" / "צעדים ראשונים" (de "Erste Schritte"). It is a **Level** key.
- G9.3: "A value of a Level key … must not contain the locale's Stage, Round or Step word." That fails on en, he and de.

**A theory meaning.** In en and he "step" is also a scale step or melodic step:
- en: "every step of the scale" (theoryCore.ts:98, :134, :199, :318; path.ts:784, :1264; theoryEar.ts:955; instrumentCore.ts:57; jazzEar.ts:291; verifiedContent.ts:148; soulStyles.ts:319 "the bass steps 4–♯4–5");
- he: צעד appears in **456** string lines, mostly "צעד בסולם", "צעדים וקפיצות", "בצעדים קטנים", glossary "הצעד הקטן".

**A path meaning.**
- ItemHead.tsx:157 "In your path · Unit {n} · step {n}" / "במסלול · יחידה {n} · צעד {n}";
- Workout.tsx:39 / :64; CourseStart.tsx:436 "The next step of the course";
- badges.ts:1122 "every step of a path unit".

D1 defines Step only as "inside one session or guided activity", and §1.1 calls that its "only meaning". G7's en `step(s)?\s*(\d|of\b)` hits the theory lines above (about 12 false positives), and ItemHead.tsx:157 is unclassified.

**Fix.**
- Widen D1's Step: "a numbered step inside a session, a guided activity **or a path unit**".
- List "First steps" (Level 0) and the melodic step as **allowed other meanings** in §1.1, with G9.3 exempting `LEVEL_WORDS.first` and AL texts.
- Drop `of\b` for "step" in G7 (keep the digit and `\d+ of \d+`). Classify the theory lines AL and ItemHead.tsx:157 as Step.

### R6. S.3 is incomplete, and G7 and G3 still fail on legitimate text

My run of G7's stage / round / step patterns gives 70 en and 43 he hits, plus 28 he Stage hits. These are not in S.3 and would fail G7 in fail mode:

| Site | Text | Should be |
|---|---|---|
| game/content.ts:537–649 (≈ 35 en lines; he twins :537–:649) | "Round {n}. Which note is …" / "סיבוב {n}. …" (the quick-game question prompts) | Round (`roundLabel`) |
| game/narration.ts:52 | "Round {n}. {q}." / "סיבוב {n}." | Round |
| ui/BeginnerShell.tsx:84; ui/GuideToneRunner.tsx:49 | "להמשיך · סיבוב {n}" (+ en) | Round |
| ui/PeakHunter.tsx:100; ui/NameTune.tsx:38; ui/TuneUp.tsx:50 | the he twins of the S.3 en lines | Round |
| ui/ItemHead.tsx:157; ui/CourseStart.tsx:436 | path step | Step (R5) |
| engine/rush.ts:242 | "a half step ${…} the root" → "half step 0" | a false positive **created by** replacing the interpolation with "0" |

**Other false positives.**
- **"Kept" is not allowed.** S.3 classes familyBass.ts:52 and :205 ("השלב של…", "הוא שלב של סבולת") as "kept". But G7 passes a match only in levelLabel.ts or for a `LEVEL_WORDS` / AL **text**. "Kept" is neither, so both fail. :205 is prose ("a stage of endurance"), not a Stage.
- **G3 has no AL allowance.** Its last rule fails any text node with the G7 Hebrew pattern outside the data-attributes. voiceCourseText.ts:149 `chorus: 'הרמת הפזמון'` (lift, AL in S.1) renders on the voice course page, which is in the render set. So G3 fails there.
- **Three lift texts are unlisted.** content/mini/keyMoves.ts:20, content/mini/skills.ts:215 ("ההרמה הלידית") and engine/drills/keyMoveDrills.ts:382 ("וההרמה הפופית") match G7's Hebrew level pattern and are in no S.1 class.

**What checks out.** The S.1 level scan itself is now complete for `src`. All 368 listed lines are real hits. The only other hits are 9 class lists, 14 already-named artefacts, interpolation fragments and the 3 lift lines above.

**Fix.**
- Add the rows above to S.3, and give G7 a "kept / AL" class by text (as for S.1 AL).
- Give G3 the same AL-text allowance as G7.
- Replace interpolations with a placeholder G7's number patterns cannot match (for example "N" for words, and test numbers separately), or skip `step` / `round` before an interpolation.
- Add the three lift lines to AL.

### R7. Generated-item novelty (`time-fresh`, the shape key, the seed high-water) rests on a `spec.seed` that does not exist

**What §3A.1 says.**
- shape key = `patternIdOf` + seed;
- `time-fresh` = a generated rhythm "drawn from `spec.seed`" with the seed above the family's high-water;
- generated items are judged by the seed high-water alone.

**What the code has.**
- `DrillSpec` (types.ts:358–388) has **no `seed` field**.
- Generated drills are keyed by `option` within fixed pools. For example drums.ts `genRead`: `READ_KIT[op]` at level 5, and otherwise `rnd(\`${s.kind}:${op}\`)`, so the material is a deterministic function of (kind, option).
- No code mints a growing seed. So "the seed is above the high-water" has no definition.
- Read literally with `option` as the seed, a family's items are fresh once each and never again. Rows 4 and 6, and generated row-2 items, decay to first exposure.

PM claims E0 is buildable (R9, round 2). For row 6 the "E0 scan" is deferred, with no stated outcome if no time family generates rhythms.

**Fix.** Define the novelty source per generator:
- either E0 adds `spec.seed`, minted monotonically per (family, level) and threaded through each generator that can vary material (list them);
- or the spec states that pools are fixed material (`channelSeen`, first exposure), and that a row whose families all use fixed pools is **inactive** until a generator exists.

Then:
- name the outcome for row 6 if the E0 scan finds none;
- make G8-k / G8-l fixtures use the real item ids.

### R8. SPEC-BADGES v2's amendments to PM are not absorbed

SPEC-BADGES v2 is committed (`62eb9477`). PM v4 still calls it "in progress" (:29) and "being written" (:137, :882).

**A-PM-3, the per-take test flag (BADGES §10, :905–922).** It goes into **PM phase E0**:
- `TakeOpts.test` / `RatingEvent.test`;
- readers skip test events;
- test time leaves the ledger.

PM's E0 row (§11) and §3A.1 never mention it.
- PM §3.2 says "the level test" never counts toward readiness, but nothing in PM marks a level-test take.
- The level-test takes go through `drillEvents` at Drills.tsx:3359 and :3424, the same call sites G1-m touches.
- So E0 would ship `ch` without the flag, and `ear-fresh` level-test answers would feed readiness.

**A-PM-4, `allAreas`.** BADGES defines it as "Every area" / "כל התחומים", and its L04 renders `LEVEL_WORDS.allAreas · levelLabel(1)` (BADGES:216). PM §2.5 defines "Every area at Level {n}", so L04 would render "Every area at Level 1 · Level 1". BADGES also adds `levelsFamily` ("Levels" / "רמות"), which PM's `LEVEL_WORDS` lacks.

**A-PM-5 / 6 / 7** (badge-shelf render set, the `L01:` … ids, the First-steps card rule) are not reflected either. §6.12 point 4's `BadgeTone` row is moot under BADGES.

**Fix.**
- Absorb A-PM-3 into §3A.1, the E0 row and G8 ("a level-test `ear-fresh` take writes no Ear skill and no readiness trial").
- Settle `allAreas` in one place (BADGES' plain "Every area", or L04 calling `allAreas(1)`); add `levelsFamily`.
- Absorb A-PM-5 to 7 and update the version references.

### R9. A-DA misstates DA, and DA's note for PM v4 is not applied

**Where the extra minutes come from.**
- A-DA says the minutes past 3 "come from the day's F first and then from the segments' caps, as DA §3.6 already does".
- DA:298 says something else. The difference from 3 minutes comes from "the session's last segment, within that segment's floor and cap, and any rest is time past T". F funds only the planned 3 minutes (DA:299).
- As written, a builder of DA's ledger and a builder of PM's round would fund the overrun differently.

**The "Offered" wording.**
- DA Appendix D (DA:1326) asks PM v4 to read §3.3 "Offered: at the next Ear session" as "**the next Ear session with room**, at most one session later". DA's harness depends on this.
- PM §3.3 still says "At the next Ear session after readiness".

**Fix.** Quote DA:298's funding rule in A-DA, and change §3.3's Offered row to DA's wording. (The abandoned-round addition is still needed, as R1 revises it.)

---

## Minor notes

- **m1. Stale constraint size.** §8.5 still reads "`toneturn_profiles_course_levels_shape` … 512 → 4096". §2.10 and §10.2 say 16 384.
  - Live: the constraint is still `pg_column_size(course_levels) <= 512`.
  - My worst case with 16-character axis ids (6 courses × 12 areas, every field) measures **9 058** bytes binary. That is under the 12 288 trim line and the 16 384 limit, so R7 is fixed in substance.
- **m2. Stale word list in §2.1.** It says `LEVEL_WORDS` is "the only home of the words Level / רמה / Stage / שלב / Round / סבב". It should say סיבוב and צעד: D1 moved Round to סיבוב, and סבב is the chorus.
- **m3. Figures that are off.**
  - S.0 says DF 5; the list has 4.
  - §11 phase 5 says "187 ST lines in 78 files"; S.1 has 197.
  - §3.3 says "p90 of items = 30 in every cell". False at q 0.4 (4-choice p90 = 20) and for open answers.
  - "11–33 % of rounds reach item 30": 4-choice q 0.4 gives 2.9 %.
  - "Mean ≈ 3.0–3.3 min": my cells give **2.7 min (q 0.5) to 3.5 min (3-choice q 0.7)**. DA's "2.5–3.5" is closer.
  - The max is 5.8 min at 11 s, but §3.3 allows quick items up to 12 s, which gives 6.3 min. Say "about 6" covers it, or cap the item at 11 s.
  - The SPRT rates themselves reproduce within ± 0.4 points in every stated cell.
- **m4. Stale TV references.**
  - PM cites TV v8 (Inputs, A-TV) and "TV v7" (§10.3 :1462). TV v10 is committed.
  - TV v10 absorbs A-TV-1, but its Ear hint gate (TV:390, :1006) names only the reliability gate. It lacks the [S] basis and `levelHint()`.
  - TV:794 calls the shape `{l, a}`, not `{l?, u?, a}`.
  - TV v10's projected `course_levels` in `toneturn_my_classes` (≤ 512 B a student, TV:80) should be named in §10.3.
- **m5. H2.**
  - H2:488 ("SPEC-EAR-INTELLIGENCE governs the Ear level itself") needs an A-H2 line now that PM §3 governs it.
  - H2:489's "weighted by trial difficulty" vs PM row 2 "full weight": say the difficulty weighting stays.
- **m6. SM.**
  - A-SM-2 should list SM's own "בדרגה הזאת" strings (SM:513, :754, :762, :763; PM §6.2 already rewords them).
  - SM Q11 (Ear rank needs a linking study; SM:885, :1057) and SM-ZERO-2's "placed: T…" (SM:829) need retiring or rewording.
- **m7. A-BADGES contradicts §6.12.** It says "Stage numbering = game tier index (pp = Stage 1)"; §6.12 says "index + 1". Also:
  - BADGES F10 / F18 render vocal and scat "{level}", which D1 makes Stage;
  - BADGES' challenge card says tiers I · II · III, while D4 says I–IV. Confirm the count.
- **m8. Uncited metal title.** badges.ts:1168 "Gold Rush" / "הבהלה לזהב" / "Reach gold in a monthly challenge." is not in §6.12's rename table (only "Golden Trio" and the art key are).
- **m9. The new channels have no labels.** `played` and `time-fresh` need `channelLabel` text and a rule for `ChannelTally` (channel.ts:36), the ProgressOverTime channel card and assignChannel.ts:45. Or say they are never shown.
- **m10. Real dynamics lessons.** The dynamics lessons (ad.ts:315–549, glossary.ts:802–803, drumsCore.ts:120/:134, voice.ts:292/:757) legitimately show pp–ff outside Touch. U2 and G4's render rule need an AL for them.
- **m11. A Hebrew word reused.** D2's milestone "בדרך" also appears in "נפתחות בדרך" (§6.6) and in G3's status pattern. That is harmless, but give it a fixture.
- **m12. Keep the generators.** `bass-shapes` generates from `fret-chords` 6–7 and `fret-scales` 5 (topicsInstrument.ts:596, :608). "Leave Ear; no path" must keep those `TOPIC_GEN` entries. Say so in §3A.5.
- **m13. A weak readiness filter.** A q 0.5 learner reaches readiness once in 90 days 44–64 % of the time, so the round carries almost all of the gate. Report P(ever ready) in the harness output too.

---

## Round 3 status

| Item | Status |
|---|---|
| R1 bare "Level" | **Fixed.** All 10 lines are classified. App.tsx:4332 and profile.ts:209 are in §6.18. The bare-'Level' fixture is in. S.1 is complete for `src`: all 368 lines are real hits, and nothing real is missing except 3 lift AL lines (R6) |
| R2 per-locale words | **Partly.** D8, G9, and de / ja in U4 / U15 are in. The de Level word collides with the degree (R4). The catalogues outside `LEVEL_WORDS` / S.1 are unguarded: values with the locale's Level word whose en key has no "level" number de 396, fr 41, es 25, pt 54, it 29, ja 4, zh 17. For example es "Cinco niveles de temas" (Stage sense), pt "Riffs de baixo até o nível 3" (grade) and fr "s'adapte à ton niveau". Add a G9 step: every catalogue value holding the locale's Level word must come from a `LEVEL_WORDS` key, an S.1 LW line or a per-locale AL text. Part of R4 |
| R3 guards on legitimate text | **Partly.** `LevelText`, G7 by text and the של boundary are in. S.3 is incomplete, "kept" lines fail, and G3 lacks the AL allowance (R6) |
| R4 seeded round | **Fixed** (readiness required; G8-g has accuracy). The readiness formula itself is ambiguous (R2) |
| R5 round length | **Mostly.** One time model and one copy figure. My SPRT reproduces the rates. The figures are slightly off (m3), A-DA misquotes DA (R9), and the void rule opens R1 |
| R6 carry-over routes | **Partly.** Row 4 = `READ_FAMILIES` + `d-notation` / `d-indep` staff is correct against channel.ts:17 and drums.ts. Vocal.tsx:1144–1150 are the right builders (they build items with `skill` / `tags`, not `drillEvents`). Row 6 and generated freshness rest on a missing `spec.seed` (R7) |
| R7 size | **Fixed.** 16 384; the cleaner trims at 12 288; `toneturn_set_profile` (live: one UPDATE writes `course_levels` with the rest) is split by step 2b. One stale row (m1) |
| m1 G2-c | Fixed. My run: every grade hit is classified; stageC.ts:198 passes by board |
| m2 G7 Hebrew prefixes | Fixed. It now also catches "ההרמה" (R6 lift lines) |
| m3 G2-e "gradually" | Fixed. No unallowed render-set hit |
| m4 property test | Fixed |
| m5 formula written | Written, but ambiguous (R2) |
| m6 per-k targets | Fixed. 3-choice 9.3 / 76.0, 5-choice 7.2 / 77.4 reproduce |
| m7 Melody T8 | Fixed |
| m8 half from hi | Fixed |
| m9 BADGES alignment | Partly (R8, m7) |
| m10 TV | Fixed in PM. TV half-fixed (m4) |
| m11 H2 second guard | Fixed. Quotes match H2:496–497 and rows 18.5-a/b |
| m12 daily peers | Fixed. Live: `toneturn_daily_peers(p_day date)` only; `toneturn_daily_results` has 0 rows |
| m13 `channelSeen` | Fixed in rule (R7 concerns the seed) |
| m14 loudness | Fixed. All loudness lines are OT; measureText.ts:212 is ST |
| m15 changelog | Fixed |
| m16 en twins | Fixed (§8.12) |
| m17 closed geography set | Fixed. It equals every `TOPIC_GEN` of topicsInstrument.ts except `play-back` (13 ids) |
| m18 Ear hint evidence | Fixed in PM (TV: m4) |
| m19 durations | Fixed (one figure) |

**Checked and sound:**
- **The census** (live, aggregates only): 3 profiles; 1 with `course_levels`; 2 with a rating; 2 `rank` rows; 4 non-integer `level` rows; 0 daily results. The largest stored `course_levels` is 49 B.
- **The live functions:** `toneturn_clean_course_levels(p jsonb)`, `toneturn_daily_peers(p_day date)`, `toneturn_report_rating(int, bool)` and the 8-argument `toneturn_set_profile`.
- **A-H2-4's quotes:** H2:490 and :496–497.
- **The prototype:** no stale Round, Step or minute words.
- **The model core:** the §2.3 examples and grouping.

---

## Verdict

**NOT CLEAN.** There are 9 blockers (R1–R9) and 13 minor notes.

- **The two Ear-gate blockers come first:** R1 (void abandonment) and R2 (the readiness formula). Each one breaks the false-promotion ship gate on its own.
- **R3–R6 are the leftover and word-sense work the owner cares about most:**
  - pp–ff game stage names;
  - de Stufe = degree;
  - the three meanings of Step;
  - the S.3 gaps and guard false positives.
- **R7–R9 are buildability and cross-spec alignment:** the missing seed, the BADGES amendments and the DA wording.
