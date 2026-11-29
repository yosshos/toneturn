# Progress model: one skill scale, effort apart, the Path as a level ladder (v7, 2026-11-30)

**Status.** v7. It applies the main session's decisions after v6 (`05b7e98b`): the one-year cap (option b, plus c because b alone left cells above 10 %), the time-gate exception, and A-PM-3 / A-PM-9 recopied from SPEC-BADGES v7 (`605a3f6a`). Changelogs: §0.8 (v6 → v7), §0.7 (v5 → v6), §0.6 (v4 → v5), §0.5 (v3 → v4), §0.4 (v2 → v3). Spec only: no code changed, nothing committed.

**Verified against HEAD `05b7e98b`** (no `src`, `supabase` or `public/i18n` change since `9285313b`).
- No `src/` or `supabase/` file has changed since `9285313b` (checked with `git diff --stat` at each round), so every earlier citation that a review did not flag still resolves.
- **Aligned versions:** DA **v10** (being written with this spec's round rules; **DA v10, not v9, is the aligned version**: committed DA v9 `afdb6cb3` still has the void rule at :317 and F-funding at :316). TV **v17** (`b168425c`). SPEC-BADGES **v7** (`605a3f6a`); its §10 amendments A-PM-1 … A-PM-9 are absorbed word for word (A-PM-3 in §3A.8 and phase E0; the rest in §13 A-BADGES). The coordinator's working-tree changes to cloud.ts, version.ts and package.json (keyset paging of the results download on `(completed_at, session_id)`) are not part of this spec; SPEC-BADGES D17's paged download is the reader PM relies on.
- Round 2's m1 drift is corrected.
- Every `file:line` comes with its symbol or the quoted text.
- **The full inventory is in this document** (§8 and Appendix S). Nothing points to git history or a scratchpad (R11).

**Visual reference (owner-approved).** `docs/prototypes/progress-model.html`, 8 slides:

| Slide | Shows |
|---|---|
| 1 | Board: three questions |
| 2 | Progress |
| 3 | Path ladder |
| 4 | Skill map |
| 5 | End of a take |
| 6 | Level-up moment |
| 7 | Friend / teacher view |
| 8 | Board: what leaves |

**Inputs.**
- SPEC-HOLISTIC-2 v20 (H2); SPEC-SKILL-MAP v7 (SM); SPEC-DAILY-ALLOCATION v10 (DA); SPEC-TEACHER-VIEW v17 (TV); SPEC-EAR-INTELLIGENCE v2 (EI).
- docs/RESEARCH-TOP-TIERS.md v13 (RT); docs/ANALYSIS-PATH-ROLE.md A+; docs/ANALYSIS-EAR-COURSE-OVERLAP.md (EO), model A.
- docs/AUDIT-FRESH-ITEMS.md R1–R5 and B.4 (AF); docs/research/AUDIT-6-LEVELS-EAR-JAZZ-VOICE.md (A6).
- docs/ANALYSIS-BADGES.md and **docs/SPEC-BADGES.md v7** (`605a3f6a`; owner approved its 4 recommendations; its §10 amendments A-PM-1 … A-PM-9 are absorbed here).
- The live-DB census from review rounds 1 and 2.

---

## 0. Decisions

### 0.1 Owner decisions (2026-11-29, binding)

| # | Decision | Where |
|---|---|---|
| P1 | **One skill scale: Level 0–8 per skill-map area.** "First steps" (0), then "Level 1–8" / "רמה 1–8", with a grade hint per instrument. No "Grade" or "כיתה" names. A level rises by H8 and never falls. Current form appears on detail views only | §1, §2 |
| P2 | **Course level** = the highest level a strict majority of counted areas have reached | §2.3 |
| P3 | **Ear: Levels 0–8** by content and a promotion round | §3 |
| P4 | **Elo is internal only.** The Ear pollution is fixed | §2.6, §3A |
| P5 | **Effort = XP, streak, league, Momentum.** No league seeding from rating. Momentum promotions are level-ups. XP "Level N" is retired | §4 |
| P6 | **The Path is a level ladder:** level sections, "you are here" markers, ✓ = introduced, technique nodes show item status, stars 4–5 retired, the seal without 5★, A+ | §5 |
| P7 | **Retired:** pp–ff as a level (it stays only in Touch drills), the band words, Bronze–Diamond ranks and their +100 XP, "Your ear's degree", XP Level N. "almost" as an item status becomes "near" / "קרוב" | §7, §8 |
| P8 | **A level-up moment** in practice feedback | §6.11 |
| P9 | **SM D10 is binding on every screen**, through one `axisLabel()` | §2.7 |
| P10 | **Badges stay and grow**, now specified in **docs/SPEC-BADGES.md**. The owner approved: 70 badges, **no badge XP**, hidden firsts, persistence measured by steady weeks and hours | §6.12 |
| P11 | **First Ear open:** "Level N ready" plus a short check. Passing gives that level and every level below it. A level is never copied across courses | §3A.4 |
| P12 | Playing back by ear on an instrument counts for **fresh material only** | §3A.2 |
| P13 | Playing harmony from chord symbols counts toward **Theory** only | §3A.2 |
| P14 | **Instrument-geography steps leave the Ear course.** The intent stands. The routing is corrected to the facts (§3A.5): they go with the instrument they belong to, and the coordinator tells the owner about the correction | §3A.5 |

### 0.2 Decisions this spec makes (UI and measurement; memory: ui-judgment)

| # | Decision |
|---|---|
| D1 | **Four progress words, one meaning each, in every locale (table D8):**<br>• **Level** (skill): "Level 3" / "רמה 3".<br>• **Stage** (a position in material: drill-family levels, vocal levels, game tiers, Encore challenge levels, teacher-assignable steps): "Stage 3 of 12" / "שלב 3 מתוך 12".<br>• **Round** (progress inside one game run: Rush, Flight, Name the tune…): "Round 2 of 5" / "סיבוב 2 מתוך 5". Hebrew uses **סיבוב**, not סבב, because סבב already means a chorus (a pass through the form) in the jazz lessons.<br>• **Step** (a numbered step of a **path unit**: "Unit 3 · step 4" / "יחידה 3 · צעד 4"). Hebrew uses **צעד**; שלב is reserved for Stage.<br>• **Counters with no noun** (R5): the session step counter, the practice-stage strip and numbered game instructions show only the count ("3 of 5" / "3 מתוך 5", "1 · the home note"), so they never collide with Step, Stage or Round.<br>• **Allowed other meanings, fixed by text:** the Level 0 name "First steps" / "צעדים ראשונים" (owner-approved) and the music term "step" / "צעד" (a scale or melodic step: "every step of the scale", "צעד בסולם", "צעדים וקפיצות") |
| D2 | **"First steps" units and families are renamed "Getting started" / "יוצאים לדרך".** Their milestone word becomes "under way" / "בדרך" |
| D3 | Level 0 shows no grade hint. Bars are drawn at most 92 % wide below the top |
| D4 | Award and monthly-challenge tiers show as I · II · III · IV. No metal and no "Master" word appears in any name |
| D5 | **A Level 0 rise gives no level-up moment and no XP.** It is one SessionEnd line. SPEC-BADGES v2 shows its **per-area "First steps" badge** as a badge card (one card per session, no XP) |
| D6 | Hebrew copy uses the plural |
| D8 | **The term table, binding for every offered locale.** `LEVEL_TERMS` (levelLabel.ts) fixes one word per sense and locale, plus the **Degree** word (the scale degree) as a sixth column. The Level word must differ from the Stage, Round, Step and Degree words and must not contain or be contained in any of them (G9.1). **Every non-en / he word is flagged for native-speaker review before its locale ships** (R4):<br><br>`locale: Level · Stage · Round · Step · Place · Degree`<br>en: Level · Stage · Round · Step · Place · degree<br>he: רמה · שלב · סיבוב · צעד · מקום · דרגה<br>es: Nivel · Etapa · Ronda · Paso · Posición · grado<br>pt (pt-BR): Nível · Etapa · Rodada · Passo · Posição · grau<br>fr: Niveau · Palier · Manche · Étape · Place · degré<br>**de: Level · Etappe · Runde · Schritt · Platz · Stufe** ("Stufe" is the German scale-degree word, so it cannot be the Level word; "Level" is usual in German apps)<br>it: Livello · Tappa · **Round** · Passo · Posizione · grado ("Turno" already means a turn / "a turno"; it.json uses "Round" 24×)<br>ja: レベル · ステージ · ラウンド · ステップ · 順位 · 度<br>ko: 레벨 · 스테이지 · 라운드 · 스텝 · 순위 · 도<br>**zh: Level · 阶段 · 回合 · 步骤 · 名次 · 级** (等级 / 级别 contain 级, the zh degree and exam-grade word; 水平 collides with 水平线, the staff lines; so zh uses the Latin "Level", as de does)<br><br>So in de the skill is "Level 3" and a drill's material is "Etappe 3 von 12"; "Stufe" keeps only the degree. The de entries that today use "Stufe" for an en "level" (236 values) are re-translated by class (App. S.4) |
| D7 | **Difficulty words:** "harder" / "easier", "קשה יותר" / "קל יותר" replace "level" in adaptive banter and difficulty pickers ("Choose topics and how hard") |

### 0.3 Not changed from v2

These were checked and found sound in round 2:
- the majority rule;
- `shownHW`;
- the R7 / R11 model;
- `AreaRec` and its size;
- the axis-id regex;
- `courseLevelOf`;
- the privacy row;
- `EAR_COURSE_SKILLS` = 21;
- the census;
- `stepLadder`;
- the moment and D6.

### 0.4 Changelog v2 → v3 (review round 2)

| Item | Fix | Where |
|---|---|---|
| R1 content "level" and other words | Re-scanned (Appendix S): **358 level-word lines in 121 files**, each classified (Stage / LEVEL_WORDS / difficulty / other meaning / retired / allowed). Puzzle medals, `aidsHint`, badge descriptions and "Diminished Mastery" are renamed. **G7 is case-insensitive and Hebrew-prefix aware.** G3 catches "N of M levels" and any level word outside `[data-level]` / `[data-stage]`. G2-c is case-insensitive, scoped to noun uses, with a board-name allowance | §8.7, §8.10, App. S, §9.3, §9.7 |
| R2 phase order | **Phase E (Ear levels) now runs before the screens.** An interim Ear state is specified anyway, and a phase-2 test renders Ear with no level source | §11, §3.6 |
| R3 pathMastery | Defined on the cap: strengthen eligibility by item status (technique leaves the queue only at `keys12`, so all 12 keys keep working); fade becomes `stale` on closed steps (re-queued, keeps ✓ and seal); `mastered` → `closed`; the `speed` need is deleted; G1-g covers literals 4 and 5 in any comparison | §5.2 |
| R4 round size | **A sequential round (SPRT), 10–30 items, about 16–20 on average.** Simulated pass rates: 8.9 % at q 0.5, 80 % at q 0.75. **After a fail, readiness must hold again on fresh trials, with a 3-day cooldown.** The cumulative harness target is false promotion < 10 % within 90 days at q 0.5, retries included | §3.3 |
| R5 grouping | A round at tier t draws only from exercises placed at t. Thin tiers group with their upper content-bearing neighbour, and a group pays its top tier **once**. A tier with no content of its own is never awarded separately | §3.4 |
| R6 legacy Ear | **Legacy evidence gives "Level N ready", never a level.** `basis: 'legacy'` and Ear provisional are removed | §10.1 |
| R7 the 7 steps | Facts corrected: `fret-chords` 6–7 and `fret-scales` 5 are bass content that duplicates `bass-shapes`, so they leave Ear and are **linked** to `bass-shapes` 1–3 by concept id and hidden. `string-notes` 1–4 is bowed-string content (`forPlays: ['strings']`), so it is **hidden** while no course offers strings. `inCourse` is fixed so an instrument-tagged or untagged instrument-geography step is never Ear. A guard is added | §3A.5, §9.8 |
| R8 H2 §1.14 | A-H2-4 now **states the widening**: H2 §1.14's "never write" sentence and its first guard are struck and replaced by the §3A.2 routes. G8-h is rewritten | §13, §9.8 |
| R9 E0 buildable | **Phase E0 = AF B.4** (`played` channel, shape-key `channelSeen`, seed high-water, `defaultChannel` rewrite, demo rule) plus the event channel. `ear-fresh` / `page-sight` are written only for novel takes, so **a transposed repeat is `ear-known`**. `drillEvents` gains `ch` at its three call sites | §3A.1, §11 |
| R10 guard false positives | Fixed with fixtures: the G2-e degree allowance; G2-h scoped to item-status contexts; metal decisions (puzzle medal renamed; frame colour, Wordle colour and gems allowed); typed label wrappers for G2-i; G4 Touch-family titles in `[data-touch]`; G1-f scoped (game `tierOfRating` → `eloToStage`); G7 step allowances | §9 |
| R11 inventory in doc | v1 §8.1–8.5 re-inlined with every correction; Appendix S holds the scan definitions **and the classified line lists** | §8, App. S |
| m1 | Drift fixed: generate.ts:6509–6510, Drills.tsx:2593, path.ts:1124, ladder.ts:185 | throughout |
| m2 | The rating readers are named | §10.2 |
| m3 | The constraint `toneturn_profiles_course_levels_shape` is altered; the cleaner drops `jazz` and `exam` and adds `drums` | §10.2 |
| m4 | Step 3 uses a jsonb predicate | §10.2 |
| m5 | Daily peers key on the existing `band` (same band, same day). The Ear ±1 filter is dropped | §10.2 |
| m6 | A seeded-cap mapping table, with a no-level rule | §3A.4 |
| m7 | Release holds under max(N at the last course level-up, N now) | §2.3 |
| m8 | `stageAFrozen` storage and merge; provisional compares against the shown level at the epoch | §2.2, §2.9 |
| m9 | `secured` stated truthfully, with n ≥ 5 required | §5.1 |
| m10 | The Ear hint is hidden everywhere until the reliability gate | §2.4 |
| m11 | The Ear seal rule | §5.3 |
| m12 | A-TV-1 extended: `almost` → `near` alias, the step reference, the teacher line governed by TV's privacy floor | §13, §4.4 |
| m13 | DA lag restricted to the counted set; lag 0 before the first take | §13 |
| m14 | Badge conflicts resolved, deferring to SPEC-BADGES | §6.12 |
| m15 | `LevelName` / `StageName` added | §2.1 |
| m16 | The G7 step allowance; stageC renamed | §9.7, §8.10 |
| m17 | `EAR_TIER` duplicate ids resolved | §3.4 |
| m18 | Seeded copy per source | §3A.4 |
| m19 | A course rise to Level 0 is silent | §2.8 |

### 0.8 Changelog v6 → v7 (main-session decisions after v6)

| Item | Change | Where |
|---|---|---|
| One-year figure | Option **(b)**: at most **4 rounds per (area, tier) in any 365 days**. With (b) alone, 360-day cells were still above 10 % (3 days a week: 10.5–11.3 %), so **(c) applies as well**: `n_eff` is capped at the Kish size of the recency weights (≈ 29). Re-simulated with `gate10`, 40 000 learners per cell. **360 days: 3.4–8.9 %** (the gate is now < 10 % at 360 days). **90 days: 0.3–3.3 %** over 108 cells. **q 0.75 time gate:** median ≤ 30 days for the honest policies. P(ever ready) is 13–54 % at 90 days. v6's owner question Q1 is removed (a measurement-integrity choice) | §3.2, §3.3, §14 |
| Time gate | Defined on the honest policies, accepted. The **known, reported exception** is random interruptions at 3 days a week, 5 a day, half two-choice: median 32 days, because with two-choice items excluded there are only 2.5 counted trials a session | §3.3 |
| A-PM-3, A-PM-9 | **Recopied word for word from SPEC-BADGES v7** (`605a3f6a`). This brings in steps 0–9 with 0b, 4b, 8b and 9b: test ids `testSessionId(course, complete, ts)` with the strict `\d{1,16}` regex and `regexp_match`; `onTestEnd` from unmount; legacy rows (a `placement` row counts for `ear`); `streakDays`. v6's step 10 and the `testRun` recovery are dropped, as in BADGES v7. The §3A.1 pointer row, phase E0 and A-BADGES were checked against it | §3A.1, §3A.8, §11 E0, §13 |
| Cross-references | TV **v17** (`b168425c`): `PROGRESS_FIELD_CLASS` (TV:112) classifies PM's new fields (§10.1); TV v16–v17 fixed the `{l?, u?, a}` shape and the Ear hint row, so those flags are closed. `toneturn_badge_facts` and `challengeMonth` belong to SPEC-BADGES; PM writes to neither | header, §10.1, §10.3, A-TV |

### 0.7 Changelog v5 → v6 (review round 5; main-session decisions)

| Item | Change | Where |
|---|---|---|
| R1 cumulative gate | **Two-choice items are excluded from readiness** (the 0.125 fallback is struck: it raised false readiness); **α₁ = 0.05**; retries halve α **over a lifetime per (area, tier)**, no 90-day reset; the gate covers **3, 5 and 7 days a week** with a one-year figure; the mechanism (raw-count `n_eff` over a ≈ 29-trial p̂) is stated. Re-simulated with `gate9`, 40 000 learners per cell: q 0.5, 90 days: ≤ 9.45 % in all 108 cells, at 3, 5 and 7 days a week. q 0.75 time gate: ≤ 30 days for the honest policies; one interruption cell is at 32 days. 360 days: 9.1–14.9 %, above 10 %, so it is reported to the owner. P(ever ready) 24–99 % | §3.2, §3.3 |
| R2 7-day loophole | A round open > 7 days **closes without a pass**, counts as a round for α_k, is a fail if LLR < 0, else is re-offered later as a new round. Only a round played to item 30 is truncated. The "ahead and away" policy is in the harness and G8-i | §3.3, G8-i |
| R3 novelty key | The shape key is **AF's note-shape fingerprint** of the generated notes (pitch relative to the lowest, onset, duration), not the item id: transpositions collapse, key-seeded melodies (`k-ear` 1–9, `g-ear`, `b-ear`, `b-read`, `b-posread`, `b-time` synco16) stay new. `time-fresh` is decided per item by the **onset fingerprint**: `k-rhythm` and the key-seeded `b-time` levels qualify, `d-time` never does. G8-c, G8-g (supply-asserting, from real items) and G8-k rewritten | §3A.1, §3A.2, G8 |
| R4 Hebrew סבב | All 103 non-changelog סבב lines classified: game round → **סיבוב** (17), rotation → **מחזור** (5), chorus (80) and canon (1) → AL. A סבב guard joins G7 | §6.17, S.3, §9.7 |
| R5 guard gaps | `LEVEL_TERMS` carries inflected match patterns, used by every G9 check (pt "níveis", it "livelli" fixtures); S.4 recounted (pt 49, es 24); G7's Step pattern sees "⟨x⟩" (Drills.tsx:2505, ItemHead.tsx:157) but not rush.ts:242; G4's preposition is case-insensitive, plus the bare pp / mp / mf / ff on game strings ("From f, after a count-in") | §9.4, §9.7, §9.9, S.4 |
| R6 DA | **DA v10, not v9, is the aligned version**. A-DA quotes DA v9 :315–317 as they stand and marks :316–317 not to be built; DA v10 carries resume / fail-on-losing / 7-day close / last-segment overrun / "2.7–3.8 minutes" | header, §13 A-DA |
| m1 | DA v10, TV v13 (`273d3a15`), BADGES v4 (`273d3a15`); HEAD `0a1a0514` | header, inputs |
| m2 | TV v13 still has `{l, a}` (TV:931) and the [S]-less Ear hint row (TV:1142); flagged back | A-TV |
| m3 | **A-PM-3 recopied from SPEC-BADGES v4 word for word** (steps 0b, 4b with App.tsx:4281–4283, 5 `onTestEnd`, 6 `resultMinutes`, 8b `practiceResults()` + B14) and **A-PM-9** added | §3A.8, §11 E0, §13 |
| m4 | Voice level test: no row (A-PM-3 step 5), but its sung items enter `channelSeen` | §3A.8 note |
| m5 | U4 (Step = path-unit step; Round = סיבוב) and U15 (de "Level"; Stufe only as the degree) | §12 |
| m6 | A-PM-7 / A-PM-8 bare section references read "SPEC-BADGES §6.2 / §1.1" (the only change to copied text) | §13 |
| m7 | §3.2 states the readiness mechanism | §3.2 |
| m8 | 95 % precision stated (40 000: ± 0.3 points; v5's 600: ± 2.4) | §3.3 |
| m9 | Answers inside any promotion round, completed or abandoned, never count toward readiness; the harness models it | §3.2, G8-i |
| — | Per-round SPRT rates and the time model re-run at α₁ 0.05 (40 000 runs): q 0.5 → 4.3–5.6 %, q 0.75 → 62.9–76.1 %; mean 2.7–3.8 min | §3.3 |

### 0.6 Changelog v4 → v5 (review round 4)

| Item | Change | Where |
|---|---|---|
| R1 abandoned rounds | An abandoned round keeps its LLR and items and **resumes** at the next Ear session. Abandoned **while losing** (≥ 5 answered, LLR < 0) or abandoned **again** after resuming = a fail (cooldown + fresh readiness). Open > 7 days → the truncation rule. Re-simulated with three quit policies | §3.3, G8-i, A-DA |
| R2 readiness formula | Guess correction on the **average** (per-trial q unfloored, only p̂ floored); trial weights (two-choice 0.25, aided 0.5, rows 4 / 6 0.5) are what n counts; the H2 difference is declared in A-H2-7 with its reason. **Retries** at a tier use α_k = 0.08 · 0.5^(k − 1): without it the two-choice-heavy cell reached 14.0 %. v5 harness: P(promoted, q 0.5) 2.7–9.5 %, **P(ever ready) 41–88 %** (the round is the real filter); q 0.75 promoted 94.3–99.8 %, median day 9–23 | §3.2, §3.3, A-H2-7 |
| R3 pp–ff stage names | The 7 game lines (gameTiers.ts:434 en + he, ChangesCrossword.tsx:22, :48, HearPlay.tsx:136, BhInTime.tsx:41, :72) → Stage 3 / 5 / 6; a pp–ff scan (69 raw hits) in S.0; G4 checks every string of gameTiers.ts, game blurbs and `L()` calls, with single p / f after a preposition; the real dynamics lessons are AL (m10) | §8.9, §9.4, S.0 |
| R4 locale terms | de Level = **"Level"** (Stufe = the degree); zh Level = **"Level"** (等级 / 级别 contain 级, 水平 collides with 水平线); it Round = **"Round"**; a sixth **Degree** column; G9.1 checks Level vs Degree and grade words; **G9.6** catalogue guard, classified in **S.4** (fr 41, es 25, pt 41, it 40, ja 4, ko 0, zh 23, de 236); every non-en / he word flagged for native review | D8, §9.9, S.4 |
| R5 Step | Step = a **path-unit step** (`unitStep`, "Unit 3 · step 4"); the session counter, practice-stage strip and game instructions are **noun-less** (`count`: "3 of 5" / "3 מתוך 5", "1 · …"); "First steps" and the scale step are allowed; G7's Step pattern needs a digit; G9.3 exempts `first` and AL | D1, §1.1, §2.5, §6.17, §9.7, §9.9 |
| R6 S.3 and false positives | S.3 gains game/content.ts:537–649, narration.ts:52, BeginnerShell.tsx:84, GuideToneRunner.tsx:49, the he twins, the path-step rows and the theory "step" AL; familyBass.ts:52, :205 are AL by text; G3 gets G7's AL allowance; interpolations become "⟨x⟩"; the three lift lines join AL (35); a fresh scan finds nothing else | S.1, S.3, §9.3, §9.7 |
| R7 novelty | `DrillSpec` has no seed, so every pool item is fixed material: fresh = **first exposure of its shape key** in `channelSeen` (sharded per family). `time-fresh` = first exposure with no demo, for time families whose pool items are distinct patterns (else row 6 is inactive). A seed high-water only after SM C6. G8-k / l use real catalogue item ids | §3A.1, §3A.2, G8 |
| R8 SPEC-BADGES | **v3 (`ce6091ba`) A-PM-1 … A-PM-8 absorbed word for word**: A-PM-3 steps 0–9 are §3A.8 and phase E0 (the `test` result kind, `TakeOpts.test`, `RatingEvent.test`, `App.take()` books nothing, `testResult`, ledger kind `test`, `practiceEvents()` + B13); A-PM-4 `levelsFamily`; A-PM-6 ids; A-PM-7 hidden L01; A-PM-8 `repertoireOf` → repertoire.ts | §3A.8, §6.12, §8.1, §11 E0, §13 |
| R9 A-DA | DA's own wording: re-offered at the next Ear session, minutes reserved from the segments, never from the review; overrun from or to the last segment within its floor and cap, the rest is time past T; the old "from F" text is withdrawn | §3.3, §13 A-DA |
| m1 | §8.5 constraint 512 → 16 384 | §8.5 |
| m2 | §2.1 word list: סיבוב and צעד; סבב is the chorus | §2.1 |
| m3 | DF 4 (not 5); phase 5 cites 197 ST lines; p90 = 30 only at q ≥ 0.5 (q 0.4: 20); 3–33 % reach item 30; mean 2.7–3.5 min; items capped at 11 s | S.0, §11, §3.3 |
| m4 | TV v11 everywhere; its Ear hint gate, `{l?, u?, a}` shape and `toneturn_my_classes` projection flagged / named | §10.3, A-TV |
| m5 | A-H2-8: H2:488 now points to PM §3; H2:489's difficulty weighting stays | A-H2 |
| m6 | A-SM-2 "בדרגה הזאת" → "ברמה הזאת"; A-SM-8 retires SM Q11 and rewords SM-ZERO-2 | A-SM |
| m7 | A-BADGES: Stage = index + 1; F10 / F18 `{level}` → Stage; challenge tiers I · II · III | §6.12, A-BADGES |
| m8 | "Gold Rush" → "Top Rush" | §6.12 |
| m9 | `played` "Played" / "נגינה", `time-fresh` "New rhythm" / "מקצב חדש"; ChannelTally and the channel card show them; assignChannel never assigns them | §2.7.1 |
| m10 | dynamics lessons AL for G4 | §8.9, §9.4 |
| m11 | "נפתחות בדרך" fixture | §9.3 |
| m12 | `bass-shapes`' `TOPIC_GEN` entries for fret-chords 6–7 / fret-scales 5 kept | §3A.5 |
| m13 | P(ever ready) reported per cell | §3.2, §3.3 |

### 0.5 Changelog v3 → v4 (review round 3)

| Item | Fix | Where |
|---|---|---|
| R1 bare "Level" | S.1 re-run with a **case-sensitive** id filter: 28 bare "Level" / "Levels" display strings, 10 of them missing before, are classified (Flight HUD → Round; LickTrainer, PeakHunter and the en twins → Stage; Mixer → Volume; Stats award category → retired). The Ear Index texts App.tsx:4332 and analysis/profile.ts:209 are added. **The in-app changelog is in scope** (the entries Arcade and Menu render) | App. S.1, §6.17, §6.18, §8.11 |
| R2 per-locale words | D1 / D8: Level, Stage, Round and Step get distinct words in all 10 locales. Hebrew Step = צעד (Drills.tsx:2505, StageStrip.tsx:32, topicsProgGames.ts:211–214, Workout.tsx:123 renamed); Hebrew Round = סיבוב (סבב keeps its chorus meaning). **G9** checks every catalogue | §0.2, §2.5, §9.9 |
| R3 guards on legitimate text | `LevelText` (`[data-level-word]`) carries un-numbered `LEVEL_WORDS` phrases, and G3 accepts it. G7 on catalogues allows **by text** (a `LEVEL_WORDS` en value or an AL text). **S.3** (stage / round / step scan) is classified. The Hebrew של rule has a right boundary. Each case has a fixture | §2.5, §9.3, §9.7, App. S.3 |
| R4 seeded round | A seeded round now needs §3.2 readiness (accuracy included) on carry-over plus own trials; the "≥ 20 trials" alternative is dropped. The cumulative gate includes the seeded path and retries | §3A.4, §3.3, G8-g |
| R5 round length | **One time model, matching DA v8:** quick-answer items only (≤ 12 s), 9 s mean, a 20 s brief. **Expected ≈ 3.0–3.3 min, p90 ≈ 4.8 min, max ≈ 5.8 min (30 items).** The copy everywhere: "about 3 minutes, at most about 6". A round at 30 items always decides (the truncation rule); an abandoned round is void. The minutes the owner was told (2–3) are honestly about 3, up to 6 | §3.3, §3A.4, A-DA, A-EI-1 |
| R6 carry-over routes | Row 6 is defined with a new **`time-fresh`** channel: a generated rhythm whose shape key is unseen and whose seed is above the high-water. Row 4 = `READ_FAMILIES` ∪ {`d-notation`, `d-indep` staff}, both added to `READ_FAMILIES` in E0. Row 3: the Vocal.tsx event builders (:1144–1150) get `ch` in E0, with a voice G8 case | §3A.1, §3A.2, G8 |
| R7 size | The constraint becomes **16384** bytes, measured against the reviewer's live `pg_column_size` (worst case the cleaner allows: 8 362). The cleaner trims to fit (stale `u`, redundant `p`, extra areas). `toneturn_set_profile` writes `course_levels` in its own guarded statement, so a bad payload never loses the other profile fields | §2.10, §10.2 |
| m1 | G2-c tests strings with each interpolation replaced by "0", plus bare `^grades?$` | §9.2 |
| m2 | G7 Hebrew: up to 3 prefix letters (ש, כש…) and the full suffix list | §9.7 |
| m3 | G2-e allows "בהדרגה" / "הדרגתי" (gradually) | §9.2 |
| m4 | Property test: `levelStars` and `masteryStars` ≤ 3 for every level | §9.1 |
| m5 | The readiness formula is written out, with H2 §1.6's effective-sample rule | §3.2 |
| m6 | Per-k harness targets (3, 4, 5 choices) | §3.3 |
| m7 | Melody: T7 has no content, so the round after L6 is L8; not `material-top` | §3.4 |
| m8 | A grouped round draws ≥ half its items from its top tier | §3.4 |
| m9 | SPEC-BADGES v2 (being written) restores a **per-area "First steps" badge**; D5 stays (badge card, no level-up moment, no XP). `LEVEL_WORDS.allAreas` added. Stage = game tier index + 1 | §6.12 |
| m10 | TV v8's **A-PM-TV-1** absorbed: the teacher always sees the effort line and `course_levels`, whatever `shareStats` says (owner-decided). TV:354's Ear hint is flagged back to TV | §4, §10.3, §13 |
| m11 | H2 §1.14's second guard is qualified, along with traceability rows 18.5-a/b | §13 |
| m12 | `toneturn_daily_peers(p_day, p_band)`; the caller passes its band (cloud/compete.ts:132); the old overload is dropped | §10.2 |
| m13 | `channelSeen` only for fixed material; generated items use the seed high-water only | §3A.1 |
| m14 | "level" = loudness is one class (OT → Loudness) everywhere, lesson prose included. measureText.ts:212 en is ST | App. S.1 |
| m15 | The changelog is in scope: the entries rendered (Arcade.tsx:222 `CHANGELOG.slice(0, 4)`, Menu.tsx:181 `slice(0, 1)`) must pass G2 / G7; older entries are never rendered | §8.11, §9 |
| m16 | en twins: mySong.ts:101, voice.ts:348, strings.ts:145 `timedHint` | §8.8 |
| m17 | The geography set is a closed list | §3A.5 |
| m18 | The Ear hint needs an [S] syllabus basis for the tier and the reliability gate; Ear never makes an exam-equivalence claim, so no linking study is needed for it | §2.4, A-EI-3 |
| m19 | Copy durations unified (R5) | throughout |

---

## 1. Definitions

| Concept | Question | Scale | Source | Shows | Never means |
|---|---|---|---|---|---|
| Area level | How good am I at this area? | First steps, Level 1–8 (voice ≤ 7); never falls | Instruments: `shownHW` over `axisRanks()` (SM §4.4). Ear: passed promotion rounds (§3) | Progress, SkillMap, Path markers, Today, moment, Friends, teacher, level test ("Placed") | effort, Elo, a percentage, current form |
| Course level | Where does the course stand? | the same | the majority rule (§2.3) | hero, Profile, Friends, teacher, feed | a rating, the best area, an average |
| Placed | Where do I start? | "Placed: Level N" | `placedTier` (H2 §1.3) | hollow marker, level-test results | a level reached |
| Current form | How am I playing lately? | "Current form: Level N" | H2 §1.7 (Stage B); Time and Improvisation forms; Ear EI §4.4 | detail views only | the level |
| Grade hint | In exam terms? | "≈ ABRSM 5" | §2.4 | small, beside a level | a grade or exam result |
| Stage | Where am I in this material? | "Stage 3 of 12"; games "Stage 1–6" | catalogue order, game tiers, Encore | hubs, games, Encore, assignments | a skill level |
| Item status | Where is this exercise? | new · learning · **near** · closed (+ keys12 · language · fingers) | `itemStatus` (itemStatus.ts:16); steps §5.1 | path nodes, matrix, item page | a level; a verdict |
| Take verdict | How did this take go? | clean · almost · not yet | analysers (diagnose/gate.ts:42) | end of a take | an item status |
| Path ✓ | Was this introduced? | ✓ | lesson, ✓ by evidence, test-out, §3A carry-over | concept nodes | mastery |
| Effort | Am I putting in the work? | XP, streak days, league (Root 3 5 ♭7 9 ♯11 13) + place, Momentum ring | §4 | Effort card and line | skill |
| Repertoire | What do I know? | "6 tunes · hardest ≈ ABRSM 4" | SM §7 | Progress, Profile | a level |
| Touch dynamics | How loud? | pp…ff | drills/touch.ts | Touch drills only | skill |
| Elo (internal) | How hard next? | ≈ 600–1600 | rating.ts | **nowhere** | anything on screen |

### 1.1 One word, one meaning

| Word | en / he | Only meaning | Retired meanings and their new words |
|---|---|---|---|
| Level | Level / רמה | the skill level | content position → Stage / שלב; difficulty → "how hard" / "קושי" (D7); XP level; "Overall level"; the drum level; "Privacy level" → Privacy / פרטיות; loudness → Loudness / עוצמה; quality tier → Quality setting / הגדרת איכות; "רמת דרישה" → קפדנות |
| Stage | Stage / שלב | a position in material | — |
| Round | Round / סיבוב | inside one game run | "Level up!" in Rush / Flight; Flight's HUD "Level" |
| Step | Step / צעד | a numbered step of a path unit | Hebrew "שלב" for steps; session-step counters (now noun-less) |
| (allowed) | "First steps" / "צעדים ראשונים"; "step" / "צעד" of a scale or melody | the Level 0 name; the music term | — |
| Place | Place / מקום | league or board position | "Rank" |
| Degree | degree / דרגה | the scale degree | ranks; "הדרגה ב…"; Encore "Grade" / "דרגה"; the setlist tiers → set / סט |
| near / almost | near / קרוב · Almost / כמעט | item status · take verdict | the status "Almost" |
| Master(ed) | — | not used | ranks, badge names, path "Mastered" → sealed / closed |
| Grade, metal names | only a board name inside a hint, or naming an exam board's own grade in lesson prose | — | every other use |

---

## 2. Data model and algorithms

### 2.1 Modules

| Module | Holds |
|---|---|
| `src/engine/axes.ts` (SM phase 1) | v7 axes, `AXIS_ALIAS`, `LEVEL_HOME`, `axisLabel()` |
| `src/engine/axisRank.ts` (SM 2b) | `axisRanks()` |
| `src/engine/progressModel.ts` | `areaLevels()`, `courseLevelOf()`, `levelUps()`, `AreaRec`, `courseTop()`, hint tables |
| `src/engine/levelLabel.ts` | `levelLabel()`, `levelHint()`, `placedLabel()`, `formLabel()`, `stageLabel()`, `roundLabel()`, **`LEVEL_WORDS`** (the only home of the progress words Level / רמה, Stage / שלב, Round / סיבוב and Step / צעד; סבב is the jazz chorus and is not a progress word) |
| `src/engine/earLevel.ts` | `EAR_TIER`, `earReadiness()`, `promotionRound()` (SPRT), `earAreaLevels()` |
| `src/engine/earCredit.ts` | the §3A.2 table, `earTagsOf()`, `knows` |
| `src/engine/drills/novelty.ts` (phase E0, AF B.4) | `shapeKeyOf()` (the note-shape fingerprint), `onsetKeyOf()` (the onset fingerprint), `channelSeen` (first exposure per fingerprint), `isNovel()` |
| `src/engine/concepts.ts` | `CONCEPTS` |
| `src/ui/labels.ts` | `navLabel()`, `kindLabel()`, `topicLabel()`, `measureLabel()`, `channelLabel()`: typed wrappers for translated labels that are **not** area names (§2.7.1, G2-i) |
| `src/ui/LevelMark.tsx`, `src/ui/LevelName.tsx`, `src/ui/StageName.tsx`, `src/ui/RoundName.tsx`, `src/ui/StepName.tsx`, `src/ui/LevelText.tsx`, `src/ui/LevelUp.tsx`, `src/ui/AxisName.tsx` | the numeral disc; the `[data-level]`, `[data-stage]`, `[data-round]`, `[data-step]` and `[data-level-word]` text renderers; the moment; the area-name renderer |

### 2.2 Area level

```ts
export interface AreaLevel {
  course: CourseId; area: string; level: number | null; top: number;
  status: AxisStatus | 'ear-ready' | 'ear-round'; placed: number | null; provisional: boolean;
  bar: { next: number; have: number; need: number; into: number; missing: string[] } | null;
  counted: boolean; basis: 'warm' | 'cold' | 'ear-round'; lastUp: string | null;
}
```

**Instruments.**
- **Stage A:** shown = max(`shownHW`, `axisRanks().rank`).
- **Stage B:** shown = max(`shownHW`, `stageAFrozen`, `axisRanks().rank`).
- **`stageAFrozen[axis]`** is written once per axis, at the device's first Stage B derivation, into `ax:<course>:store`. It equals that device's Stage A rank then. Merge: max. A second device crossing the epoch later with a lower Stage A rank cannot lower it. Since Stage A records are synced and sticky, the devices converge anyway (m8).
- **`shownAtEpoch[axis]`** = the shown level at that moment, stored the same way. §2.9 uses it.
- **Technique** = the 2nd-best sub-area (SM §4.3).
- **The bar** comes from SM §4.5: `into` ≤ 0.95, drawn ≤ 92 %, never backward. It may be full only at `top`.

**Ear:** §3.

**No level:** the SM §8.3 status lines. An area with no level never shows "0".

### 2.3 Course level (majority rule)

- **Counted areas** = the v7 axes minus Repertoire, `not-measured`, `opens-later` and a gated Improvisation. `N` = the number counted; `lv(a)` = the shown level, or −1 when there is none.
- **Computed level:** the largest `L` with `#{lv ≥ L} > N/2`. The strict majority is 5 of 8, 4 of 6, 3 of 4, 2 of 2, 5 of 9, 4 of 7, 3 of 5.
- **The high-water (R11, m7).** `courseHW` (`ax:<course>:store`, merge max) rises **only in an update in which some area's `shownHW` rose**, and only to a level that holds under **both** the current N and `N_last` (the N at the last course level-up, stored with `courseHW`).
  - So a style toggle or a device switch never raises it.
  - The next real area level-up releases a higher computed level only if that level is a majority under the larger of the two N values.
- **Fallback (M8):** practice but no majority shows "First steps". This is display only: no `courseHW` write, no moment. With no practice at all: "Your course level appears after your first exercises" / "רמת הקורס תופיע אחרי התרגילים הראשונים".
- **Bar:** `need = ⌊N/2⌋ + 1`; "To Level 3: 3 of the 5 areas needed are there" / "לרמה 3: ‏3 מתוך 5 התחומים הדרושים כבר שם".
- **"N of M areas"** counts the areas at or above the course level.
- **Voice:** top is Level 7.

| Area levels | N | Need | Course |
|---|---|---|---|
| 3 3 3 2 2 2 2 1 | 8 | 5 | 2 |
| 3 3 3 3 3 2 2 1 | 8 | 5 | 3 |
| 4 4 0 0 – – | 6 | 4 | 0 |
| 5 5 5 4 4 3 3 3 2 | 9 | 5 | 4 |
| Guitar, Improvisation gated: N 8 → 7, levels 3 3 3 3 2 2 2 | 7 | 4 | stays 2. At the next area level-up it becomes 3 only if 3 also holds for N = 8 (it does not: 4 of 8). It waits for a fifth area at Level 3 |

### 2.4 Grade hint

The hint maps through RT §1.2: L1 ≈ 1, L2 ≈ 2–3, L3 ≈ 4, L4 ≈ 5, L5 ≈ 6, L6 ≈ 7, L7 ≈ 8, L8 = diploma or beyond. Level 0 has no hint.

| Course | Board | L1…L7 | L8 |
|---|---|---|---|
| Piano, guitar | ABRSM | ≈ ABRSM 1 · 2–3 · 4 · 5 · 6 · 7 · 8 | ≈ ABRSM Diploma |
| Bass, drums | RSL | ≈ RSL 1 … 8 | ≈ RSL 8+ |
| Voice | RSL Vocals | ≈ RSL 1 … 8 (L7 is the top) | — |
| Ear | ABRSM aural | "Covers the aural content of ABRSM N" / "מכסה את תוכן השמיעה של ABRSM N" | ≈ ABRSM 8+ aural |

- **The Ear hint is hidden everywhere** (rows, the moment's line, Path headers, friend and teacher chips) **until both hold** (A-EI-3, m18):
  1. the tier's `EAR_TIER` entries have a **[S] syllabus basis**, which backs the content claim "covers the aural content of";
  2. the EI §4.6 reliability gate (test-retest r ≥ 0.8) has passed.
- The Ear hint never claims exam equivalence ("≈ ABRSM 5"), so it needs no linking study (EI decision 2). Where no [S] basis exists (the [A] rows), the hint never shows.
- Every hint carries the tooltip "A rough guide, not a grade or exam result" / "הערכה גסה, לא ציון ולא תוצאת מבחן".

### 2.5 `levelLabel()` and `LEVEL_WORDS`

```ts
export const LEVEL_WORDS = {
  level: { en: 'Level {n}', he: 'רמה {n}' }, first: { en: 'First steps', he: 'צעדים ראשונים' },
  placed: { en: 'Placed: Level {n}', he: 'שיבוץ: רמה {n}' }, form: { en: 'Current form: Level {n}', he: 'הכושר הנוכחי: רמה {n}' },
  reached: { en: 'You reached Level {n}', he: 'עליתם לרמה {n}' }, ready: { en: 'Level {n} ready', he: 'רמה {n} מוכנה' },
  courseLevel: { en: 'course level', he: 'רמת הקורס' }, yourLevel: { en: 'your level', he: 'הרמה שלכם' },
  atYourLevel: { en: 'at your level', he: 'ברמה שלכם' }, findLevel: { en: 'Find my level', he: 'בדיקת רמה' },
  levelTest: { en: 'Level test', he: 'מבחן רמה' }, levelsOnly: { en: 'Levels only', he: 'רמות בלבד' },
  levelsActivity: { en: 'Levels and activity', he: 'רמות ופעילות' },
  stage: { en: 'Stage {n}', he: 'שלב {n}' }, stageOf: { en: 'Stage {n} of {m}', he: 'שלב {n} מתוך {m}' },
  stagesCount: { en: '{n} stages', he: '{n} שלבים' }, stagesOf: { en: '{a} of {b} stages', he: '{a} מתוך {b} שלבים' },
  stages: { en: 'Stages {a}–{b}', he: 'שלבים {a}–{b}' }, round: { en: 'Round {n}', he: 'סיבוב {n}' }, roundOf: { en: 'Round {n} of {m}', he: 'סיבוב {n} מתוך {m}' },
  roundUp: { en: 'Round up!', he: 'עליתם סיבוב!' }, step: { en: 'Step {n}', he: 'צעד {n}' },  // path steps only
  allAreas: { en: 'Every area at Level {n}', he: 'כל התחומים ברמה {n}' }, levelsFamily: { en: 'Levels', he: 'רמות' },  // A-PM-4
  count: { en: '{n} of {m}', he: '{n} מתוך {m}' },  // the noun-less counter (D1, R5)
  unitStep: { en: 'Unit {u} · step {n}', he: 'יחידה {u} · צעד {n}' },  // the path step (D1)
  notCounted: { en: 'Does not change your level', he: 'לא משפיע על הרמה' },
  levelIn: { en: 'Level in {course}', he: 'הרמה ב{course}' }, courseLater: { en: 'Your course level appears after your first exercises', he: 'רמת הקורס תופיע אחרי התרגילים הראשונים' },
  /* … every Level / Stage / Round phrase of §6 and Appendix S.1 (classes ST, LW), each exactly once */
} as const;
```

- `LevelName` renders `[data-level=n]`; `StageName` renders `[data-stage=n]`; `RoundName` and `StepName` render `[data-round=n]` and `[data-step=n]`. **`LevelText` renders an un-numbered `LEVEL_WORDS` phrase** ("Piano · course level", "Does not change your level", "Find my level") as `<span data-level-word="<key>">`. G3 accepts all five.
- **`LEVEL_TERMS`** (D8) holds the locale words. Every `LEVEL_WORDS` value is built from them, so a locale can never use one word for two senses. The catalogue entries for these keys are generated from `LEVEL_TERMS`, never hand-translated.
- **Phase 0 extracts and translates** every new key into the 8 catalogues (memory: i18n-status).

### 2.6 Elo stays internal

- `courseRating` → **`courseElo`** (rating.ts). It serves game openings and Ear adaptivity, and is never imported in `src/ui/`.
- `courseElo('ear')` reads `EAR_COURSE_SKILLS` (21 skills).
- **gameTiers.ts's own `tierOfRating` (:31) → `eloToStage`** (R10). Its uses at :1159, :1312 and :1366 are internal.
- These leave the UI: `overallRating`, `overallHistory`, `earIndex`, `earIndexHistory`, `peakOf`, `ratingChange`, `bandsReached`, `peaks.overall`, `Snapshot.level`.
- `band()` → `eloBand()`, internal only.
- **Internal Elo readers that stay:** `runLevelFor`, `modesLevelFor`, `recommendFor`, `puzzleBand`, `weakestSkill`, `recalibration`, `tierInfo` / `socialInfo`, `bandOfTier`. Their UI copy names Stages and "Suggested", never a level.
- `reportRating` stops; server rating reads return null (§10.2).

### 2.7 Area names: `axisLabel()` (SM D10, binding)

- `AxisName` renders `<bdi dir="ltr" lang="en" translate="no" data-axis="<course>:<axis>">`. ja / ko / zh show the local name with English beneath.
- The axis table has **no Hebrew name field**.
- The v7 names are used everywhere (SM §2).

#### 2.7.1 What is an area name

**An area name** is a label naming a v7 axis as an area of skill progress. That includes:
- progress rows, chips, radar axes, chart series and filters;
- Path markers, the moment's kicker, feed lines;
- teacher columns, level-test headers;
- the workout focus chip;
- a Practice-hub group defined by the axis map.

**Not area names.** These stay translated, through a typed wrapper from `src/ui/labels.ts` that the guard recognises (R10):

| Kind | Wrapper | Examples |
|---|---|---|
| Navigation | `navLabel(en, he)` | Sidebar.tsx:37–40; CommandPalette.tsx:22–25; Arcade.tsx hub tiles (:631–:843); Drills.tsx:225 hub `title`; Repertoire.tsx:208; continuePlace.ts:42–45 |
| Practice kind | `kindLabel(en, he)` | PracticeDiary.tsx:87–94; **PracticeDiary.tsx:44 tabs** ("Time" = the minutes tab); practiceLog.ts:12–14; Workout.tsx:146; practiceMethod.ts:160–179; Stats.tsx:160 award categories |
| Topic filter / lesson group | `topicLabel(en, he)` | Drills.tsx:986–998 `TOPIC_NAME` (`ear` relabelled "Ear exercises" / "תרגילי שמיעה"); Learned.tsx `areaNames` (strings.ts:651, :1585); PracticeKeys.tsx:52 `comping` (a key-page group) |
| Take measure | `measureLabel(en, he)` | KitRead.tsx:27, VoicingSprint.tsx:35, SingInterval.tsx:29, TranscribeCoach.tsx:36, Drills.tsx:1393 `GRADE_HE` |
| Channel | `channelLabel(ch)` | ProgressOverTime.tsx:327; assignChannel.ts:45; channelPlan.ts:179; Drills.tsx:3428. The en text becomes "Heard fresh" / "Read fresh" / "From memory" ("שמיעה חדשה" / "קריאה חדשה" / "מהזיכרון"). **The two new channels (m9):** `played` → "Played" / "נגינה" and `time-fresh` → "New rhythm" / "מקצב חדש". `ChannelTally` (channel.ts:36) and the ProgressOverTime channel card count and label both; assignChannel.ts:45 never assigns them (only `defaultChannel` derives them) |
| Insights section | `navLabel` | Insights.tsx:44 |

**Area-name sites converting to `AxisName`:**
- ProgressOverTime.tsx:331–332, :432–440, :508;
- Stats.tsx:283–292 (the area kinds), :446–466, :479–488;
- levelTest.ts:33–34;
- Workout.tsx:180 `focusName`;
- measureText.ts:183 `touchHead`.

### 2.8 Level-ups

- **A level-up** is a rise of an area's `shownHW` (a passed Ear round raises it), or a rise of `courseHW`. Its id is `<course>:<area>:<to>`, logged in `ax:<course>:log:level`.
  - After the epoch, a Stage B rank rising **below** the shown level is not a level-up.
- **Not level-ups:**
  - a change of `placedTier`;
  - a Stage B confirmation;
  - the silent first derivation;
  - Ear readiness (including legacy readiness).
- **Rewards (D5, M9, m19):**
  - An area rise to Level ≥ 1: the moment and +100 XP.
  - An area rise to Level 0: a SessionEnd line only.
  - A course rise adds one line to the area moment that caused it. When that area rise is to Level 0, the course rise is a SessionEnd line too. A course rise earns no XP and counts **0** in Momentum.
- **Jumps:** a measured jump (several levels at once from passes or a passed Ear round) gives one moment for the top level. SPEC-BADGES awards the level badges passed through. **Placement never awards** (SPEC-BADGES rule).

### 2.9 Provisional

- `provisional` is true while the basis is `warm` (Stage A). It shows only as a small mark in the expanded row (SM §4.7, A-SM-7).
- After the epoch it is true while the Stage B rank < `shownAtEpoch` (m8).
- **Ear is never provisional:** every Ear level comes from a passed round (R6).

### 2.10 `AreaRec`

```ts
export interface AreaRec { l?: number; i?: number; p?: number; v?: 1; u?: string }
// course_levels v2: { [course]: { l?: number; u?: string; a: { [axis]: AreaRec } } }
```

- `v` is used for instrument areas only.
- Keys are v7 axis ids.
- **Size (R7), measured by round 3's reviewer on the live DB with `pg_column_size`** (binary jsonb is about 1.8× the text):

  | Payload | text bytes | `pg_column_size` |
  |---|---|---|
  | 6 courses × 8 areas, `{l,i,p,u}` | 2 596 | 4 762 |
  | 6 × 8, `{l,i,p}` | 1 780 | 3 802 |
  | 4 × 8, `{l,i,p,u}` | 1 731 | 3 178 |
  | the worst the cleaner allows: 6 × 12, every field | 4 216 | 8 362 |

  The constraint becomes **16 384 bytes**, about 2× the worst allowed payload. On top of that, the cleaner trims so its output always fits (§10.2 step 2), and the profile save is guarded (step 2b).

---

## 3. Ear levels

### 3.1 Model

- **`EAR_TIER`:** one audited content tier per Ear topic level (SM §4.1 `TierEntry`). The basis is `syllabus:`, `anchor:` or `owner:`; ratings are proposals only (Ear-MAP-1).
- **Exercises:** an Ear *exercise* = one topic level (as H2 counts exercises).
- **Level:** the highest tier with a passed round. It never falls. **There is no other way to get an Ear level.**
- **Placement:** the Ear level test sets `placedTier`, seeded by §3A.4.

### 3.2 Readiness

**Trials that count:**
- the cold first 5 trials of a skill / contrast after ≥ 8 h (H2 §1.4) from Ear lessons, path topic steps and the workout's Ear blocks;
- shared concept steps (§3A.6);
- §3A.2 rows 2–4 and 6 at their weights.

**Trials that never count:** games, the level test, **every two-choice item (anywhere; R1)**, **every answer given inside a promotion round, completed or abandoned (m9)**, and `-known`, `played` or after-a-demo takes. Round answers are a test of readiness, not evidence for it, so they never feed the next readiness check.

**Ready at tier t when all hold:**
1. **Breadth:** trials on ≥ min(3, available) exercises placed at t, and ≥ 2 always (grouping, §3.4).
2. **Guess correction and weights:** as in condition 3: per trial `q_a = (s_a − g_a)/(1 − g_a)` **unfloored**, and only the average p̂ is floored at 0. Aided items weigh 0.5; **two-choice items are excluded (weight 0, R1)**: the v5 weight 0.25 and the named fallback 0.125 both raised false readiness (round 5: 9.32 % and 10.26 % in the critical cell, against 5.54 % excluded).
3. **The readiness test (exact; R2; declared as amendment A-H2-7).** Over the trials at t since the last failed round at t (condition 4), newest first, with age a = 0, 1, 2, …:
   - each trial has a **guess rate** `g_a` (1/k; 0 for open answers) and a **trial weight** `v_a` (1; 0.5 aided; 0.5 for §3A.2 rows 4 and 6; two-choice items are not in the record at all);
   - per-trial corrected score **without a floor**: `q_a = (s_a − g_a) / (1 − g_a)` (a wrong 4-choice answer gives −⅓);
   - recency weight `r_a = 0.5^(a / 10)` (half-life 10 trials);
   - `p̂ = clamp(Σ r_a · v_a · q_a / Σ r_a · v_a, 0, 1)` (**the guess correction is applied to the average; only p̂ is floored**);
   - **weighted** count `n = Σ v_a` (not the raw count), `m_d = n / distinct days`, `deff = max(1, 1 + (m_d − 1) · 0.15)`, `n_eff = n / deff`;
   - **cap (v7):** `n_eff ← min(n_eff, (Σ r_a v_a)² / Σ (r_a v_a)²)`, the Kish size of the recency weights;
   - posterior `Beta(1 + p̂ · n_eff, 1 + (1 − p̂) · n_eff)`;
   - **ready when P(q ≥ 0.65) ≥ 0.9, with n ≥ 20 (weighted) on ≥ 3 distinct days.**

   **How this differs from H2 §1.6 (amendment A-H2-7):** H2 §1.6 applies the raw-count design effect to the recency-**discounted** counts; Ear uses a recency-weighted p̂ with n_eff from the **weighted raw** counts. Reason: the discounted record caps near 15 effective trials, so H2's reading would demand q ≈ 0.9 and fail the §3.3 time gate, while this reading meets both gates (§3.3 harness).

   **The honest picture (m13, m7):** readiness is a weak filter, and this is its mechanism: `n_eff` comes from the weighted *raw* count, which keeps growing with practice, while p̂ is a recency-weighted mean whose effective size is only (Σr)² / Σr² ≈ 29 trials (half-life 10). So a long record makes the posterior tight around a noisy p̂, and p̂ crosses 0.65 by chance. Down-weighting trials shrinks p̂'s effective size further without loosening the posterior, which is why lower two-choice weights made it worse. In the v7 harness a q 0.5 learner becomes ready at least once in 13–54 % within 90 days (3 days a week 13–28 %; 7 days 29–54 %) and 57–94 % within 360 days of cases. **The round is the real filter**: α₁ = 0.05 on a first round, halving on every later round at that tier for life, **at most 4 rounds per (area, tier) in any 365 days** (§3.3), and abandonment can never erase or win a round. **`n_eff` is capped at p̂'s own effective size (v7):** `n_eff = min(n / deff, (Σ r_a v_a)² / Σ (r_a v_a)²)` (≈ 29 for a full record), so the posterior is never tighter than the estimate it is centred on; this removes the mechanism above.
4. **After a failed round at t:** only trials **newer than that round** count toward re-readiness at t (≥ 20 on ≥ 3 days, condition 3 again), and **≥ 3 days** must pass since the round (R4).

### 3.3 The promotion round (sequential; R4)

| Part | Rule |
|---|---|
| Offered | At **the next Ear session with room, at most one session later** (DA v10 Appendix D). Never mid-block. The highest ready tier is offered |
| Items | Fresh generated items at t only (§3.4), from ≥ 2 exercises (≥ 3 when available), interleaved. **Quick-answer formats only**: a choice of ≥ 3, placing one note, tapping ≤ 2 bars, naming one chord or cadence. No two-choice items and no long dictation (a melody or progression written out counts toward readiness, never in a round). One hearing plus one replay, no hints |
| Time model (one model, = DA v10) | 9 s mean per quick item, **each item capped at 11 s of answer time** (DA's 8–11 s), plus a 20 s brief. From the item-count distribution below (α₁ 0.05): **mean ≈ 2.7 min (4-choice, q 0.5) to 3.8 min (3-choice, q 0.7–0.75); p90 ≈ 4.8 min (30 items) for cells at q ≥ 0.5; max ≈ 5.8 min (30 items at 11 s)**, which the copy's "at most about 6" covers. DA plans the block at 3 minutes and runs it to its decision |
| Decision (SPRT) | Per item, with guess rate g = 1/k (open answers g = 0, correct = aligned score ≥ 0.8): p₀ = g + (1 − g)·0.5 and p₁ = g + (1 − g)·0.75. The log-likelihood ratio is summed. **Pass** when it reaches ln((1 − β)/α_k), **fail** when it reaches ln(β/(1 − α_k)), with **α₁ = 0.05** (R1; halving per lifetime round, next row) and β = 0.25. No decision before **10** items; a round played to **30** passes when the ratio ≥ ½·ln((1 − β)/α_k), else fails |
| Simulated (40 000 runs per cell, first round, α₁ 0.05) | **4-choice:** q 0.4 → 0.8 %, 13.1 items · q 0.5 → **4.7 %**, 16.2 · q 0.6 → 18.5 %, 20.0 · q 0.7 → 49.9 %, 21.9 · q 0.75 → **69.4 %**, 21.4 · q 0.8 → 85.5 %, 19.7. **3-choice:** q 0.4 → 0.9 % · q 0.5 → 4.3 %, 16.8 · q 0.7 → 44.5 % · q 0.75 → 62.9 %, 23.1. **5-choice:** q 0.4 → 0.9 % · q 0.5 → 5.6 %, 15.5 · q 0.7 → 56.8 % · q 0.75 → 76.1 %, 20.5. **p90 of items = 30 for every cell at q ≥ 0.5** (q 0.4: 19–25); **2–41 % of rounds** reach item 30 (2.4 % at 5-choice q 0.4, up to 40.6 % at 3-choice q 0.7). A q 0.75 learner who fails a round passes a later one: the time gate below counts that. Open answers (g = 0) are simulated in the harness before ship |
| First round, retries and the yearly cap (v6, v7) | The k-th round at the same (area, tier) **over the learner's lifetime** (no window, no reset) uses **α_k = 0.05 · 0.5^(k − 1)** (0.05, 0.025, 0.0125 …), β unchanged. Every round counts toward k: passed, failed, abandoned-then-failed and **closed** rounds (Abandoned row). **At most 4 rounds per (area, tier) start in any 365 days (v7, option b)**; a ready learner past the cap is offered the next round when the oldest of the four is 365 days old, and the row reads as a fail does ("a short check comes back after more practice"). Stored in `ax:ear:log:round` (union of round ids `ear:<area>:<t>:<localDay>`; k and the 365-day count are counted from them). Harness: at a true q 0.5, P(promoted in 90 days) ≤ 3.3 % in all 108 cells, and ≤ 8.9 % in 360 days (§3.3 gate) |
| At 30 items | Only a round that **reaches item 30 in play** is decided by truncation: pass when the LLR ≥ ½ · ln((1 − β)/α_k), else a fail (§3.2 condition 4 applies). A closed or abandoned round is never truncated |
| Abandoned (R1, R2) | Left before deciding (back, app closed, a call). **The round keeps its LLR and its answered items** and **resumes** at the next Ear session with room, with fresh items, continuing the same SPRT. It counts as a **fail** (cooldown and fresh readiness, §3.2 condition 4) when: (a) it is abandoned **while losing**, i.e. with ≥ 5 answered items and LLR < 0; or (b) a **resumed** round is abandoned again. **A round left open for more than 7 days closes without a pass (R2)**: it never reaches the truncation rule, it counts as a round for α_k, it is a fail (cooldown, fresh readiness) if its LLR < 0, and otherwise it is simply re-offered later as a new round at α_(k+1). So quitting while ahead and staying away can never pass. Its answers do not count toward readiness (§3.2) |
| Pass | Level t and every level below it |
| Fail | No change, never "failed". The row reads "Level 3 ready · a short check comes back after more practice" / "רמה 3 · הבדיקה תחזור אחרי עוד תרגול". The next round follows §3.2 condition 4 |
| Skip | Re-offered at the next Ear session; never a miss |
| Ids | `ear:<area>:<t>:<localDay>`, at most one per area, tier and day, stored in `ax:ear:log:round` (union). `ready` is derived each session, not stored as a high-water |
| Refresh round (A-EI-3) | After ≥ 60 days off, or when the EI range spans > 1 level, a refresh round at the current level is offered. Pass confirms; fail never lowers |
| Reliability (A-EI-3) | The Ear hint stays hidden until a test-retest r ≥ 0.8 is measured in phase E |
| Copy | **One figure everywhere:** "A short check: about 3 minutes (at most about 6), no hints." / "בדיקה קצרה: בערך 3 דקות (לכל היותר כ־6), בלי רמזים." · fail: "Not this time. Keep practising and the check comes back." / "לא הפעם. ממשיכים לתרגל, והבדיקה תחזור." |

**Harness targets (phase E, ship gates):**
- **per round, per answer kind** (m6): the simulated rates above for k = 3, 4 and 5, ± 2 points each, and for open answers (g = 0) the same SPRT simulated in the harness before ship;
- **cumulative (v6, R1):** false promotion at a true q of 0.5 **< 10 % within 90 days, at 3, 5 and 7 days a week**, at 5, 10 and 20 trials a day, for the pure, two-choice-heavy (half the trials two-choice, excluded from readiness) and carry-over-heavy (half at weight 0.5) mixes, and for **four learner policies**: never quits; quits when losing (leaves at item ≥ 6 once LLR ≤ 0.6 · ln(β/(1 − α))); random interruptions (3 % per item); and **ahead and away** (leaves a first round as soon as LLR ≥ ½ · ln((1 − β)/α) before item 10, then no Ear for 8 days; R2). Retries count over a lifetime; at most 4 rounds per 365 days; `n_eff` capped. **v7 harness (`gate10`, 40 000 learners per cell, 108 cells):** **P(promoted) at q 0.5 within 90 days: 3 days a week 0.3–1.4 %; 5 days 0.5–2.4 %; 7 days 0.7–3.3 %.** The worst cell is 7 days a week, 20 a day, carry-over-heavy, never quitting: **3.28 % ± 0.17**. By policy, the maximum is 3.3 % for never quits, 3.0 % for quits when losing, 2.7 % for random calls and 1.6 % for ahead-and-away; **quitting never raises it**. Without the caps (v6) the same matrix peaked at 9.45 %.
- **one year (v7 gate):** false promotion at q 0.5 **< 10 % within 360 days** in every cell (3, 5 and 7 days a week; 10 and 20 trials a day; pure and two-choice mixes; never quitting). **v7: 3.4–8.9 %** (3 days a week 3.4–4.8 %; 5 days 5.5–7.2 %; 7 days 6.9–8.9 %; worst: 7 days a week, 20 a day, pure, 8.92 % ± 0.28). The 4-round cap alone (option b) still left cells above 10 % (3 days a week: 10.5–11.3 %), so the `n_eff` cap (option c) applies too. Before both caps, v6 was 9.1–14.9 %
- **report P(ever ready)** beside P(promoted) for every cell (m13): 13–54 % within 90 days (3 days a week 13–28 %; 7 days 29–54 %) and 57–94 % within 360 days.
- **time gate:** median time to a level at q 0.75 ≤ 30 days in every 90-day cell **of the honest policies** (never quits, quits when losing), at 3, 5 and 7 days a week. v7: **never quits: median day 5–28, P(promoted in 90 days) ≥ 0.895; quits when losing: median day 5–30.** The `n_eff` cap makes a real learner wait a little longer; the gate still holds. **Known, reported exception:** random interruptions at 3 days a week, 5 trials a day, half two-choice: median 32 (P(promoted) 0.83) days. **Reason:** once two-choice items are excluded, that learner has only 2.5 counted trials a session, so readiness (n ≥ 20 on ≥ 3 days) takes about three weeks before the first round, and an interrupted round adds a session. Ahead-and-away cells are reported, not gated (each quit builds in an 8-day absence): median days 12–39.
- **precision (m8):** 40 000 learners give ± 0.3 points at 95 % near 10 %. (v5's 600 learners were ± 2.4 points at 95 %; its "± 1.2" was one standard error.)

If a gate fails, α₁ drops to 0.04 (the lifetime halving stays) and the harness re-runs; no trial weight is lowered as a fix, since that raises false readiness (§3.2). Script: `measure/ear-gate.py` is written in phase E from the v7 scratch model `gate10` (incremental recency sums, the 4-per-365-days cap, the `n_eff` cap, continued-fraction Beta tail; 3 / 5 / 7 days a week; the four policies; the three mixes; 90 and 360 days), and its full matrix (90 and 360 days) is the ship gate.

### 3.4 Content per tier, and grouping (R5)

**Grouping.**
- A **content-bearing tier** has ≥ 1 exercise placed at it.
- A tier with fewer than 2 exercises is **grouped** with the next content-bearing tier above it, repeated until the group holds ≥ 2.
- A round for a group lo…hi draws only from the group's exercises, and **at least half of its items from exercises placed at hi** (m8). **Passing gives hi (the group's top content-bearing tier) once.** The area's next round is for the next tier or group above hi.
- Tiers inside a group are never awarded separately. A tier with no content is never awarded at all.
- If nothing is above a single-exercise tier, it groups downward with the tier below. If the area then has no next tier, it is `material-top`.
- Ear-MAP-2 checks that every group holds ≥ 2 exercises.

**Tables.**
- [S] marks syllabus rows (A6 §1.2); [A] marks app anchors. Mapping: G1 → T1, G2–3 → T2, G4 → T3, G5 → T4, G6 → T5, G7 → T6, G8 → T7, beyond → T8.
- Each topic level has exactly **one** tier (m17).

**Melody**

| L | Content | Exercises | Basis |
|---|---|---|---|
| 0 | High and low, the home note | `basics-highlow`, `key-notes`, `octave` | [A] |
| 1 | Same or different; spot a change and say where | `basics-samediff` 1–3, `sight-read` 2 (re-placed at the audit) | [S] ABRSM G1 C |
| 2 | Recall a short phrase; 3rds, 4th, 5th, octave up and down | `intervals-all` 1 (+ descending items: content fix), `staff-dictation` 1 | [S] G2–3 |
| 3 | A melody from memory, 4–5 notes; all 12 ascending | `staff-dictation` 2, `figure-out` 1–2, `intervals-all` 2 | [S] G4 |
| 4 | Longer recall; harmonic intervals | `staff-dictation` 3–4, `intervals-all` 3 | [S] G5 |
| 5 | The upper part of two | `two-part` 1–2, `two-voice` 1 | [S] G6 |
| 6 | The lower part; compound intervals | `two-part` 3–6, `intervals-all` 4, `compound-intervals` 1–2 | [S] G7 |
| 7 | The lowest of three: **no content yet**. T7 has no content, so it is never awarded; after L6 the next Melody round is **L8** (m7) | — | [S] G8 |
| 8 | Jazz and guide-tone lines; a chorus transcribed | `jazz-dictation`, `guide-line`, `jazz-phrase`, `interval-cells` | [A] owner basis |

**Harmony**

| L | Content | Exercises | Basis |
|---|---|---|---|
| 0 | Major or minor | `triads` 1, `lesson:major-minor` | [A] |
| 1 | Major and minor triads on the keys | `chord-read` 1 | [S] RCM L1 |
| 2 | + diminished and augmented; tonality | `triads` 2, `scale-types` 1 | [S] G3 |
| 3 | Root, 3rd or 5th; I, IV and V | `ct-degree` 1, `function-ear` 1 | [S] RCM L3 |
| 4 | The dominant 7th; I–IV–I and I–V–I | `seventh-chords` 1, `function-ear` 2–3, `grid-dictation` 1 | [S] RCM L5 |
| 5 | Perfect or imperfect; dim7; I–IV–V | `cadence-types` 1–2, `where-home`, `seventh-chords` 2, `harmonic-dictation` 1 | [S] G6 |
| 6 | Interrupted cadences; modulation to V, IV or the relative | `cadence-types` 3, `modulation` 1–3 | [S] G7 |
| 7 | Plagal; chords with inversions; modulations from minor | `cadence-types` 4–5, `harmonic-dictation` 3, `chorale-rn` 3–4, `modulation` 4–5 | [S] G8 |
| 8 | Cadential 6/4, 9ths, progressions; jazz harmony | `harmonic-dictation` 4–6, `grid-dictation` 3–8, `upper-rootless`, `extensions`, `jazz-changes` | [S] RCM L9–10; [A] |

Modes by ear (`scale-types` 2–5) enter with `owner:` basis, proposed at T4–T6.

**Rhythm**

| L | Content | Exercises | Basis |
|---|---|---|---|
| 0 | Keep the beat | `basics-beat` 1 | [S] Initial |
| 1 | Pulse with the strong beat; a rhythm change | `basics-beat` 2, `rhythm-memory` 1 | [S] G1 |
| 2 | 2, 3 or 4 time; which beat changed | `meter-feel` 1–2, `rhythm-errors` 1 | [S] G2–3 |
| 3 | Simple dictation; name the time | `rhythm-build`, `time-signatures` 2 | [S] G4 |
| 4 | 3/4 and 6/8; tempo changes | `meter-feel` 3, `tempo` 1–2 | [S] RCM L4 |
| 5–7 | Syncopation, mixed and odd meters: `time-signatures` 3 and `rhythm-memory` 2+ are placed at **one** tier each at the audit. Content-less tiers are skipped, so at most 2 levels come from this content | as said | [A] owner basis |
| 8 | Polyrhythm to 7:4, swing | the polyrhythm and swing topics | [A] |

**Sight-reading**

| L | Content | Basis |
|---|---|---|
| 0 | Treble clef | [A] `note-reading` level for the treble clef |
| 1 | Bass clef | [A] |
| 2 | Grand staff; reading rhythm in simple time | [A] `rhythm-read` |
| 3 | Ledger lines | [A] |
| 4 | Sight-singing 5–6 notes (`sight-read`; sung sight items via §3A row 3). **Single exercise:** grouped with the next content tier (the alto clef) until a second sight-singing topic exists | [S] G4–5 |
| 6 | Alto clef | [A], board check at the audit |
| 7 | Tenor clef | [A] |
| 8 | Transposing instruments | [A] `transposition` 2–3 |

Each `note-reading` level id gets exactly one of these tiers at the audit, anchored on the order at gameTiers.ts:143–148.

**Theory**

| L | Content | Basis |
|---|---|---|
| 1 | Note values; key signatures up to 2 | [A] `note-values`, `key-signatures` 1 |
| 2 | Up to 4; major scales | [A] `key-signatures` 2 |
| 3 | Up to 6; the relative minor; triads named | [A] `key-signatures` 3, `circle-fifths` 1–2 |
| 4 | Intervals named; binary, ternary, 12-bar | [S] G6 D (`voice-count` 4, `form` 1–2) |
| 5 | Modes and chord-scales; Roman numerals | [A] |
| 6 | Functions, secondary dominants | [A] `theory-facts` |
| 7 | Modulation means; song forms | [A] `modulation-means`, `song-form` |
| 8 | Jazz theory; the Harris terms (owner-verified only) | [A] |

Theory has no Level 0. It starts at Level 1 (M4).

**Improvisation**

Improvisation starts at Level 1. `call-response` 1, 2 and 3 are three exercises at tiers 1, 2 and 3 [A]. Tier 1 and tier 2 group (2 exercises; passing gives **L2**). Tier 3 groups with tier 5 (the [S] ABRSM Jazz G5 4-bar answer); passing gives **L5**. Tiers 6–8 cover answers over changes [A]. So four passes of call-and-response can never give Level 4: there is no tier-4 content, and a group pays once.

**Content gaps:** Melody L7; Rhythm L3 clap-back; descending intervals at L2; a second sight-singing topic; Improvisation L4.

### 3.5 Ear statuses

| State | en | he |
|---|---|---|
| ready | Level 3 ready · a short check is next | רמה 3 מוכנה · בדיקה קצרה בהמשך |
| seeded | From your piano / guitar / bass / drums / singing: Level 3 ready (§3A.4) | מהפסנתר / מהגיטרה / מהבס / מהתופים / מהשירה: רמה 3 מוכנה |
| after a fail | Level 3 · a short check comes back after more practice | רמה 3 · הבדיקה תחזור אחרי עוד תרגול |
| lapsed | Level 2 · last practised 5 weeks ago | רמה 2 · תרגול אחרון לפני 5 שבועות |

### 3.6 Interim Ear state (if phase E slips; R2)

- Ear areas show the §2.2 "no level" status lines.
- Ear Path sections are labelled by unit only, in today's topic order, with no level headers.
- The Ear seal keeps today's checkpoint.
- `course_levels.ear` is omitted.
- No Ear moment, chips or radar levels are shown.
- **The phase-2 test renders the Ear course with no level source** and checks every screen in the render set (no "Level", no Elo, no crash).

---

## 3A. Ear evidence from other courses (model A) and the leak fixes

### 3A.1 Leaks and freshness (phase E0)

**L1, the unfiltered tags.** The w 0.5 tags (events.ts:46 `*-phrase`, :68 `d-ear`, :101 `quality2/3`) pass `subEvidence`'s `t.w >= 0.5` (path.ts:986). They can ✓ up to 172 Ear steps.

**L2, technique shares into Ear Elo.** `secondTag` (events.ts:39–101) writes about 45 played families into Ear skills.

**Freshness (AF B.4, now part of phase E0):**

| Change | Where |
|---|---|
| `Channel` gains **`'played'`** and **`'time-fresh'`** (row 6) | drills/channel.ts:8 |
| **Novelty = the note-shape fingerprint (AF "Shape"; R3).** The shape key is **not** the item id: many generators seed their material by key (`genKeysEar`, generate.ts:3581, `rng(\`k-ear:${s.kind}:${key}:${op}\`)`; `g-ear` guitarEar.ts:114, :150; `b-ear` bassEar.ts:66; `b-read` bass.ts:1849, :2329; `b-posread` bass.ts:2518; `b-time` synco16 bass.ts:754; 27 `rng(\`…\`)` generators in src/engine/drills), so a new key there is a **new melody**, not a transposition. **`shapeKeyOf(drill)`** (novelty.ts) = `family:level:` + a hash of the sounded material, computed from the generated drill at take time, as AUDIT-FRESH-ITEMS fingerprints it: every event of `drill.notes` (or `drill.listen.notes` for by-ear items) as (pitch − the lowest pitch, onset beat, duration), rounded to 1/24 beat, sorted; drum voices keep their GM note (they are not transposed). **Transposed items collapse to one key; key-seeded random items stay distinct.** No seed and no generator change are needed. **In the copied A-PM-3 text (§3A.8), "shape key" means this fingerprint.** `channelSeen` (fingerprint → last day, union) is stored in `ax:<course>:seen:<family>` rows, sharded by family (SM §4.8) | novelty.ts |
| **`READ_FAMILIES`** (channel.ts:17) gains `d-notation`, and `d-indep` items with `show: 'staff'` (row 4) | channel.ts |
| **`time-fresh`, decided per item (R3):** the **onset fingerprint** = the same hash over (onset beat, duration) of the notes the learner **plays**, pitch dropped (drum voice kept). A take of a time family (row 6) is `time-fresh` when its onset fingerprint is not yet in `channelSeen` and no demo or listen-first preceded it. Which families qualify follows from the code, item by item: **`k-rhythm`** varies the played rhythm per item, so it earns `time-fresh`; **`b-time`** earns it only on its key-seeded rhythm levels (synco16, bass.ts:754), not on levels 4–7 that vary only the click; **`d-time`** 1–9 vary the click, not the played rhythm, so their onset fingerprints repeat and they never earn it. No family list is kept: the fingerprint decides | channel.ts, novelty.ts |
| **Level tests are not practice (SPEC-BADGES v7 A-PM-3).** The canonical text is §3A.8, word for word (steps 0–9 with 0b, 4b, 8b and 9b). In short: a `test` result kind; test session ids `test-<course>-<c|a>-<ts>` built by `testSessionId(course, complete, ts)` and parsed by `testOf` / `toneturn_test_of` (one strict `\d{1,16}` regex, SQL `regexp_match`); legacy unparsed rows count as complete, and a legacy `placement` row counts for `ear`; `TakeOpts.test` / `RatingEvent.test`; `App.take()` books nothing; `onTestEnd` once, from unmount; ledger kind `test`; `practiceEvents()` (B13) and `practiceResults()` (B14) the only readers; the shared `streakDays`. v6's step 10 (run recovery) is dropped in v7 | §3A.8 |
| **Voice events (row 3):** the event builders in Vocal.tsx:1144–1150 (and the memory items after :1150) write `ch`: `ear-fresh` for a sung item heard first whose melody is fresh (a note-shape fingerprint not yet in `channelSeen`, or a fixed melody on first exposure), `page-sight` for a first-sight `v-sight` / `v-quick` item, otherwise `ear-known` / `page-known`. Their Ear skills (`sight`, melody skills) follow §3A.2 row 3, so known sung repeats stop feeding Ear | ui/Vocal.tsx |
| `defaultChannel` (channel.ts:24–33) is rewritten. Returns `played` for derivable families (AF R1). Returns `ear-fresh` / `page-sight` **only** when the item's **note-shape fingerprint** is not in `channelSeen` (first exposure), no demo or listen-first preceded it (R5), and for fixed melodies on first exposure only (R3c); fixed charts become fresh again after ≥ 60 days (R3d). Otherwise `ear-known` / `page-known`. **A true transposition has the same fingerprint, so it is `ear-known`; a key-seeded new melody has a new one, so it is fresh** | channel.ts |
| `takeChannel` (channelPlan.ts:136); hear-and-continue → `played` (repMelody.ts:99, keyIndex.ts:464); lick by ear (LickTrainer.tsx:190); chart comp (Charts.tsx:551); counts, XP and stretch only for novel takes (channelPlan.ts:190–233, App.tsx:2109, :2150–2152, stretch.ts:104); snapshot minutes (snapshot.ts:264); coach demo → `-known` (Drills.tsx:2208) | as listed (AF B.4 rows) |
| **`RatingEvent.ch?: Channel`** is written at creation. `drillEvents(drill, m, at, sessionId, index, ch)` (events.ts:233) takes the take's channel from its three call sites: Drills.tsx:2261, :3359, :3424. `ear-fresh` / `page-sight` on an event **means novel**, so no separate flag is needed | events.ts, Drills.tsx |
| `subEvidence` (path.ts:980ff.) counts a non-primary tag only when `ch` is `ear-fresh` (Melody / Harmony / Rhythm subs) or `page-sight` (reading subs) | path.ts |
| `secondTag` → **`earTagsOf(drill, ch)`**. It writes Ear-course skills only for §3A.2 rows 2–4 and 6, on fresh takes, at the row's weight. Every other second tag goes to `instrument/<skill>` | earCredit.ts |

### 3A.2 The carry-over table (normative; EO §5)

Instrument evidence never gives an Ear level by itself. Only novel `ear-fresh` / `page-sight` takes count.

| # | Evidence | Ear area | Credit | Never |
|---|---|---|---|---|
| 1 | A shared concept step (§3A.6) | its own | ✓; its answers are Ear trials | — |
| 2 | By-ear playing, fresh (`k-ear`, `g-ear`, `b-ear`, `d-ear`, `k-phrase`, `g-phrase`, `b-phrase`) | Melody, Harmony, Rhythm by sub tag | readiness at full weight; ✓ at the tier; a seeded round once §3.2 readiness holds | repeats in a new key; after a demo; Harmony from a melody line |
| 3 | Sung, fresh (voice; `ch` from Vocal.tsx, §3A.1) | Melody (intervals, degrees); Sight-reading 4 (sight-singing) | full weight | vocal technique; known repeats |
| 4 | Sight-reading on the instrument, `page-sight` (**= `READ_FAMILIES`**: `k-read`, `g-reading`, `b-read`, `b-posread`, `b-up-read`, `d-read`, plus `d-notation` and `d-indep` staff items, added in E0) | Sight-reading tiers 0–3 (`notes`, `rhythm-reading`) | readiness at 0.5; ✓ up to the tier played | tiers 4+; `-known`; written scales |
| 5 | Playing from a symbol (harmony, voicing, Harris, walking, chart, form families) | Theory only | `knows` ✓ plus a seeded Theory round | any Melody, Harmony or Rhythm credit; any Elo |
| 6 | Time measured, **`time-fresh` only** (a time item whose onset fingerprint is unseen, §3A.1: in practice `k-rhythm` and the key-seeded `b-time` levels; `d-time` never qualifies) | Rhythm tapping topics | ✓ up to the instrument's Time level tier; `timing` at 0.5 on tapping subs | fixed rhythms; repeats; dictation, meter, swing by ear (their `meter` tags are removed) |
| 7 | Technique; improvisation families | none | none | everything |
| 8 | Instrument level | none directly | the seeded-round cap (§3A.4) | a level copied across |

### 3A.3 `knows` records

`knows:<conceptId>` = `{tier, at, src}`, written at a harmony or chart Stage A pass on a Theory-mapped concept. It is stored in `ax:ear:store` (union). It gives Theory ✓ and a seeded Theory round. Never Elo, never readiness.

### 3A.4 First Ear open and seeded rounds (P11)

**When.** At the first Ear open, and whenever new carry-over exists. An area with carry-over (rows 2–6) is offered a check **only when it meets §3.2 readiness at tier t** (accuracy included: P(q ≥ 0.65) ≥ 0.9, n ≥ 20 on ≥ 3 days), counting the carry-over at its row weights plus the area's own trials. There is no count-only trigger (R4).

**Copy.** One card per course:
- intro: "Your piano playing already counts here. A check of about 3 minutes (at most about 6) can start you higher." / "הנגינה בפסנתר כבר נחשבת כאן. בדיקה של כ־3 דקות (לכל היותר כ־6) יכולה להתחיל אתכם גבוה יותר.";
- one row per area: "<AxisName> · From your piano: Level 3 ready" / "<AxisName> · מהפסנתר: רמה 3 מוכנה". The source word follows the evidence (m18): piano, guitar, bass, drums, singing;
- buttons: "Check now" / "לבדוק עכשיו", "Later" / "אחר כך".

**The cap (row 8, m6).** t ≤ the related instrument area's shown level + 1. If the related area has no level, the cap is Level 1.

| Ear area | Related area |
|---|---|
| Melody, Harmony | that course's By ear (voice: Pitch) |
| Rhythm (by-ear rows) | By ear |
| Rhythm (row 6, `time-fresh`) | that course's Time (bass: Time & groove; drums: Grooves) |
| Sight-reading | that course's Sight-reading |
| Theory (row 5) | Harmony & voicings (bass: Lines & harmony; drums: none, cap 1) |

**Outcome.** Passing gives t and every level below it. Failing follows §3.2 condition 4. A level is never copied.

**The Ear level test** starts each area at its seeded t (`placementPriors`).

### 3A.5 The geography steps (P14, corrected to the facts; R7)

| Steps | What they are (topicsInstrument.ts) | Rule |
|---|---|---|
| `fret-chords` 6–7 | Bass content ("Bass: root, fifth, octave", "Bass: arpeggio shapes", :376–377). `levelPlays` is `[]` for them (:369), and the comment at :366–367 says they duplicate `bass-shapes` | **Leave Ear; no path.** Linked as `CONCEPTS` members of `bass-shapes` 1–2 |
| `fret-scales` 5 | Bass walking approach notes, "'bass-shapes' level 3" (:489); `levelPlays` `[]` (:491) | **Leave Ear; no path.** Linked to `bass-shapes` 3 |
| `string-notes` 1–4 | Bowed strings (`BOWED`, `forPlays: ['strings']`, first position, :265–283) | **Leave Ear. Hidden while no course offers strings** (a learner may pick "strings" in Intake, Intake.tsx:441, but no strings course exists) |
| `key-notes` 1–3 | keyboard map | stays in Ear, shared (`isKeysForAll`, courses.ts:194) |

**`inCourse` fix (courses.ts:190–206).** A step is an *instrument step* when any of these holds:
- its topic declares `forPlays` or `levelPlays`, even an empty or unmapped entry;
- its skill is `instrument`;
- its topic is in the **closed** instrument-geography set `INSTRUMENT_GEOGRAPHY` (m17): `fret-notes`, `string-notes`, `fret-intervals`, `fret-chords`, `fret-scales`, `bass-notes`, `bass-shapes`, `bass-intervals`, `bass-scales`, `key-notes`, `key-read`, `key-shapes`, `key-scales` (every `TOPIC_GEN` of topicsInstrument.ts except `play-back`). A new geography topic must be added to the set, or G8-d fails on it.

An instrument step belongs to the courses that `INSTR` maps from its plays, and **to no course** when nothing maps. It is **never** Ear, except for `isKeysForAll`. So an untagged or unmapped instrument-geography topic can never land in Ear again (G8-d).

**The generators stay (m12).** `bass-shapes` generates from `fret-chords` 6–7 and `fret-scales` 5 (topicsInstrument.ts:596, :608), so their `TOPIC_GEN` entries are kept; only their path membership changes.

**Migration.**
- Step ids are unchanged, so `facts.steps` keep their ✓.
- For a learner with ✓ on `fret-chords` 6–7 or `fret-scales` 5, the linked `bass-shapes` step shows ✓ through `CONCEPTS`.
- `string-notes` ✓ is kept but has no visible path.
- Ear units are rebuilt without these steps. A sealed unit stays sealed.
- Past rating events of these topics are refolded under `instrument/geography`, out of the Ear skills.
- The coordinator tells the owner about the routing correction. It is not a new owner question.

### 3A.6 Concept ids

`CONCEPTS` maps one conceptId to member step ids. Seeded from EO §2(a):
- `note-values` ↔ `drum-values`;
- `time-signatures` ↔ `d-count` 1 and 3;
- `note-reading` ↔ `key-read`;
- the Ear sight-singing steps ↔ `v-sight`;
- audiation;
- `fret-chords` 6–7 / `fret-scales` 5 ↔ `bass-shapes` 1–3 (§3A.5);
- the 11 ids already shared.

The audit completes the list to about 20, each entry with a reviewer and date (Ear-MAP-3). A ✓ on any member is a ✓ on all of them. Answers count once.

### 3A.7 Course-change checklist (Ear, Guitar, Bass)

| Item | Change |
|---|---|
| Course openers | Ear lists the carry-over. Guitar and Bass are unchanged (no step moves in) |
| Unit openers | Ear units without the 7 steps are rebuilt and their openers re-derived |
| Skill map / radar | The Ear radar on v7 axes |
| Level test | The Ear test with the seeded start; the 7 steps removed from Ear strands |
| Path | Level sections (§5) |
| Guards | G8 |

---

### 3A.8 Level tests are not practice (SPEC-BADGES v7 A-PM-3, word for word; phase E0)

This is the canonical cross-spec text, copied from SPEC-BADGES v7 (`605a3f6a`) §10. Its preamble there: Canonical text (v7), for PM §3A.8 and phase E0. **PM copies all of it word for word; TV copies steps 0, 0b, 5 and 6 and the `streakDays` definition** (one list), with TV v17 canonical for `openTakeXp`, the field map and the fixture names. It is a bug fix and ships with E0, which already rewrites `defaultChannel` and extends `drillEvents` at the level-test call sites. It is a **superset of TV v17's client list** (`streakDays` replacing `practiceDays`, `addSessionStats`, the five-answer `markPracticeDay`, `sessionsSince`, `resultMinutes`, `bookDrillTake`, the `xpCounted` tail, `KINDS`, `onTestEnd`, `complete`, `openTakeXp`, `toneturn_friends.lessons_done`), and its test ids follow the TV round-15 ruling (`test-<course>-<c|a>-<ts>`, strict regex). It replaces v6's A-PM-3 (v7 drops v6's step 10 and the `testRun` recovery, D19) and PM v6's §3A.8 text.

**0. The `test` result kind (client and server).**
- `resultKind(sessionId, lessonId)` (TV engine/resultKind.ts) and its SQL twin `toneturn_result_kind(p_session, p_lesson)` return **`test`** for the lessons **`placement`** (the Ear level test, Find my level) and **`technique-test`** (the instrument level test). This set is closed: these are the only level-test result ids on HEAD (courseStart.ts:207 `levelTested`; App.tsx:5078; Lesson.tsx:226–228 for `placement`). A future level test adds its id here first. The voice level test writes no row (step 5).
- The rule is matched **after `reward` and before every other kind**, so a level test is never `technique`, `ear` or `games`, whatever its session id.
- **A `test` row gives:** no practice day and no streak day (client `streakDays` and the server streak alike), no session (`sessionsSince`, courseStart.ts:197), no `addSessionStats` (progress.ts:1568–1578), no measured minutes, no XP. Its ledger kind is `test`.
- It still counts for `levelTested` (courseStart.ts:207) and for the level-test result screens.
- `tv-kind-parity-sql` enumerates `placement` and `technique-test` and expects `test` for both.

**0b. `applyResult` on a `test` row** (progress.ts:866–908). Let `t = resultKind(r) === 'test'`.
- **Kept:**
  - the row is appended to `history` (:897);
  - `lessons[r.lessonId]` is updated (:891–895; `levelTested` and the result screens read it);
  - `applied` gets the event id;
  - for `placement`: the `set` items' events, which seed the ratings (:872), and `placementUnlocks` (:882).
- **Every event built from the row carries `test: true`**, the `set` events included. The flag is **derived from `resultKind(r)` inside `applyResult`, never stored**, so `rebuildProgress` (sync.ts:35, which re-applies server rows whose `items` jsonb has no `test` key) gives the same flag.
- **Skipped:**
  - `statsAfterResult` (stats.ts:390–406): `statsDays` sessions, xp, ms and `byArea` items, `counts.lessons` (today only `placement` is excluded, :401), `counts.perfect`, `records.fastPerfect`;
  - `addSessionStats`;
  - `xp`;
  - `bumpStreak` (:898);
  - `scheduleReview` (:901);
  - `snapshot`;
  - `resultDays` (SPEC-BADGES §1.1);
  - `finePitch` (SPEC-BADGES E05).

  So a level test reaches no monthly challenge (`completedChallenges` sums `statsDays.byArea`, ranks.ts:385–409), no quest minutes (TodayCards.tsx:131), no Stats day (Stats.tsx:62, :554, :579, :679), no personal record (Stats.tsx:743) and no Compare "past me" (Compare.tsx:269).

**1. `TakeOpts.test?: true`** (ladder.ts:21). `applyTake` (ladder.ts:119) with `test` returns the state with every ladder field unchanged: `cleanBpm`, `goalBpm`, `streak`, `fails`, `ewma`, `takes`, `last`, `activeMs`, `history`, `passLog` (no conversion from `history` on old items, :125), `channels`, `rubato`, `firstClean`, `vyN`, `targetBpm` (:127). Today :150 and :152 write `last` and `activeMs`.
- It writes only `ItemState.test = { n, clean, sight, fresh, bestBpm, at }`. drillMerge.ts merges it as max per field, latest `at`, beside `activeMs` (:77).
- It records the shape key in E0's **`channelSeen`**, so the item's next practice take is never fresh.
- A test-only item (`takes: 0`) counts for no "started" reader: `familyLevel` (ladder.ts:360 filters `takes > 0`), axis ranks, projection, Level 0.

**2. Events.**
- **Drill events:** Drills.tsx:3358 and :3423 pass `test: true` to `applyTake`. Drills.tsx:3359 and :3424 call `drillEvents(d, m, at, session, n, ch, { test: true })` (events.ts:233, the signature E0 extends with `ch`), which adds **`RatingEvent.test?: true`** (rating.ts:42). These events live only on the device and in its drill items, never in a row.
- **Row events** (Ear placement answers): flagged by step 0b from the row's kind.
- The internal Elo fold keeps test events for adaptivity (PM §2.6), because that is never visible. No other reader sees them (step 8).

**3. `App.take()` with a test take** (App.tsx:2199) books nothing:
- no `bumpTake` / `takeCounts` (:2206);
- no `noteTake` / `drillSession` (:2213);
- no `saveRun(… bandMs)` (:2217);
- no `creditTodayTake` (:5035, :3240);
- no channel note.

It calls only `store.recordDrill(st, evs, 0, m, { test: true })`. The flag reaches App through `onTake`'s `m.test`, which the level test sets in Drills.tsx.

**4. `recordDrillNow`** (progress.ts:1047–1068) with a test state:
- adds the test events to `ratingEvents` (`withEvents`, :1065) for the internal Elo fold only;
- **skips `statsAfterEvents`** (:1066), so `addItems` (stats.ts:316–326) puts nothing into `statsDays[day].byArea`, and `statsHours`, `records` and the peaks (`addLevels`) do not move;
- **skips `snapshot`** (:1067);
- writes no `stats.days`, no XP, no counts, no `withDrillGains`, no `takeCounts` and no `badgeFacts` `chal:*` entry.

So monthly challenges (ranks.ts:385–409), `statsHours`, records and snapshots never move from a test. **`bookDrillTake(state, prev, verdict, test)`** (storage/practice.ts:230–239) books ledger kind **`test`** and **does not add the lap to the module `run`** (:237–238). So the next technique row's `durationMs`, which is `takeRun()` + tail (:261–267), never holds test minutes. Placement outputs (`placedTier`, start goals) come from the level test's own result path (Drills.tsx:700–704 `summary` → `drillStart`), not from takes.

**4b. The five-answer practice day.** Lesson `onStep` (App.tsx:4281–4283) does **not** call `store.markPracticeDay()` when the lesson is `placement`. `markPracticeDay` (progress.ts:1343–1352) would otherwise add a `stats.days` day from Find my level.

**5. The writers, one per test.**
- **Test ids** (binding on BADGES and TV; TV round-15 ruling). The server row has no `complete` column, and the row's `course` is local-only (sync.ts:11–24; cloud.ts `toRow` / `fromRow`). So every level-test row's session id carries both: **`test-<course>-<c|a>-<ts>`**, where `c` = complete and `a` = abandoned.
  - **Parser:** `testOf(sessionId): { course: CourseId; complete: boolean } | null` (engine/resultKind.ts, beside `resultKind`). It uses the **strict regex** `^test-(keys|guitar|bass|drums|voice|ear)-(c|a)-\d{1,16}$`.
  - **SQL twin:** `toneturn_test_of(p_session) returns table(course text, complete boolean)`, immutable and internal, using the same regex through `regexp_match(p_session, '^test-(keys|guitar|bass|drums|voice|ear)-(c|a)-\d{1,16}$')`, never `split_part`. TV's `tests[*].{day, course, complete}` reads it.
  - **Parity test:** **`tv-test-session-parity`** runs both over the same ids, including malformed ones (`test-jazz-c-1`, `test-keys-x-1`, `test-keys-c-`, `tech-1`), which return null on both sides.
  - **One builder:** `testSessionId(course, complete, ts = Date.now())`. Every level-test writer uses it.
  - **`levelTested(c, history, drillStartFamilies)`** (courseStart.ts:206–210) becomes:
    - **for rows:** true iff some row has `testOf(h.sessionId)` with `course === c` and `complete`. **Legacy rows** (lesson `placement` or `technique-test` whose id does not parse) **count as complete**: an unparsed `placement` row **always counts for course `ear`**, and an unparsed `technique-test` row uses `h.course` on the device that holds it (legacy only; TV v17). No other row field is read;
    - **its `drillStart` branch stays** (courseStart.ts:208–209);
    - **voice:** `DRILL_PREFIX` (courseStart.ts:154) gains `voice: (f) => f.startsWith('v-')`. The completion flag already exists: VoiceLevelTest's `onDone` writes `settings.drillStart` entries for its `v-*` families (Vocal.tsx:450), synced settings, and only a finished test calls `onDone`. Only that `DRILL_PREFIX` entry has to be added.
  - `sessionsSince` (courseStart.ts:197) skips every row whose kind is `test`.
- **Instrument test.** `TechLevelTest` (Drills.tsx) **owns the counts and calls `onTestEnd(complete, { takes, clean })` exactly once, from its unmount cleanup**:
  - `complete` is true when its `onDone` (Drills.tsx:702–705) ran before the unmount, else false;
  - with `takes = 0` it calls nothing.

  So navigation (menu, bottom bar, Android back on the hash route), the header back (Drills.tsx:688, which **only navigates** now) and a finished test all end the same way.
  - **`complete` means Done was pressed on the summary** (Drills.tsx:3404 → `onDone`). Leaving from the summary screen without Done writes an `a` row and drops the summary's starts, which is HEAD's `drillStart` behaviour. A UI choice, kept.
  - **Reload or close** gives no unmount, so it writes **no row** and the course keeps offering the test (D19). There is no `toneturn.testRun`.
  - App writes the row at once through **`testResult(course, takes, clean, complete)`**: lesson `technique-test`, id `testSessionId(course, complete)`, `xp` 0, no `durationMs`, `total = min(takes, 50)` and `firstTry` scaled to it (server CHECK `total` 1..50, TV §4.3). **0 takes, no row.**
  - `onTestDone` (App.tsx:5078) and `onBack` (App.tsx:5053–5055) never write a test row. `onBack` writes `techResult` only for practice takes after the test (step 3 keeps test takes out of the tally).
- **Ear test (Find my level).** The named writer is the Lesson path (Lesson.tsx:226–228 → `resultFromSession` progress.ts:789 → `recordCompletion`). **Its course is always the constant `ear`**: the Lesson's `sessionId` for `placement` is `testSessionId('ear', true)`, whatever the active course. `jazz` is not a course id (courses.ts:9).
  - A Find my level left before its end writes no row today (the Lesson records only on finish), so the Ear test has no `a` id.
  - `resultFromSession` sets `xp: 0` (SPEC-BADGES D18).
  - **`bookResult`** (storage/practice.ts:251–274) books the lap under ledger kind `test` and returns the row **without `durationMs`**.
- **Voice level test** (VoiceLevelTest.tsx) **writes no row** and calls no `recordVocal` (Vocal.tsx:838, VoiceTimed.tsx:114). Its completion is the `drillStart` flag above; its time is handled in step 6.
- **Server (TV-owned):** `toneturn_friends.lessons_done` excludes kind `test` rows (today it excludes `placement` but counts `technique-test`).

**6. Time and minutes.**
- `KINDS` (practiceTime.ts:35) gains `'test'`. **Every level-test screen** sets the clock kind `test`: the instrument test, the Ear Find my level lesson and VoiceLevelTest.
- `bookResult` books a `test` row under `ledgerKindOf('test') = 'test'`. Its `xpCounted` tail (:262–268) books under the row's own kind, never a hard-coded `technique`.
- `measuredMsOn` (practiceTime.ts:300) excludes `test`, as it excludes `tool`. So `measuredDays` (:306) → `markPracticeDay` and the TV `dev.min` never see test minutes.
- **`resultMinutes`:** `resultArea` (engine/resultMinutes.ts:15–22) returns `null` for kind `test`. `resultMinutesByDay` (:26), `resultMsByDay` (:41) and `withResultMinutes` (:62) therefore give a test row no minutes and no practised day. Today `placement` is classed `ear` and any `tech-*` session `technique`.

**7. Selection.** `unseenIn` (channelPlan.ts:263) and the piano sight dose (:295) read E0's `channelSeen` and `ItemState.test`, not `takes`. A tested item is not "unseen".

**8. One event reader: `practiceEvents(p)`** (storage/progress.ts) = `p.ratingEvents` without `set` and without `test`.
- **Moving onto it:**
  - quests (`dailyQuests`, quests.ts:43, :65, via TodayCards.tsx:136);
  - Path (Path.tsx:176); PracticeDiary `plateausOf` (:667);
  - SkillMap (:136, :206); Arcade (:310, :393); Compare (:78); Extras (:64); Insights (:70) and Lesson (:233), if they survive PM;
  - Stats (:503, :553, :576);
  - App.tsx :576 (`recentBySkill`), :4083, :4617;
  - `streakDays`' `g:` branch (today `practiceDays`, progress.ts:1595);
  - `withRatingGain` / `weekGains` (:205–214);
  - `statsAfterEvents`; snapshots;
  - `earTagsOf`, `subEvidence`, Ear readiness and the cold trials (PM §3.2, §3A);
  - SPEC-BADGES `badgeCtx`.
- **Allowed raw readers** (each with a reason in `tests/guards/allow.ts`):
  - storage/progress.ts writers (id dedupe :207, :1021, :1063, :1213, :1285, :1297; trim :198; `ratingsOf` :192);
  - the Elo fold;
  - `catchup.ts` (:36, reads `set`);
  - App.tsx `recalibration` (:1693, :1698);
  - the rebuild merge (sync.ts:39–50);
  - `?.length` in dependency lists (Path.tsx:214, App.tsx:1677, :1817).

  achievements.ts:168 and rankBadges.ts:49, :71 go with their files.
- **Guard G-EV** (SPEC-BADGES B13).

**8b. One result reader: `practiceResults(p)`** (storage/progress.ts) = `p.history` without rows of kind `test`, `reward` or `self`.
- **Moving onto it** (the `progress.history` readers on HEAD that count practice):
  - the quests' `sessions` and minutes (TodayCards.tsx:129–136) and `examCard` (:40);
  - Compare (:219);
  - Stats (:297 `resultMinutesByDay`, :376 `useWeekMinutes`);
  - App.tsx :360, :444, :1130, :1505, :1686, :1880, :2367, :2872, :2891, :3692, :3746, :3753, :3768, :3807 (`sessionsSince`), :4297, :4325, :5090, :5421, :5431;
  - Asides.tsx:58; Extras.tsx:21; Home.tsx:115; PracticeDiary.tsx:539;
  - courseStart.ts:165, :167;
  - momentum.ts:154;
  - App.tsx:2984 (`repDueKey`), App.tsx:2989 (`progress.history.length` in a dependency list), Friends.tsx:334 (`CourseXpLine`);
  - progress.ts:1561, :1589 (`streakDays`, today `practiceDays`), :1606, :1608 (gems);
  - snapshotInputs.ts:34.
- **Allowed raw readers** (with reasons):
  - the writers (`applyResult`, the store);
  - sync.ts and cloud.ts:132 (`currentResults`, the upload);
  - `levelTested` (courseStart.ts:207, which needs complete `test` rows) and its call site App.tsx:3808;
  - freshStart.ts:98 (any row means the app was used);
  - PracticeLog.tsx:28, :33 (`self` rows by design);
  - the history list (Stats.tsx:817, :895), which shows a `test` row as "Level test · Keys" (TV §4.2) and never counts it.
- **Guard G-RES** (SPEC-BADGES B14).

**9. Tests.**
- SPEC-BADGES B6 fixtures (a)–(e): placement only; `startTest`; the hub test, then 3 practice takes, then `onBack`; Show me; the voice test; Ear Find my level with a rebuild. Each asserts one `test` row or none, unchanged practice data, seeded ratings and unlocks, and `test` on every placement event after the rebuild. Also B12, B13 and B14.
- G8: a level-test `ear-fresh` check writes no Ear skill, and a Find my level answer is never an Ear cold trial.
- TV `tv-kind-parity-sql`, `tv-server-streak-matches-client`, `tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete`, `tv-test-reload-no-row` and `tv-hub-test-then-practice-onBack`, with the unmount timing.

**9b. Tests added in v5–v7** (TV names where TV owns them):
- **`tv-test-end-unmount-complete`**: a finished test writes one `test-<course>-c-<ts>` row from the unmount, and `levelTested` becomes true.
- **`tv-hub-test-then-practice-onBack`**: a hub test, then 3 practice takes, then `onBack`. One `test` row at the test's unmount, plus one `technique` row covering only the 3 takes.
- **`tv-test-end-unmount-incomplete`**: 2 test takes, then each in-app exit (the header back, the Today tab, Android back on the hash route) writes one `test-<course>-a-<ts>` row from the unmount, and `levelTested` stays false. **`tv-test-reload-no-row`**: 2 takes, then a reload, writes nothing, and the test is still offered (D19). 0 takes writes nothing.
- **`tv-test-session-parity`**: `testOf` and `toneturn_test_of` agree on valid and malformed ids; a legacy unparsed `placement` row counts complete for `ear` and a legacy unparsed `technique-test` row counts complete for its `h.course` for `levelTested`; voice `levelTested` is true only after VoiceLevelTest's `onDone`.
- **Second-device fixtures** (after `syncProgress` on device B, which never saw the tests):
  - a complete keys test from device A: B's `levelTested('keys')` is true;
  - an abandoned guitar test from A: B's `levelTested('guitar')` is false, and TV's `tests[*]` shows `guitar`, `complete: false`;
  - an Ear Find my level from A: its row's `rowCourse` is `ear` on B, and every event on B carries `test`;
  - a practice row from A: B's F01 for that course comes from `rowCourse`, never from a `course` field (which B's copy lacks).
- **Streak fixture:** a puzzle-only past day and a weekly-target rest day. P01 equals `streakOf(...).best` on the same device.
- **P05 fixtures:** device A answers 40 Ear items in the month's challenge area; after B syncs, B's P05 count is 40, not 80. **A month reached by game rounds alone** gives P05 I, and the challenge card shows the same tier on both devices.
- **A test-takes-do-not-move fixture:** an instrument test, then `completedChallenges`, `statsHours`, `records`, the peaks and `snapshots` are unchanged.

**For TV's next round:** TV v17 (`b168425c`) already matches v7: the unmount writer, `testSessionId(course, complete, ts)`, the `\d{1,16}` regex with `regexp_match`, no step 10, no `testRun`, `streakDays`, the legacy rule (unparsed `placement` → `ear`, unparsed `technique-test` → `h.course`) and the fixture names `tv-test-end-unmount-complete`, `tv-test-end-unmount-incomplete` and `tv-test-reload-no-row`. It remains canonical for `openTakeXp`, `PROGRESS_FIELD_CLASS` and fixture names. PM copies all of A-PM-3.

**Cross-references for this copy (PM's own, not part of it).** The copied text names **TV v17 (`b168425c`)** as canonical for `openTakeXp`, `PROGRESS_FIELD_CLASS` and the fixture names; TV v17 holds the strict parser `testOf` / `toneturn_test_of` (`\d{1,16}`, SQL `regexp_match`). PM cites the same version. "Shape key" in the copied text means §3A.1's note-shape fingerprint.

**PM addition for the voice level test (m4; not part of the copied text).** Step 5 has VoiceLevelTest write no row and no `recordVocal`. Its sung items still enter **`channelSeen`** by their note-shape fingerprint (VoiceLevelTest.tsx, rendered at Vocal.tsx:446, runs `VocalSession` / `TimedSession` in test mode, which passes `test: true` to the novelty writer), so the next practice take of a tested melody is `ear-known`, never a row-3 `ear-fresh` trial. G8-j covers it.

## 4. Effort

- **XP "Level N" leaves:**
  - `level.ts` is deleted;
  - `LevelRing` and the `PlayerStrip` level line go (Arcade.tsx:132–170);
  - Recap `LevelBar` (Recap.tsx:416, called at :254) → `XpLine` "+35 XP · this week 240";
  - the keys `levelN` / `levelUp` / `levelXp` (strings.ts:20–22, :955–957) go.
- **League:**
  - `firstTier` (league.ts:53) is deleted;
  - `toneturn_league()` places new players at tier 1;
  - daily peers: §10.2.
- **Momentum:**
  - `promotions` = area level-ups of Level ≥ 1;
  - `levelUpBonus` replaces `promotionBonus` (momentum.ts:162), +100 XP once per area and level;
  - `WeekGains.rating` (momentum.ts:22, :27, :30; storage/progress.ts:214) is removed.
- **Where effort shows (§4.4):**
  - The Effort card reads "Effort · this week" with "Does not change your level".
  - On the **friend** card the effort line shows only when `canSeeActivity` (stats.ts:886).
  - **The teacher always sees** the effort line and `course_levels`, whatever `shareStats` says (TV A-PM-TV-1, owner-decided; m10).

---

## 5. The Path as a level ladder (A+)

### 5.0 Rules

| Rule | Detail |
|---|---|
| Sections | Levels 0…top. These replace `Section` (path.ts:114), `sectionOf` (:286) and `sections` (:271–272, :1752–1758). Header "Level 3 · ≈ ABRSM 4" (Ear: no hint until the gate) |
| Step placement | By content tier: `contentTierOf` (technique), `EAR_TIER` (Ear), the level a concept introduces (others) |
| Units | Inside one section |
| Markers | One per counted area at its level's section (slide 3); hollow at the placed section |
| Past sections | A section below the lowest counted area's level shows "done" / "הושלם", folded |
| Above | Fold into "Levels 5 to 8 · open on the way" |
| Concept nodes | "introduced" / "הוצג", or "concept" / "מושג" |
| Technique nodes | Derived (`unitStatus`): new · learning · near · closed |
| `rankHold` | Deleted |

### 5.1 Stars and step status

- `masteryStars` (path.ts:1940–1965) returns **0–3 plus `secured`**. Its `MASTER_STARS` and literal `4` returns go.
- **`secured`** (m9):
  - topic steps: ≥ 2 sessions ≥ 3 days apart, **and** ≥ 5 answers on the step's topic with EWMA accuracy ≥ 0.85, **and** no speed term. This replaces path.ts:1956–1961, whose `!ev || ev.n < 5` branch made it vacuous. It is a spaced-accuracy rule, not a cold test;
  - vocal steps: the next vocal stage is reached (path.ts:1948–1951).
- `stepLadder(opened, stars, secured, areaAtTier)` (statusLadder.ts:149):
  - new when not opened;
  - learning when stars < 3;
  - **near** at 3★;
  - **closed** at 3★ with `secured`, or once the step's area level ≥ the step's tier.
- `levelStars` (plan.ts:180–193) caps at 3; `LEVEL_MAX_STARS` (plan.ts:219) = 3.

### 5.2 pathMastery under the cap (R3)

| Reader | Rule |
|---|---|
| `decorateMastery` (pathMastery.ts:63–92) | `state: 'mastered'` → **`'done'` with `status: 'closed'`**. The silver fade becomes **`stale`**: a *closed* step whose recency (`keyMastery.recency`) < `FADE_BELOW` (≈ 30 days unplayed). It keeps its ✓ and its seal, shows a small "refresh" / "לרענון", and re-enters the strengthen queue |
| `strengthenDrills` (:216–228) | A technique step stays in the strengthen queue **until every key of its level is closed** (the `keys12` rung, `levelLadder`), or while it is `stale`. All 12 keys keep working (memory: all-12-keys) |
| `strengthenStep` (:231–240) | A topic step stays until `closed`, or while `stale` |
| `unitMastery` (:115–122) | §5.3 |
| `nearMastery` / `leadsTo` / `masteryLine` (:172–205) | count closed steps against the §5.3 seal; copy "One more step and unit {name} is sealed" / "עוד צעד אחד, ויחידה {name} נחתמת" |
| `missingFor` (:137–170) | Needs: `keys` ("2 more keys at the target tempo"), `checks` ("one more spaced session"), `concept`. **The `need: 'speed'` branch (:170) is deleted** |
| path.ts:1207, :1210 (`ms >= 5 ? 'mastered'`), :1234, :1971, :1973, :2081; workout2.ts:186; repLibrary.ts:318; App.tsx:1858, :3798; openers.ts:1052; Path.tsx:73–75, :118–120, :355, :433–437, :465, :470, :496, :666, :796 | `'mastered'` leaves `StepState` (path.ts:91). Readers test `'done'` and the step's status |
| Comments | App.tsx near :1848, badges.ts:1120, path.ts:139, :1204, stats.ts:61 are rewritten |

### 5.3 The seal (m11)

- **Instrument units:** every concept ✓, every technique node closed, every other step closed, and the checkpoint passed.
- **Ear units:** every concept ✓, every step closed, and the checkpoint. **The checkpoint is the promotion round of the unit's main area** (the area holding most of its steps) **at the unit's section level.** If that area already holds that level or higher, the checkpoint is already met and the unit seals as soon as its steps are done.
- **Rewards:** "Unit sealed" / "היחידה נחתמה", +50 XP (effort). The seal badge belongs to SPEC-BADGES.

---

## 6. Screens (each follows its slide; area names via `AxisName`, levels via `LevelName` and `levelLabel`)

### 6.1 Overview (Stats.tsx `OverviewV2` :368): slide 2

- **Hero:** `LevelMark` 64; "Piano · course level" / "פסנתר · רמת הקורס"; the level name and hint; the bar; the §2.3 line.
- **Areas card:** §6.2, on every course, voice and Ear included.
- **Effort card:** §4.
- **Removed:**
  - the pp–ff chips and "points to" (:381–401);
  - `OverviewView`'s Ear Elo card (:500–526);
  - `EarChordCard` and `DomainTiles` (App.tsx:4358–4359).

### 6.2 Progress by area (AreaProgress.tsx): slide 2

**Rows:**
- `AxisName` + definition;
- the hint;
- `LevelName`;
- the bar;
- "Next: <exercise>";
- "2 of 3 exercises" / "2 מתוך 3 תרגילים".

Never "0 of N": "Next: Level 3 · 3 exercises" / "הבא: רמה 3 · 3 תרגילים".

| State | en | he |
|---|---|---|
| placed | Placed: Level 3 · confirmed as you play | שיבוץ: רמה 3 · מתאשר תוך כדי נגינה |
| provisional (expanded only) | Provisional | זמני |
| top of material | Top of the current material (Level 5) | הגעתם לראש החומר הקיים (רמה 5) |
| opens later | Starts at Level 5 · opens after <AxisName> Level 4 | מתחיל ברמה 5 · נפתח אחרי <AxisName> רמה 4 |
| band ready | Level 5 ready · one take with the band confirms it | רמה 5 מוכנה · נגינה אחת עם הלהקה מאשרת |
| band not needed | No band take is needed at this level yet | ברמה הזאת עדיין לא צריך נגינה עם להקה |
| cold checks (Stage B) | More cold checks at this level | עוד בדיקות קרות ברמה הזאת |
| new exercise | A new exercise was added at this level | נוסף תרגיל חדש ברמה הזאת |
| current form (expanded; Stage B, and Time and Improvisation in Stage A too) | Current form: Level 2 | הכושר הנוכחי: רמה 2 |
| top | Level 8 · the top of the scale | רמה 8 · ראש הסולם |
| Ear ready (§3.5) | Level 3 ready · a short check is next | רמה 3 מוכנה · בדיקה קצרה בהמשך |

**Facts line:** "4 exercises · 2 passed · 1 near the target · ♩96" / "‏4 תרגילים · 2 עברו · 1 קרוב ליעד · ♩96".

**Stage A expanded row (M13):** facts, "What fed this area" and "Plays in". No current-form line, except Time and Improvisation.

Empty copy (:89): "After your first exercise, each area shows its level and the way to the next one here." / "אחרי התרגיל הראשון יופיעו כאן הרמה והדרך לרמה הבאה בכל תחום."

### 6.3 Over time (ProgressOverTime.tsx)

- Status ladder: learning → near → closed (:212, :219, :306, :370–377).
- **"Levels over time"** per area, including Ear, replaces "Level, by area" / "From the rating in each area" (:396–411, `Snapshot.level`).
- The "By ear and reading" card (:432–440) shows `AxisName` By ear and Sight-reading.
- Series (:331–332) and the Improvisation title (:508) use `AxisName`.
- Channels use `channelLabel`.

### 6.4 CourseLevels and Profile: slide 7

- Chip: `LevelMark` 22 + "Piano · Level 2".
- aria (CourseLevels.tsx:28): "Your level in each course" / "הרמה בכל קורס".

### 6.5 Skill map: slide 4

- **Rings:** Levels 1…top; the rim is the top ring (Level 8; voice Level 7).
- **Value:** (level + min(into, 0.9)) / top, below the rim until the top level. This also caps the Ear radar, which today can reach 1.0 (Stats.tsx:446).
- **The dashed course ring:** light #b4530a, dark #ffd43b. Key: "Course level 2 · Rim = Level 8" / "רמת הקורס 2 · השפה = רמה 8".
- **Axes:** v7 axes for every course, Ear included (Melody, Harmony, Rhythm, Sight-reading, Theory, + Improvisation).
- **Hollow points:** placed, band-ready, provisional.
- **The list** under the radar: `AxisName` + `LevelName` per row.
- **SkillMap.tsx:83–93** (the per-section row facts) → `LEVEL_WORDS`:
  - "No stages in this course yet" / "עוד אין שלבים בקורס הזה";
  - "{n} stages closed";
  - "{a} of {b} stages in progress";
  - "{n} stages · not started yet".
- **Removed:**
  - `EarChordCard` (:415–432);
  - the band and Elo row text (:191, :352);
  - `TrendDetail` (:206).

### 6.6 Path: slide 3

- §5.
- **Copy:**

  | Item | en | he |
  |---|---|---|
  | Section header | Level 3 · ≈ ABRSM 4 | רמה 3 · ≈ ABRSM 4 |
  | First section | First steps | צעדים ראשונים |
  | Marker | Here: … | כאן: … |
  | Folded sections | Levels 5 to 8 · open on the way | רמות 5 עד 8 · נפתחות בדרך |
  | Past section | done | הושלם |
  | Unit count | 3 left | נשארו 3 |
  | Node tags | new · learning · near · closed · introduced · concept | חדש · בלמידה · קרוב · נסגר · הוצג · מושג |
- **Retired:** `tx.section` (Path.tsx:50, :95), `SECTIONS` (:130), the later-sections block (:706–712).
- Path.tsx:52 / :97 "one level deeper" → "one stage deeper" / "שלב אחד עמוק יותר".
- "Mastered" and "נשלט" go (§5.2).

### 6.7 Today

- "<AxisName> · 1 exercise to Level 3" / "<AxisName> · תרגיל אחד לרמה 3".
- League "Place 4" (TodayCards.tsx:166).

### 6.8 Recap and lesson end

- `XpLine`.
- `RatingCard` (Recap.tsx:10, :269; Lesson.tsx:233) is deleted.
- The moment, or one area line.
- `practiceNoRating` (strings.ts:451, :1385) → "Practice — not counted toward your level" / "תרגול — לא נספר לרמה".

### 6.9 SessionEnd

- Milestone `levelUp`.
- Level 0 line: "<AxisName> · First steps reached".
- Course Level 0 line: "Piano course · First steps".
- "2 level-ups this week".

### 6.10 End of a take: slide 5

- Header chip "<AxisName> · Level 3".
- Verdicts unchanged.
- Level-ups are queued.

### 6.11 The level-up moment: slide 6

| Part | Rule |
|---|---|
| Trigger | A `LevelUp` to Level ≥ 1 (§2.8). Shown at the end of a block or session, after a lesson, or after a save outside a session. Never during a take, a count-in or a coach run (`useCoachQuiet`) |
| Several | The highest first; "Also: <AxisName> · Level 3" / "וגם: <AxisName> · רמה 3"; a course line "Piano course level is now Level 3" / "רמת קורס הפסנתר עכשיו רמה 3" |
| Medal | `LevelMark` 168: paper sheets stack in, the numeral (lemon on a tangerine edge), a ring closes. ≤ 1.2 s; reduced motion is static. No confetti, no emoji |
| Text | Kicker "<AxisName> · Piano" / "<AxisName> · פסנתר"; title from `LEVEL_WORDS.reached`: "You reached Level 3" / "עליתם לרמה 3"; line "About the standard of ABRSM 4. Here is what it took:" / "בערך בגובה ABRSM 4. ככה זה נראה בנגינה:". The Ear line is hidden until the reliability gate |
| Facts | Three, from `rests` (exercise · ♩ or keys) |
| Next | "Next: Level 4 · <exercise>" / "הבא: רמה 4 · <…>" |
| Action | "Continue" / "המשך" |
| XP / Momentum | Written with the `LevelUp`, not when it is seen |
| Host | Shared with SPEC-BADGES's unlock card. One card per session; a level-up leads, and a badge becomes one line "Also: <badge>" |

### 6.12 Badges: defer to SPEC-BADGES (P10)

**The badge system stays.** Shelf, unlock card, sharing and engine are specified by **docs/SPEC-BADGES.md**, which supersedes ANALYSIS-BADGES and the badge rows of v1 and v2. This spec only:

1. **Removes the rank-based badges in the same phase as SPEC-BADGES lands its catalogue**, so the shelf never shrinks. The rank-based badges are:
   - `areaBadges` (badges.ts:195);
   - `SKILL_LEVELS` (:217–224, :287ff);
   - `grand-tour`, `renaissance`, `hall-of-fame` (:1146–1148);
   - `rankedAreas` (:1084);
   - achievements `area-level` / `overall` (achievements.ts:74, :102, :104);
   - the shelf's "Area ranks" (Badges.tsx:34, :40, :55–90).
2. **Fixes the vocabulary SPEC-BADGES must use:**
   - `levelLabel`, `stageLabel` and `AxisName`;
   - no metal, "Master" or "Grade" (G2);
   - tiers I–IV;
   - game badges at **Stage 3 · 5 · 6**, where **Stage = game tier index + 1** (pp = index 0 = Stage 1 … ff = index 5 = Stage 6; SPEC-BADGES G02's "index ≥ 2" is Stage 3). The older "Stage 4 / 5 / 6" mapping is withdrawn;
   - `LEVEL_WORDS.allAreas` ("Every area at Level {n}") and `levelsFamily` ("Levels" / "רמות") for SPEC-BADGES (A-PM-4);
   - badge ids are SPEC-BADGES's: `L01:<course>:<area>`, `L02:<course>:<area>:<n>`, `L03:<course>:<n>` (A-PM-6);
   - BADGES F10 / F18 render the vocal and scat `{level}` as a Stage (`stageLabel`), per D1 (m7);
   - tier numerals never pass IV (D4); a challenge has three tiers, so its card shows I · II · III (SPEC-BADGES §6, m7).
3. **Resolves the round-2 conflicts (m14):**

   | Conflict | Resolution |
   |---|---|
   | Level 0 | SPEC-BADGES v4 L01 "First steps" (per area), **hidden**. It gets a badge card only when it is the session's chosen card, or a name in that card's "Also" line; otherwise the §6.9 SessionEnd line carries it (A-PM-7). It is never a level-up moment and earns no XP (P10). D5 holds |
   | Placed levels and jumps | Badges never come from placement. A measured jump awards the badges for every level passed through. The two rules are consistent, because a jump comes from measured passes or a passed round |
   | Level-up XP | +100 stays with the level-up event, not the badge |
   | Game stages | SPEC-BADGES's Stage 3 · 5 · 6 governs |
4. **Renames these titles and descriptions.** Per A-PM-1 the table is **moot** for the generated families, which retire with badges.ts, gameBadges.ts and achievements.ts; it binds only a title that survives into SPEC-BADGES's catalogue:

   | From | To |
   |---|---|
   | "Gold Star", "Master Seal", "Golden Key" (badges.ts:313–322) | "North Star", "Wax Seal", "Skeleton Key" |
   | SUB_HONOURS desc `Master "…"` (:333) | `Secure "…": 85 % over at least 20 answers` |
   | "Diminished Mastery" (:583) | "Diminished, Inside Out" |
   | "Golden Ear", "Golden Throat", "Golden Fader", "Studio Golden Ears" (:184, :187, :190, :281) | "Clear Ear", "Open Throat", "Steady Fader", "Studio Ears" |
   | "Harmony Master", "Voice-Leading Master", "Master of Keys" (:596, :624, :657) | "Harmony Builder", "Voice-Leading Guide", "All-Keys Traveller" |
   | "Grade 8 Quick Study" (:671) | "Quick Study, Top Set" |
   | "Bass Riffs Through Grade 3 / 5" (:821) | "Bass Riffs, Sets 1–3 / 1–5" |
   | "Unit Mastered", "Five / Twenty Units Mastered" (:1122–1124) | "Unit Sealed", … |
   | `sub` "Mastered" / "נכבש!" (:37) | "Secured" / "מבוסס" |
   | "Golden Trio" (:1169), "season:gold-rush" art keys (art-badge.ts:175, BadgeArt.tsx:1818) | "Top Trio", `season:top-rush` |
   | "Every Bass Level", "reach level N of M", "pass k of its n levels", "Every capstone level", "Every bass level that covers…", "sight-singing level 5", "First Level" (:810, :842, :860, :873, :909, :934, :941, :1000, :1090) | Stage wording via `LEVEL_WORDS` |
   | "Gold Rush" / "הבהלה לזהב" / "Reach gold in a monthly challenge." (:1168, m8) | "Top Rush" / "הבהלה לפסגה" / "Reach tier IV in a monthly challenge." |
   | `TIER_TONE` (:1087), `levelTone` (:701), gameBadges.ts:74–77, `BIG_TONES` (socialRound.ts:76), BadgeUnlock.tsx:126 metal order | deleted: tiers are pips, no tone (A-PM-1) |

### 6.13 Community, Friends, Compare: slide 7

| Element | Rule |
|---|---|
| Friend card | `LevelMark` 48 + "Piano · course level" + name + hint + "7 of 8 areas". An area grid (`AxisName`, level, bar from `AreaRec.i`); "Moved up this week: <AxisName> to Level 3" from `AreaRec.u`; Cheer / Challenge |
| Effort line | Only when `canSeeActivity(share)`. Under the default `'levels'` it is hidden |
| Course friends | Sorted by `.l`; header "Level in Piano" / "הרמה בפסנתר" (Friends.tsx:352); note "Friends' course levels appear once they update the app." / "רמות הקורס של החברים יופיעו אחרי שהם יעדכנו את האפליקציה." (:357) |
| Sort | XP only. The "Rating" sort and `RatingBadge` are removed (Friends.tsx:68–69, :203–241) |
| Compare | Course and area levels from `.a`; `mySummary`, `CX.overall`, `CX.byLevel` and `RankCrest` are removed; `CX.noFriends` → "No friends yet." |
| Online, Tournament | `RatingBadge` removed (Online.tsx:229, :297; Tournament.tsx:190) |
| Feed | `rank` rows are retired. `level` = `{course, area?, level: number}` → "moved up to Level 3 in Piano" / "עלו לרמה 3 בפסנתר". Rows with a non-number `level` render nothing. `LEVEL_ORDER` (socialRound.ts:92) and `milestonePosts` (:104–110) become numeric |
| Encore posts | "grade 7" (socialRound.ts:165–169; encore/EncoreRun.tsx:164) → the hint |
| Monthly challenge | → `challenges.ts`, keyed by axis, I · II · III |

Copy changes:
- Community.tsx:163 → "No news yet. Levels, badges, standards and streaks you and your friends reach show up here.";
- Community.tsx:449 → "same game at the same stage";
- SettingsScreen.tsx:1493 → "(levels, badges, streaks)" / "(רמות, תגים, רצפים)".

### 6.14 Teacher view

- TV reads `course_levels` v2 and `axes` = `AreaRec` (A-TV-1).
- TeacherLoop.tsx:45–57 → "Topic stage" / "שלב בנושא", "Technique stage" / "שלב בטכניקה", "Stage" / "שלב".
- TeacherLoop.tsx:701 "Mastered this month" → "Closed this month" / "נסגר החודש".
- Classes.tsx:258, :274 (the rating column) and :500 ("רמת דרישה" → "קפדנות") change.

### 6.15 Onboarding and placement

| Situation | en | he |
|---|---|---|
| After placement | You start at Level 3 in <AxisName>. Your level is confirmed as you play. | אתם מתחילים ברמה 3 ב־<AxisName>. הרמה מתאשרת תוך כדי נגינה. |
| Beginner | You start at First steps. | אתם מתחילים בצעדים ראשונים. |

- "Find my level", "Level test" and "at your level" come from `LEVEL_WORDS`. Placement never shows as a reached level.
- `coach.ts:510`, `:516` "Found your level: <title>" / "מצאנו את הרמה" → "Found your starting point: <title>" / "מצאנו נקודת התחלה: <title>".
- coachPhrases.ts:45 → "That's your starting point now." / "מכאן ממשיכים.".
- Drills.tsx:222, :236, :3211, :3224 ("Your technique level is set" / "רמת הטכניקה שלך נקבעה") → "Your starting levels are set" / "רמות ההתחלה שלכם נקבעו" (`LEVEL_WORDS`: placement is a skill level).
- Path.tsx:573 "sets your starting level in each technique family" → "…in each technique area".
- VoiceLevelTest.tsx:26 → "Every area starts at First steps — the right place to begin."; :27 'level {n}' → `stageLabel`.

### 6.16 Level test results

SM §8.4 headers, "<AxisName> · Placed: Level 3".

### 6.17 Stage, Round and difficulty words (D1, D7)

**Every line in Appendix S.1 class ST** becomes Stage / Round wording via `LEVEL_WORDS`. The visible ones, called out:
- SkillMap.tsx:83–93; ImprovLevelPage.tsx:57 ("Improvise · stage N"); ImprovStudio.tsx:59, :477, :716; PracticeKeys.tsx:406, :433; Highway.tsx:162, :172, :183, :185;
- voiceCourseText.ts:10, :11, :38, :41, :42;
- VoicingSprint.tsx:31, :45; WhichBrother.tsx:219; BhInTime.tsx:43, :65, :74, :96; CompCaller.tsx:56, :78;
- Rush.tsx:79 ("Start at round"), :95, :102, :106 (Round); Flight.tsx:192 (Round);
- GameBoard.tsx:21, :25; Games.tsx:47–48; TierChips.tsx:14–17; GrooveOff.tsx:29–30; GrooveTrainer.tsx:22–23 ("Stage test" / "מבחן שלב");
- strings.ts:395 / :1329 `tfHint` ("Choose topics and how hard", D7), :415 / :1349, :797, :845, :848, :861, :931, :1351, :1731, :1779, :1782, :1795, :1865;
- repertoire.ts:454 "Technique stage" / "שלב טכניקה";
- topicsWritten.ts:359 "Rhythm set R{r}" / "מקצבים, סט R{r}";
- Plans.tsx:18 "every topic and stage";
- partner/Depth.tsx:197, :236, :260;
- Arcade.tsx:763, :823, :831;
- Tools.tsx:104;
- Workout.tsx:64, :147;
- encore/Challenge.tsx:450, :715 (`data-level` → `data-stage`), :805, :863, :1133; LickShare.tsx:53; studio/shareCard.tsx:81;
- badges.ts (§6.12);
- quests.ts:70–71;
- game/content.ts:251 "everyone on your puzzle this week. Solved on the first try.";
- drumGames.ts:411 ("rise with each stage");
- ladder.ts:185 "Target tempo reached" / "טמפו היעד הושג";
- Drills.tsx:225, :1149, :1387, :1432, :3100;
- every lesson-prose line of class ST in content/mini (Appendix S.1).

**Added in v4 (R1, R3):**
- **Flight's HUD** (Flight.tsx:190 `lvl: 'Level'`, rendered at :693, :763; he :221 'שלב') → **Round** / **סיבוב** (`RoundName`); Flight.tsx:192 "Level up!" → "Round up!" / "עליתם סיבוב!".
- **LickTrainer.tsx:74** `lv: 'Level'` (every lick card, :630) → Stage / שלב.
- **PeakHunter.tsx:61** `level: 'Level'` (the game's picker; he :95) → Stage.
- **The en twins:** Drills.tsx:211, ImprovRules.tsx:14, ReharmSpot.tsx:59, TranscribeRace.tsx:48, TranscribeCoach.tsx:28 → Stage. strings.ts:417 `tfLevelLabel` → "How hard" / "קושי" (D7). TeacherLoop.tsx:46 → Stage.
- **Step and counters (D1, R5):** Drills.tsx:2505 "Step {n} of {m}" / "שלב {n} מתוך {m}" → `count` ("{n} of {m}" / "{n} מתוך {m}", no noun); StageStrip.tsx:32 aria and :36 → `count` and "{n} parts" / "{n} חלקים"; coachPhrases.ts:64 "Next stage." → "Next one." / "הבא בתור."; topicsProgGames.ts:211–214 "Step 1: …" / "שלב 1: …" → "1 · …" (no noun). **Path steps keep Step / צעד:** ItemHead.tsx:157 "Unit {n} · step {n}" → `unitStep`; Workout.tsx:39, :64, :123 "steps of Unit {n}" → he "צעדים"; CourseStart.tsx:436 "The next step of the course" / "הצעד הבא בקורס" and badges.ts:1122 "every step of a path unit" keep their text (path sense, no number).
- **Round:** NameTune.tsx:17, TuneUp.tsx:20 ("Continue — round {n} of {m}") → `roundOf`; the game "Round" labels (gamesText.ts:22, strings.ts:60, DrumGame.tsx:28–29, GrooveOff.tsx:38–39, ImprovStudio.tsx:68, NameGroove.tsx:23, NameTune.tsx:19, PeakHunter.tsx:66–76, PolyLock.tsx:27, :35, Rush.tsx:117, TuneUp.tsx:22) → `roundLabel`, with he "סיבוב".
- **Round, added in v5 (R6):** the quick-game prompts game/content.ts:537–649 ("Round {n}. Which note is …" / "סיבוב {n}. …", 36 en and 36 he lines) and game/narration.ts:52 → `round` (`RoundName`); BeginnerShell.tsx:84 (en "Continue · lap {n}" → "Continue · Round {n}"; he "להמשיך · סיבוב {n}") and GuideToneRunner.tsx:49 → `round`; the he twins PeakHunter.tsx:100, NameTune.tsx:38, TuneUp.tsx:50 → `roundOf` / `round`.
- **Hebrew סבב (R4):** every סבב that means a game round becomes **סיבוב** via `round` / `roundOf` / `roundLabel`, including the un-numbered ones: gamesText.ts:15 "זוכה בסבב" → "זוכה בסיבוב", :22; rudimentRush.ts:227 "הסבב הבא מהיר יותר" → "הסיבוב הבא…"; Arcade.tsx:648 "בכל סבב" → "בכל סיבוב"; BhInTime.tsx:77 "סבב חדש", :96 "סבב תרגול" → "סיבוב חדש", "סיבוב תרגול"; DrumGame.tsx:28, :29, :36 ("סבבים שעברו" → "סיבובים שעברו"), :42; GrooveOff.tsx:38, :39; ImprovStudio.tsx:75, :76 ("שלושה סבבים" → "שלושה סיבובים"), :80; Community.tsx:564 "הסבב החברתי" → "הסיבוב החברתי" (the social-round feature). **A rotation** becomes **מחזור**: ImprovStudio.tsx:71 and aiTilt.ts:104 "סבב סולמות" → "מחזור סולמות" (the RBI scale rotation, a named concept), badges.ts:1166 "Full Rotation" "סבב מלא" → "מחזור מלא", dimColours.ts:212, :296 "הסבב המלא" → "המחזור המלא". Native review confirms מחזור (D8). **סבב stays only for the jazz chorus** (and written.ts:113 "שיר סבב", the musical round / canon).
- **Mixer.tsx:13** `vol: 'Level'` → "Volume" / "עוצמה" (OT; the hint "level, EQ and effects" → "volume, EQ and effects").
- **Stats.tsx:160** award category "Levels" / "רמות" → retired with the level awards (SPEC-BADGES).

**Difficulty (class DF):**
- strings.ts:611 / :1545 `placementLines` → "let's make it harder" / "בואו נקשה קצת", "Too easy? Skipping ahead." / "קל מדי? מדלגים קדימה.", "Two steps at once — you're on fire!" / "שתי קפיצות בבת אחת — אתם בוערים!", "That one was tough — let's try this one again." / "זה היה קשה — בואו ננסה שוב.";
- voice.ts:948 "and how hard" / "ורמת קושי" → "וקושי";
- firstStepsMore.ts:173 "at a level that feels slightly easy" → "with music that feels slightly easy" / "עם מוזיקה שמרגישה קצת קלה".

### 6.18 Insights

- The Ear Index card (Insights.tsx:35, :43, :68–70, :103–110), the number on the entry (App.tsx:4328) and **the entry's subtitle** (App.tsx:4332 "Ear Index, hand map, groove fingerprint, confusion map" / "מדד האוזן, …" → "Hand map, groove fingerprint, confusion map" / "מפת הידיים, טביעת הגרוב, מפת הבלבולים") go.
- **The insight card "Ear Index up {d} in four weeks" / "מדד האוזן עלה…"** (engine/analysis/profile.ts:209, `id: 'e:up'`) is deleted, along with its Ear Index series (:109). A replacement "Moved up: <AxisName> to Level 3" card reads `ax:ear:log:level`.
- An "Ear areas" card (`AxisName` + level) is added.
- PracticeDiary `ratingLine` (:103, :348) → "Flat for 3 weeks · <skill>" / "ללא שיפור 3 שבועות · <skill>", with no number.

---

## 7. Internal keys that stay

| Thing | Key | Display |
|---|---|---|
| Touch drills | `Dyn` | pp…ff inside `[data-touch]` |
| Drum notation | `dn-dyn` | pp…ff inside `[data-notation]` |
| Game tiers | 'pp'…'ff' in saves, boards, compete.ts; type `GameStageKey` (95 files) | Stage 1–6 |
| Daily bands | 'soft' / 'mid' / 'loud' | "Stages 1–2 · 3–4 · 5–6" |
| Encore phrase | `PHRASE_STAGES` 0–6 | Stage words |
| Groove-off | `stage` 1–6 | Stage |
| Verdict | 'almost' | "Almost" |
| Item status | 'almost' → 'near' (snapshot alias) | "near" |
| Path state | 'mastered' → removed (`status: 'closed'`) | — |
| Puzzle medal | `Medal` 'gold' / 'silver' (adaptive.ts:346, compete.ts:106, server) | "Solved first try" / "נפתר בניסיון הראשון", "Solved" / "נפתר" |
| Profile frame | `frame-gold` (streak.ts:13), `frameNames.gold` (strings.ts:656, :1590) | allowed: a cosmetic colour (G2-a allow-list) |

---

## 8. Retirement inventory (all of it, in this document)

How to read it:
- **§8.1–§8.5** are v1's tables, re-inlined, with every correction applied.
- **§8.6–§8.10** are the later additions, given in full here.
- **Appendix S** holds the scan definitions and the classified line lists. In phase 0, the guards' report-mode output is committed as `docs/research/progress-model-baseline.md`; that file is the build's checklist and must match Appendix S.

**Size:** §8.1–8.5 ≈ 140 rows (≈ 270 symbols); §8.6–8.10 ≈ 200 rows; Appendix S.1 358 lines; S.2 categories 485 raw lines (most are code ids, verbs or scale degrees, classified by rule).

### 8.1 Engine

| File:line | Symbol | Action |
|---|---|---|
| courseSocial.ts:95–107 | `DYN`, `DynName`, `DYN_NAMES` | delete; games get `GameStageKey` |
| courseSocial.ts:109–118 | `CourseLevel` | → progressModel |
| courseSocial.ts:121 | `COURSE_SUB` | move to rating.ts, internal |
| courseSocial.ts:124 | `courseRating` | → `courseElo` |
| courseSocial.ts:146, :156 | `courseLevel`, `courseLevels` | delete → `courseLevelOf`, `courseLevelsPayload` |
| courseSocial.ts:178–200 | `friendsInCourse` pp–ff ranking | numeric |
| drills/tiers.ts:17–27, :37–41, :47–51, :54–57 | `T_TIER_NAME`, `courseDyn`, `tierOfRating`, `tTierLabel` | delete |
| drills/tiers.ts:33, :35 | `courseTopTier`, `barMayBeFull` | → progressModel |
| drills/tiers.ts:79 | `playerTier` | stays internal (G1-k) |
| gameTiers.ts:31 | `tierOfRating` (game) | → `eloToStage` |
| gameTiers.ts:1–3, :12, :17–22 | comment, `DynName` import, `DYN_NAMES` | → `GameStageKey`, `STAGE_KEYS` |
| gameTiers.ts:1359 | `BAND_NAMES` pp–ff | Stage words |
| sectionRank.ts (whole) | `SectionRank`, `sectionRanks`, `weekBestsOf`, `T_TIER_NAME` re-export | delete (`weekBestsOf` → progressModel) |
| rating.ts:232–239 | `Band`, `band` | → `eloBand` |
| rating.ts:261, :287–319 | `OVERALL_WEIGHT`, `OVERALL_PROVISIONAL`, `Overall`, `overallRating` | delete |
| rating.ts:321–340 | `overallHistory`, `peakOf` | delete |
| rating.ts:342–364 | `RatingChange`, `ratingChange`, `bandsReached` | delete |
| rating.ts:369, :375–410 | `EAR_SKILLS`, `earIndex`, `earIndexHistory` | → `EAR_COURSE_SKILLS`; delete the rest |
| ranks.ts:33–80 | `RankArea`, `RANK_AREAS`, `RankTier`, `RANK_TIERS`, `DIVISIONS`, `MASTER_DIV`, `DIV_BASE`, `DIV_STEP`, `MASTER_AT`, `HOLD_DAYS`, `TIER_NAME`, `AREA_NAME`, `AREA_ICON`, `divFloor`, `divisionFor`, `tierOfDiv`, `romanOfDiv`, `tierStart`, `rankLabel` | delete |
| ranks.ts:81–260 | `EVIDENCE` … `updateRanks` | delete |
| ranks.ts:261–352 | `mergeRanks` … `atYourLevel` | delete |
| ranks.ts:353–409 | the challenge functions | move to `challenges.ts`, keyed by axis |
| rankBadges.ts | `refreshRanksBadges` → `refreshBadges`; `techniqueOf` deleted; **`repertoireOf` (:16) moves to repertoire.ts before the file is deleted** (A-PM-8; SPEC-BADGES F13 / R01 / R02 read it there) | — |
| level.ts | whole file | delete |
| league.ts:53, :55–57 | `firstTier`, `CHORD_STEPS`, `chordTierForRating` | delete |
| momentum.ts:22, :27, :30, :161–162 | `rating`, `promotionBonus` | delete / → `levelUpBonus` |
| storage/progress.ts:214; sync.ts:30, :60 | rating gain; `mergeRanks`, `ranks` keep-list | delete |
| path.ts:91 | `StepState` `'mastered'` | delete |
| path.ts:114, :286, :271–272, :1752–1758 | `Section`, `sectionOf`, `sections` | → level sections |
| path.ts:1928–1965 | `MASTER_STARS`, literal 4 / 5 | delete (§5.1) |
| path.ts:1207, :1210, :1234, :1971, :1973, :2081 | `'mastered'` readers | §5.2 |
| pathMastery.ts:1–7, :22, :63–92, :115–122, :137–170, :172–205, :216–240, :310–319 | header, `FADE_BELOW`, decoration, `unitMastery`, `missingFor` (speed need), counts, strengthen, `rankHold` | §5.2; `rankHold` deleted |
| plan.ts:187–188, :219 | `levelStars` 4 / 5, `LEVEL_MAX_STARS` | cap 3 |
| ladderFacts.ts:124 | `TECH_MASTER_STARS` | delete |
| statusLadder.ts:24–31, :44, :141, :149–151 | `'almost'` rungs; `stepLadder` | → `'near'`; rewrite |
| itemStatus.ts:13–14, :19, :30–35 | `'almost'` | → `'near'` |
| snapshot.ts:39–40, :85–93, :97, :131, :299, :380 | `Snapshot.level`, `EAR_AREAS`, `'almost'` | → `earLevel`, axes.ts, `'near'` + alias |
| earSnapshot.ts:31; progressSeries.ts:156–210, :260 | `earLevels`, `almost`, `levelSeries` | → §3 levels, `near` |
| stretch.ts:111; workout2.ts:186; repLibrary.ts:318 | `'almost'`, `'mastered'` | → `'near'`, status |
| courseSections.ts:13–58 | `CourseSection.name`, `COURSE_SECTIONS` | → axes.ts |
| badges.ts | §6.12 rows | per SPEC-BADGES |
| achievements.ts:16, :74, :102, :104, :128 | `TierName` metals, `LEVEL_BANDS`, `area-level`, `overall`, `puzzle-gold` | I–IV; delete; "Solved first try" |
| stats.ts:203, :356, :663–680, :870 | `overallRating` readers, `percentile`, `AreaLevels`, `compareAreas`, `areaLevels` (Elo) | delete |
| socialRound.ts:5, :76, :92, :104–110, :141–147, :165–169 | `rank` kind, `BIG_TONES`, `LEVEL_ORDER`, `milestonePosts`, the level text, the phrase grade | §6.13 |
| encore/phrase.ts:574–583 | `RANKS`, `RANK_NAME` | → `PHRASE_STAGES` |
| grooveOff.ts:17, :27–58 | drum level `DynName` | → `stage` |
| analysis/profile.ts:109 | Ear Index | delete |
| events.ts:39–101, :233 | `secondTag`; `drillEvents` signature | → `earTagsOf`; + `ch` |
| channel.ts:8, :24–33 | `Channel`, `defaultChannel` | + `played`; novelty rule |
| courses.ts:190–206 | `inCourse` | §3A.5 |

### 8.2 UI

| File:line | Symbol | Action |
|---|---|---|
| Stats.tsx:8, :374–401 | `courseLevel`, `DYN` chips, `ov-dyn` | §6.1 |
| Stats.tsx:18, :500–526, :572–675 | band, `overallRating`, `ps-overall`, `StatsView` | delete |
| Stats.tsx:97–99, :145, :160–161, :185–192, :207, :220–232, :240–243, :283–292, :441–488 | `SX.overall`, `bestEver`, `better`, award cats, `SX.tiers` metals, `area-level` / `overall` / `vocal-ladder` / `mode-singer` / `puzzle-gold` texts, `TIER_GLYPH`, `areaLevel`, `KIND_NAME`, `courseAxes`, `RADAR_FAMILIES` | §6, §8.6, I–IV |
| AreaProgress.tsx:6, :19–23, :36–41, :89 | `T_TIER_NAME`, `rankName`, `ap-rank`, empty copy | §6.2 |
| SkillMap.tsx:9–10, :24–25, :83–93, :191, :206, :352, :415–432, :505 | Elo, band, `sectionRanks`, `rankName`, row facts, `TrendDetail`, `EarChordCard` | §6.5 |
| CourseLevels.tsx:4, :11–31 | `DynName`, `cl-dyn` | §6.4 |
| Friends.tsx:5, :16, :68–69, :200–241, :343–380, :389–394 | `RatingBadge`, rating sort, `fr-level`, demo | §6.13 |
| Compare.tsx:9–16, :41, :54–55, :67–68, :76–84, :235, :313–360 | `overallRating`, `RankCrest`, `divisionFor`, `CX` texts | §6.13 |
| Rating.tsx (whole); Online.tsx:8, :229, :297; Tournament.tsx:7, :190; Classes.tsx:258, :274 | rating badges and columns | delete |
| Trends.tsx:9, :179–300; Lesson.tsx:48, :233; Insights.tsx:14, :35, :43, :68–70, :103–110 | rating trends, `ratingChange`, Ear Index | delete |
| Recap.tsx:10, :254, :269, :416–431 | `RatingCard`, `LevelBar` | delete / `XpLine` |
| App.tsx:7, :1179–1223, :1713–1719 | `courseLevels` payload | `course_levels` v2 shape (§2.10) |
| App.tsx:53, :104, :144, :150, :244, :267, :530–540, :1789–1816, :4328, :4358–4359, :4564, :5499–5504 | Ear Index, `EarChordCard`, ranks refresh, `rankHold`, `reportRating`, the promotion bonus, `DomainTiles`, the recal copy, the tier toast | §2, §4, §6 |
| Arcade.tsx:19, :34–35, :132–170, :280–440, :763, :823, :831, :869 | XP level, rank tiles, hub words, puzzle medal | §4, §6 |
| Badges.tsx:6–18, :34, :40, :44–48, :55–90 | ranks, metal challenge tiers | SPEC-BADGES, I–IV |
| BadgeUnlock.tsx:9–14, :24–25, :126, :160–190 | the rank variant | delete (overlay kept) |
| BadgeArt.tsx:22; studio/StudioArt.tsx:101 | rank types, `RankShield` | delete (pips, A-PM-1) |
| Path.tsx:50, :52, :73–76, :95, :97, :118–120, :130, :355, :433–447, :465, :470, :496, :666, :706–712, :778, :796 | section words, mastered, rank-up, later sections | §5, §6.6 |
| Profile.tsx:425; TierChips.tsx; GameBoard.tsx; the 24 `dyn` sites (App.tsx:5499–5504, CaseShell.tsx:225, :269, Community.tsx:461, CompCaller.tsx:379, :466, Compete.tsx:163, DrumGame.tsx:184, :215, encore/bits.tsx:68, GameBoard.tsx:99, GrooveOff.tsx:156, :198, :229, :278, KitRead.tsx:243, ReharmSpot.tsx:278, RunCatcher.tsx:272, :333, SingInterval.tsx:300, TierChips.tsx:43, :83, :87, :110, :127, :135, TranscribeRace.tsx:350, VoicingSprint.tsx:276) | stage words | `StageName` |
| encore/bits.tsx:85–89; Encore.tsx:1005, :1147, :1463, :1489; Challenge.tsx:657, :764 | `DiffBadge`, sort, "Ranked by" | hint; Progress; Ordered by |
| Rush.tsx:79, :95, :102, :106; Flight.tsx:192 | levels | Round |
| ProgressOverTime.tsx:212, :219, :306, :327, :331–332, :370–377, :396–411, :432–440, :508; PracticeKeys.tsx:52, :250; PracticeDiary.tsx:44, :87–94, :103, :348 | `almost`, channels, area names, the Elo card, `ratingLine` | §6.3, §2.7.1 |
| Drills.tsx:176, :493 | `playerTier` (tolerance) | stays |
| Tools.tsx:92, :95, :104, :111 | vocal level, runs hint, path stage, modes star | Stage, Suggested |

### 8.3 String keys (src/i18n/strings.ts)

| Keys | Action |
|---|---|
| `levelN`, `levelUp`, `levelXp` (:20–22, :955–957); `bands` (:163, :1097); `overallRating` (:392, :1326); `rating` (:164, :1098); `earChord`, `earChordHint` (:624–625, :1558–1559); `domainsHint` (:30); `trendsHint` (:1533); `bandReached` (:1384) | delete |
| `aidsHint` (:425, :1359) | → "Auto shows the key or the target note while a skill is new, then fades them out…" / "…כל עוד המיומנות חדשה, ואז מעלים אותם…" (no band word, no threshold) |
| `puzzleGold` (:154, :1088), `puzzleSilver` (:155), `gemsHint` (:442, :1376 "a gold puzzle") | → "Solved first try this week" / "נפתר בניסיון ראשון השבוע", "Solved this week" / "נפתר השבוע", "20 for a puzzle solved first try" / "20 על חידה שנפתרה בניסיון ראשון" |
| `practiceNoRating` (:451, :1385); `timedAuto`, `timedOn` (:1076–1077); :1079; `absoluteHint` (:1686) | → §6.8, "scoring" / "הניקוד", "לא נכלל ברמה" |
| `signInForBoard` (:936); `finalStandings` he (:1310); `peersDaily`, `peersPuzzle` (:773–774, :1707–1708) | "your place today"; "הטבלה הסופית"; "players in your group" / "שחקנים בקבוצה שלכם" |
| `modesByEarHint` (:819, :1753) "Your level is starred" | → "The suggested one is starred." / "המומלץ מסומן בכוכב." |
| `placementLines` (:611, :1545) | §6.17 DF |
| `tfHint` (:395, :1329), `tfLevelLabel` (:417, :1351) | "how hard" / Stage |
| vocal keys (:797, :845, :848, :861, :1731, :1779, :1782, :1795); `runsWorkshopHint` (:931, :1865) | Stage |
| :823, :1757 "Master: jazz modes up and down"; :1477 "מאסטרו" | "Jazz modes, up and down"; "מקצוענים" |
| `yourRank` (:933, :1867) | "You: place {r} · top {p}%" |

### 8.4 CSS classes

| Class | Files |
|---|---|
| `ov-chips`, `ov-chip`, `ov-next` | v2.css, progress-overview.css, studio-rest.css, studio.css |
| `cl-dyn` | v2.css:1630–1631, studio-rest.css:673 |
| `fr-level` (restyled for the numeral), `fr-sort` | v2.css, studio-rest.css, profile.css |
| `rating-badge`, `band-*`, `overall-band`, `ps-band`, `ps-overall` | features.css, stats.css, studio-rest.css |
| `ear-chord`, `in-entry-num` | features.css, drills.css, progress-overview.css |
| `level-ring`, `lr-bg`, `lr-fg`, `ps-line`, `recap-level`, `rl-badge` | arcade.css, studio.css, studio-rest.css |
| `rank-crest`, `dt-rank*`, `rank-shield` | arcade.css, badges.css, stats.css, studio-rest.css, studio-elements.css |
| `tier-bronze` … `tier-master`, `--tier-*` | badges.css, stats.css, features.css |
| `tone-gold` | arcade.css, mature.css, styles.css |
| `enc-dyn` | encore.css:38, :191 |
| **`.dyn`** (game stages; **none survives**) | tiers.css:3, :89; studio-games.css:300, :473 → `.stage` |
| `later-sections`, `ap-rank` | path.css, progress-overview.css |

### 8.5 Server (§10.2)

| Object | Action |
|---|---|
| `toneturn_clean_course_levels` (20261127:22–29) | v2 cleaner; drops `jazz` and `exam`, adds `drums` |
| `toneturn_profiles_course_levels_shape` (20261127:16–18; live: `pg_column_size(course_levels) <= 512`) | 512 → **16 384** (§2.10; the cleaner trims at 12 288; worst case measured 9 058 B) |
| `course_levels` pp–ff values | wiped (jsonb predicate) |
| `toneturn_league()` (20261121:38–39) | tier 1 |
| `toneturn_daily_peers` (20261118:213–229) | `band` key |
| rating in `toneturn_friends`, `toneturn_room_state` (20261117:41–61), `toneturn_my_classes`, `toneturn_daily_peers` | null / removed |
| `toneturn_report_rating` (20261115:12), `toneturn_profiles.rating`, `rating_provisional`, `rating_peak`, `rating_at` | drop (phase 7) |
| `toneturn_activity` `rank` rows and non-integer `level` rows | delete |

### 8.6 Area names

| Site | Old | Action |
|---|---|---|
| courseSections.ts:26–57 | all names: Dynamics / דינמיקה, Reading / קריאה ×4, Rhythm & groove / ריתם וגרוב, Time & groove on drums, Styles & meters, Reading & ear, every Hebrew name | → axes.ts (no he names) |
| snapshot.ts:85–93 `EAR_AREAS` | Ear / שמיעה, Memory / זיכרון, Reading / קריאה, Expression / ביטוי | → the Ear axes in axes.ts |
| Stats.tsx:283–292 `KIND_NAME` | the area kinds (Technique, Improvisation, Repertoire, Ear and theory) | → `AxisName`; Games / Other become `kindLabel` |
| Stats.tsx:446–466 `courseAxes` | שמיעה, זיכרון, קריאה, ביטוי, נשימה (Breath), צבע (Shape), שירים (Songs), ג׳אז (Jazz) | delete |
| Stats.tsx:479–488 `RADAR_FAMILIES` | short names | delete |
| ProgressOverTime.tsx:331–332, :432–440, :508 | ternary Hebrew names; "By ear and reading"; "Reading" | → `AxisName` |
| ProgressOverTime.tsx:327 | channel names | → `channelLabel` |
| Arcade.tsx:366 | 'טכניקה' (rank tiles) | deleted with `DomainTiles` |
| ranks.ts:52–61 `AREA_NAME` | — | delete |
| levelTest.ts:33–34 | Comping / ליווי, Reading / קריאה | "Accompaniment", the Sight-reading header |
| Workout.tsx:180 `focusName` | Elo domains | → `AxisName` |
| measureText.ts:183 `touchHead` | Touch / מגע | → `AxisName` |
| Drills.tsx:995 | Ear / שמיעה (topic filter) | `topicLabel('Ear exercises', 'תרגילי שמיעה')` |
| Navigation, kind, topic, measure and channel sites (§2.7.1 table) | — | wrapped with `navLabel` / `kindLabel` / `topicLabel` / `measureLabel` / `channelLabel` |

### 8.7 Level words

The full classified list is **Appendix S.1**. Targets per class:

| Class | Target |
|---|---|
| ST | Stage / Round (§6.17) |
| LW | moved into `LEVEL_WORDS` (§2.5) |
| DF | difficulty words (D7) |
| OT | other words (§1.1) |
| RT | deleted with its feature |
| AL | allowed, with its reason (S.1 table) |

### 8.8 Elo displays

| Site | Action |
|---|---|
| `Snapshot.level` (snapshot.ts:39–40, :131, :299), `earLevels` (earSnapshot.ts:31), snapshotInputs.ts:32, `levelSeries` (progressSeries.ts:260) | → `Snapshot.earLevel: Record<axis, number>` from §3 levels |
| ProgressOverTime.tsx:396–411 "Level, by area" / "From the rating in each area" | → "Levels over time" |
| PracticeDiary.tsx:103, :348 `ratingLine` (Elo now / best from plateau.ts:111, :118) | → §6.18 |
| encore/bits.tsx:85–89 `DiffBadge` "Grade 7 · 1330"; Encore.tsx:1005, :1147, :1489; socialRound.ts:165–169; encore/EncoreRun.tsx:164 | → the hint, no number |
| Tools.tsx:95 (`runLevelFor` hint), :111 (`modesLevelFor` star) | "Starts at Stage {n}", "Suggested" |
| strings.ts keys | §8.3 |
| content/mini/mySong.ts:101 "דירוג ההכתבה" → "תרגול ההכתבה"; voice.ts:348 "בדירוג הזיכרון המלודי" → "במדידה של הזיכרון המלודי" | rewrite |
| Recap.tsx:10, :269 `RatingCard` | delete |
| ShareCards.tsx:65 "No ranking against others" | "No comparison with others" / "בלי השוואה לאחרים" |
| studioText.ts:42 `place: 'Rank {n}'` | "Place {n}" |
| `aidsHint` (strings.ts:425, :1359) | §8.3 |

### 8.9 pp–ff

| Site | Action |
|---|---|
| gameTiers.ts:1359 `BAND_NAMES`; Tournament.tsx:128–131 | "Stages 1–2 · 3–4 · 5–6" / "שלבים 1–2 · 3–4 · 5–6"; aria "Stages" / "שלבים" |
| badges.ts:1087–1100 (`TIER_TONE`, `tier-first`, `tier-mf/f/ff`, `tierc:*`) | SPEC-BADGES (Stage 3 · 5 · 6) |
| gameBadges.ts:74–77 `TIERS` tones; :110 desc "clear mf" | the file is replaced by SPEC-BADGES (A-PM-1); any surviving text says "clear Stage 4" via `stageLabel` |
| socialRound.ts:92 `LEVEL_ORDER`; :104–110 | numeric |
| live `level` feed rows with pp–ff (4) and `rank` rows (2) | §10.2 step 6 |
| tiers.css:3, :89; studio-games.css:300, :473 `.dyn` | → `.stage` (no `.dyn` survives) |
| the 24 `dyn` render sites (§8.2) | `StageName` |
| comments documenting tiers as pp…ff (borderControl.ts:4–7, compCaller.ts:8–9, runCatcher.ts:6–8, reharmSpot.ts:5, gameTiers.ts:1–3) | "Stage 1–6" |
| **gameTiers.ts:434 `OPENS`** "Opens at mp" / "נפתח ב־mp" (every advanced game card, `minTier: 'mp'` :435) | "Opens at Stage 3" / "נפתח בשלב 3" via `stageLabel(tierIndex('mp') + 1)` (R3) |
| **ChangesCrossword.tsx:22, :48** "root, quality and, from mp, the bass" / "ומ־mp גם הבס" | "…and, from Stage 3, the bass" / "ומשלב 3 גם הבס" |
| **HearPlay.tsx:136** "From f, after a count-in …; ff climbs to bebop lines" / "מ־f — … ב־ff" | "From Stage 5 … Stage 6 climbs to bebop lines" / "משלב 5 … בשלב 6" |
| **BhInTime.tsx:41, :72** "from f a half step may lead into the next note" / "מ־f מותר חצי טון" | "from Stage 5 …" / "משלב 5 מותר חצי טון" |
| **Real dynamics lessons (m10):** ad.ts:315–549, glossary.ts:802–803, drumsCore.ts:120, :134, voice.ts:292, :757 | stay: AL by text (they teach dynamics, not stages); listed in `tests/guards/allow.ts` |
| drums.ts:951 "Three dynamics on cue (p, mf, f)" (a Touch level title) | stays; the Touch family cards (`control`, `k-pedal`, the `d-strokes` dynamics levels) render inside `[data-touch]` |

### 8.10 Grade, metal, Mastered, rank and degree words (display sites)

| Site | From | To |
|---|---|---|
| bassRiffFeel.ts:72, :143, :148–152; guitarFirst.ts:226, :269, :274–278 | "Grade N riff(s)" / "ריף לכיתה N" | "Riffs, set N: …" / "ריפים, סט N: …" |
| bass.ts:2893–2895, :3141–3143, :3162; upright.ts:25 | "(Grades 1–3)", "Grades 1–3 style" / "שלבים 1–3" | "(≈ RSL 1–3)"; upright "(≈ ABRSM 1–3)" |
| Badges.tsx:34, :40, :44–48 | "Area ranks", "Unranked" / "ללא דירוג", Bronze / Silver / Gold challenge tiers | delete; I · II · III |
| badges.ts titles | metal, Master, Grade, Mastered | §6.12 |
| pathMastery.ts:157, :162, :187–188 | "Mastered: …", "נשלט", "…נשלטת" | "Closed in every key at the target tempo." / "נסגר בכל הסולמות בטמפו היעד"; "Sealed" / "נחתמה" |
| Path.tsx:73–76, :118–120, :796; App.tsx:1863 | Mastered / נשלט / Rank up | "Sealed", "נחתמו {m}/{n}", "היחידה נחתמה"; `promo` deleted; "Unit {name} sealed" / "יחידה {name} נחתמה" |
| TeacherLoop.tsx:701 | "Mastered this month" / "נשלט החודש" | "Closed this month" / "נסגר החודש" |
| elementsText.ts:11 `toMaster` | — | delete |
| strings.ts:823, :1757; :1477 | "Master: jazz modes…"; "מאסטרו" | "Jazz modes, up and down" / "מודוסים של ג׳אז, למעלה ולמטה"; "מקצוענים" |
| AreaProgress.tsx:89; CourseLevels.tsx:28; Friends.tsx:352, :357; Stats.tsx:381, :383, :397 | "הדרגה…" | §6 |
| SM §2.1 Sight-reading he def | "בדרגות העליונות" | "בשלבים העליונים" (A-SM-2) |
| content/mini/stageC.ts:24 | "Above grade 8: …" / "מעבר לשלב 8: …" | "Beyond ≈ ABRSM 8: speed and playing outside" / "מעבר ל־≈ ABRSM 8: מהירות ונגינה בחוץ" |
| content/mini/stageC.ts:198, audit7.ts:60, firstStepsMore.ts:79, :191, scaleWork.ts:143, time2.ts:269, voice.ts:433, :641, :804, drumGames.ts:415, TeacherLoop.tsx:48, custom.ts:550, :1080 | "grade" as a verb ("I grade", "To grade"), or naming an exam board's own grade | allowed by G2-c's verb / board rule. audit7.ts:60 becomes "every ABRSM theory paper of grade one" so the board is named |
| socialRound.ts:166 | `grade ${g}` | the hint |
| Pieces.tsx:58 | "by grade", 'Grade' | "by difficulty", the hint |
| achievements.ts:128; Stats.tsx:207; Arcade.tsx:869; game/content.ts:251 | puzzle "gold" / "זהב" | §7 |
| ProgPuzzle.tsx:22–23 | "Gold: in the progression, another place" | allowed (G2-a): a Wordle-style colour cue. The en text becomes "Yellow: …", so no metal word shows |
| strings.ts:1370, :1376 | gems "יהלומים" | allowed: the gems currency |
| content/mini/bassNiche2.ts:16–62; badges.ts:885 | setlist "דרגה / דרגות" | "סט / סטים" |
| Encore.tsx:1463 | sort "דרגה" | "התקדמות" |
| SettingsScreen.tsx:283 | (scale-degree text) | allowed |
| measureText.ts:39, :49, :205 | "מדרגה" = a step (stairs) | allowed |
| i18n/elementsText.ts:11; partner/Depth.tsx:149; Insights.tsx:54 (`nearMastery` prop); paper/motion.ts:194; studio/StudioArt.tsx:123, :133 | "Master" | `toMaster` deleted; the rest are code ids or renamed with §5.2 |

### 8.11 The in-app changelog (m15)

`CHANGELOG` (version.ts) renders in Arcade (Arcade.tsx:182 head, :222 `CHANGELOG.slice(0, 4)`) and Menu (Menu.tsx:181 `slice(0, 1)`). **The entries the app renders are in scope:** G2 and G7 scan `CHANGELOG.slice(0, 4)` at test time. The progress-model release writes its own entry in the new words, and older entries (which use "rating", "Level" and the metal names) fall out of the rendered window as new releases are added. Until then, the build trims the rendered window to entries from the progress-model release onward (no users yet, so no one loses history). The rest of version.ts is release history, out of scope.

### 8.12 English twins of renamed Hebrew (m16)

| Site | en today | en becomes |
|---|---|---|
| content/mini/mySong.ts:101 | "feeds your dictation rating" | "counts as dictation practice" |
| content/mini/voice.ts:348 | "melodic-memory rating … pitch rating" | "melodic-memory practice … pitch practice" |
| strings.ts:145 `timedHint` | "…speed changes the skill rating by 20% at most." | "…speed changes the score by 20 % at most." |

---

## 9. Leftover guard (CI)

**Engine and scope.** AST rules parse with `rolldown/parseAst` (oxc, the parser scripts/i18n-extract.mjs uses). One helper, `tests/guards/ast.ts`, exposes:
- `importsOf(file)`: resolved specifier → imported names;
- `exportsOf(file)`;
- `stringsOf(file)`: StringLiteral, TemplateElement and JSXText, each with its context (object key, ternary branch, JSX attribute, call callee).

Render rules use react-dom/server, as tests/auditLeftovers.test.ts does.

- **`stringsOf` returns literal text only.** Template interpolations are removed (R1: `${level}` is code). Strings that are object keys, `className` / `data-*` / `key` / `id` attribute values, or match `^[a-z0-9:_./~-]+$` (ids) are skipped.
- **Scope:** `src/**/*.{ts,tsx,css}` plus `public/i18n/*.json`. Excluded: `measure/sim/**`, `version.ts`, comments, tests, docs and the extractor's SKIP set.

**Fixtures.** `tests/guards/fixtures/*` holds, for each rule:
- every false positive and false negative from rounds 1 and 2 as a case;
- every Appendix S.1 line of classes ST / LW / DF / OT / RT as a positive;
- every AL line as a negative.

**Modes.** Report mode from phase 0; per-rule fail mode as each phase lands.

### 9.1 G1: identifiers (import- / declaration-scoped)

| Rule | Check | Fixture negatives (must pass) |
|---|---|---|
| G1-a | No module exports, and no file imports, `RankTier`, `RANK_TIERS`, `RankArea`, `divisionFor`, `rankLabel`, `updateRanks`, `mergeRanks`, `refreshRanksBadges`, `RankShield`, `RankCrest`, `RankChange`, `rankHold`, `areaBoard`, `atYourLevel` | — |
| G1-b | No export or import of `DYN`, `DYN_NAMES`, `DynName`, `courseDyn`, `courseLevel`, `courseLevels` from courseSocial.ts / progressModel.ts | `courseLevelOf`; vocal.ts:1392 local `DYN` |
| G1-c | No `src/ui/**` import of `band` / `eloBand` / `Band` from rating.ts; no export of `sectionOf`, `SKILL_LEVELS`, `LEVEL_BANDS`, `bands` | DrillTake.tsx:355 local `band(i)`; BeginnerShell.tsx:219 `cfg.band(`; band copy (ImprovStudio.tsx:713, Tournament.tsx:128, DrillTake.tsx:1351); stretch.ts `TakeBand` |
| G1-d | No `src/ui/**` import of `overallRating`, `earIndex`, `earIndexHistory`, `overallHistory`, `ratingChange`, `peakOf`, `courseElo`, `domainValue`, `skillsValue`. **Sentinel render:** every Elo value in the fixture is a unique sentinel (1337, 1213, 987, 1471, 1009, …); none (± rounding) may appear in any rendered HTML | ♩, XP and years chosen not to collide |
| G1-e | No import from `engine/level`; the file does not exist | 15 local `levelOf` helpers |
| G1-f | No export or import of `T_TIER_NAME`, `tTierLabel`, `tierOfRating` **from drills/tiers.ts**, nor `sectionRanks`, `SectionRank`, `rankName` | gameTiers' `eloToStage` |
| G1-g | `MASTER_STARS` and `TECH_MASTER_STARS` are not exported; `LEVEL_MAX_STARS === 3`. In path.ts, pathMastery.ts, plan.ts, statusLadder.ts and ladderFacts.ts, no comparison or return with a numeric literal 4 or 5 whose other operand is an identifier matching `/stars?|^ms$|mstars/i`. `'mastered'` is absent from `StepState` | —  **Property test (m4):** for every level in the catalogue and every fixture item state, `levelStars(…) ≤ 3` and `masteryStars(…) ≤ 3` (this catches plan.ts:189–190's `return 5` / `return 4`, which follow a comparison on `n`) |
| G1-h | `ItemStatus` / `Rung` / `LadderStep` have no `'almost'` (a .d.ts type test); `STATUS_WORD.almost` is absent | verdict literals |
| G1-i | No export of `firstTier` (league.ts), `chordTierForRating`, `CHORD_STEPS`, `EarChordCard` | App.tsx:1533 local `firstTier` |
| G1-j | Migrations dated ≥ 20261220: no `p.rating` / `pr.rating` / `rating_at` read; no pp–ff whitelist | earlier migrations |
| G1-k | Render-set files import none of `playerTier`, `matrixTierOf`, `priorTier`, `itemTier`, `tierOfNps` | Drills.tsx tolerance use |
| G1-l | Render: no text node matches `/\bT[0-8]\b/` | — |
| G1-m | `drillEvents` has a `ch` parameter, and Drills.tsx:2261, :3359, :3424 pass it (an AST call check) | — |

### 9.2 G2: words (string AST, case-insensitive unless stated)

| Rule | Forbidden | Allowed (each with a fixture) |
|---|---|---|
| G2-a metals | bronze, silver, gold(en), platinum, diamond; ארד, זהב, פלטינה, יהלום(ים) | "Horace Silver" (references.ts:93); `frameNames.gold` / `frame-gold` (cosmetic colour); gems "יהלומים" (currency) |
| G2-a2 master | master(s / ed / y), מאסטר(ו), נשלט(ת / ו / ות), נכבש | "Mastering" (audio, sound.ts:153); "stride masters" (soloPiano.ts:151, people); "licks of the great masters" (Encore.tsx:256); `masters` as an id (improvRules.ts:227–272) |
| G2-b band words | the whole strings Beginner / Developing / Solid / Advanced and מתחילים / מתפתחים / יציבים / מתקדמים / מתפתח / יציב / מתקדם **only as values under the keys `beginner\|developing\|solid\|advanced`, or under `bands` / `section` / `SKILL_LEVELS`**; plus "below Solid" and `"יציבים"` in quotes anywhere | the "Start" button (openers.ts:523, :543, :1024; strings.ts:1304; App.tsx:4380; Drills.tsx:2619; MelodyPuzzle.tsx:65; RoadMap.tsx:56); "Advanced" titles (SettingsScreen.tsx:1479; generate.ts:6409; repertoire.ts:29; courseStart.ts:282–305); "steady" (Trends.tsx:22; topicsStageC.ts:247) |
| G2-c grade | Checked on each string **with every interpolation replaced by "0"** (so `grade ${g}` → "grade 0", `Grade ${n} riff` → "Grade 0 riff"), case-insensitive: `\bgrades?\s*\d`, `\bgrades?\s*(one\|two\|three\|four\|five\|six\|seven\|eight)\b`, `\b(above\|below\|through\|by\|per)\s+grade`, `כית(ה\|ות)\s*\d`, diploma, דיפלומה, and the **bare** string `^grades?$` (encore/bits.tsx:88, Pieces.tsx:58) (m1) | the verb ("I grade", "grades the", "Grade at least one thing", custom.ts:550, :1080); **"To grade" / "to grade" (TeacherLoop.tsx:48) passes by the text allowance, not by the pattern**; a string that also names a board (`ABRSM\|RSL\|RCM\|Trinity\|Bagrut\|בגרות`); the `levelHint` tables |
| G2-d | the old XP keys | — |
| G2-e degree | `[ובלמש]?ה?דרג(ה\|ות\|ת)` **in progress-screen files (the render-set files) and under rank keys**, unless the same string has a digit, "סולם" / "בסולם", "מדרגה", the "gradually" words "בהדרגה" / "הדרגתי" / "הדרגתית" (m3), or sits under `degrees`, `topicNames`, `skillNames`, `areaHints`, `barryLevelNames`, `midiHint`, `previewText`, `whichDegree`, `recReview`, the drone keys or the glossary | the scale-degree strings strings.ts:965, :998, :1039, :1093, :1108–1109, :1275, :1451, :1649, :1663, :1689, :1803, :1805, :1811, :1847, :1853–1858; badges.ts:226, :255, :638; Diagnostics.tsx:168; Drills.tsx:232; Flight.tsx:204, :206; MelodyPuzzle.tsx:63; TranscribeCoach.tsx:34; SettingsScreen.tsx:283; measureText.ts:39, :49, :205 |
| G2-f rank | rank(s / ed / ing), unranked, דירוג (any prefix) | `rank` ids and CSS (not strings); Intake.tsx `'rank'` step id |
| G2-g rating | "rating", "Ear Index", "Overall level", "מדד האוזן", "רמה כללית" | — |
| G2-h almost | "Almost" / "כמעט" **only in item-status contexts**: `STATUS_WORD`, `RUNG_WORD`, ladder rung chips, and `[data-status]` elements in the render set | prose "almost" / "כמעט" anywhere else; the verdict keys |
| G2-i area names | a Hebrew v7 or retired area name (טכניקה, מגע, זמן, הרמוניה, ליווי, אלתור, משמיעה, קריאה, קריאה מהדף, רפרטואר, זמן וגרוב, קווים והרמוניה, רודימנטים, תיאום, גרובים, מעברים וצורה, גובה, מנגינה, קצב, תיאוריה, דינמיקה, ריתם וגרוב, זיכרון, ביטוי, שמיעה, נשימה, צבע, שירים, ג׳אז, סגנונות ומשקלים, קריאה ואוזן, תיאוריה כתובה) as a string literal in a render-set file **unless it is an argument of `navLabel` / `kindLabel` / `topicLabel` / `measureLabel` / `channelLabel`**. In catalogues, the axis-only keys are absent or map to themselves | the wrapper calls |
| G2-j | catalogue staleness | — |

### 9.3 G3: level-word renders

**Render set:**
- Overview, AreaProgressCard, SkillMap (instrument, Ear, and Ear with no level source), ProgressOverTime (instrument, Ear, read-only);
- CourseLevelsRow, CourseFriends, the friend card, Compare;
- Path, Today, Recap, SessionEnd, LevelUp, the badge shelf (`BadgeShelf`, `BadgeCard` and the records strip; A-PM-5), Insights, PracticeDiary;
- the Drills hub family card, PracticeKeys, Tools;
- Encore library, Challenge, ImprovStudio, ImprovLevelPage;
- a game result card, TierChips, GameBoard, GrooveOff, Tournament, Highway;
- the voice course page (voiceCourseText);
- the level-test results, the teacher student page.

**Rules:**
- **Un-numbered phrases (R3):** a text node equal to the rendered value of a `LEVEL_WORDS` key, inside a `[data-level-word=<key>]` element from `LevelText`, passes. Fixtures: "Piano · course level", "Does not change your level", "Find my level", "Level in Piano", "Practice — not counted toward your level", the Progress empty copy, "Your level is confirmed as you play", "Your course level appears after your first exercises".
- Any other text node with a level, stage, round or step word (G7's patterns), **or** matching `/\d+\s*(of|מתוך)\s*\d+\s*(levels?|stages?|רמות|שלבים)/i`, **or** `/(levels?|stages?|רמות|שלבים)\s*(closed|in progress|not started|נסגרו|בדרך)/i`, must sit inside `[data-level]` / `[data-stage]` from `LevelName` / `StageName` and equal its label.
- **Any** text node containing `/\blevels?\b/i`, the G7 Hebrew pattern or a stage / round / step number pattern, outside `[data-level]`, `[data-stage]`, `[data-round]`, `[data-step]` or `[data-level-word]`, fails, **unless its text is on G7's allow-list (S.1 / S.3 AL, by text; R6)**. Fixtures: voiceCourseText.ts:149 "הרמת הפזמון" (lift) passes; "הרמה 3" outside `LevelName` fails; "נפתחות בדרך" (§6.6, "opening along the way") passes the status pattern, which needs a level or stage word before "בדרך" (m11).

### 9.4 G4: pp–ff

- **CSS:** no `.dyn` selector anywhere; `dn-dyn` only.
- **Static:** no JSX child, `aria-label` or `title` holding a string matching `/^(pp|p|mp|mf|f|ff)$/` or `/\b(pp|mp|mf|ff)\b/`, except in the Touch renderers (the touch-goal view in Drills.tsx, DrillCreator.tsx's dynamics field) and DrumViews.tsx.
- **Static, every string (R3, R5.3):** in **every string** of gameTiers.ts, every game blurb (`tx.blurb` and the game text objects) and every `L()` call, no match of `/\b(?:[Aa]t|[Ff]rom|[Tt]o|[Uu]ntil|[Pp]ast|[Ii]n|[Oo]n)\s+(pp|p|mp|mf|f|ff)\b(?![#♯♭])/` (the **preposition is case-insensitive, the dynamic case-sensitive**: a capital F is a pitch), of the bare `/\b(pp|mp|mf|ff)\b/`, or of `/[בלמ]\s?־\s?(pp|p|mp|mf|f|ff)\b/`. Fixtures: "Opens at mp", "from f a half step", **"From f, after a count-in"** and "ff climbs to bebop lines" (both from the en HearPlay.tsx:136, R5.3), "מ־f", "ב־ff" (positives); "in F major", "to F" (negatives). **The same patterns run over all of `src` in report mode**; a hit passes only by AL text: the real dynamics lessons (ad.ts:315–549, glossary.ts:802–803, drumsCore.ts:120, :134, voice.ts:292, :757; m10). The v5 scan: 69 raw hits, of which the 7 game lines of §8.9 are stage names and the rest are pitch names or those lessons.
- **Render:** no pp–ff text outside `[data-touch]` / `[data-notation]` / an AL dynamics lesson; the game cards, the ChangesCrossword, HearPlay and BhInTime blurbs are in the render set. Touch-family level titles (drums.ts:951 and the `control`, `k-pedal`, `d-strokes` dynamics levels) render in `[data-touch]` (phase 5).

### 9.5 G5: model rules

- the §2.3 examples;
- `courseHW` never drops; the fallback writes nothing;
- voice cap 7; radar value below the rim; bars ≤ 92 %;
- after the epoch, a Stage B rise below the shown level writes no `LevelUp`, XP, Momentum or moment (R7);
- a Level 0 rise gives no moment and no XP (D5);
- one area level-up that lifts the course counts 1 in Momentum (M9).

Additions in v3:
- the m7 case (N 8 → 7 → a level-up of an unrelated area must not release Level 3);
- the m8 two-device epoch case;
- the R6 case: legacy readiness never creates a level.

### 9.6 G6: area names

- **Static:** only ui/AxisName.tsx reads the axis table's `name`. `COURSE_SECTIONS`, `EAR_AREAS`, `AREA_NAME` and `RADAR_FAMILIES` are gone (G1).
- **Render (he / en / de / ja), render set:**
  - every English v7 name sits in `[data-axis][translate="no"]`;
  - in he, no text node equals a Hebrew area name outside elements produced by the label wrappers (`data-label-kind`);
  - in de, "Time", "Harmony & voicings" and "Sight-reading" render in English;
  - in ja, a local first line plus English.

### 9.7 G7: level, stage, round and step words only in levelLabel.ts

`stringsOf()` over all of src, **plus the keys and values of `public/i18n/*.json`** and **the `CHANGELOG` entries the app renders** (m15). Interpolations are **replaced by the placeholder "⟨x⟩"** (R6), so `Level ${n}` stays visible as "Level ⟨x⟩" while "a half step ${dir} the root" (rush.ts:242) cannot match a number pattern. Level, Stage and Round patterns accept a digit or "⟨x⟩"; the Step pattern needs a digit. A match fails unless:
- the file is levelLabel.ts; or
- **the text** (not the line) is on the allow-list: a `LEVEL_WORDS` en / he value, or an S.1 AL text with its reason. Matching by text makes the same allowance work on catalogue keys, which have no line (R3).

**Patterns, each with fixtures:**
- **English level:** `/\blevels?\b/i`. Fixtures: a bare `'Level'` and `'Levels'` (positives, R1); "Find my level", "course level" and "Does not change your level" as `LEVEL_WORDS` (negatives); "wrist level" (an AL negative).
- **Hebrew level (m2):** `/(?<![א-ת])(?:[ובכלמשה]|כש|מש|וכש|שב|וב){0,3}רמ(?:ה|ות|ת|תו|תה|תם|תן|תנו|תך|תכם|תכן)(?![א-ת])/`. Fixtures: שברמה, וברמה, כשהרמה, רמתו, רמתה, רמתנו, רמתם (positives); "הרמת המרפק" (lifting, an AL negative).
- **Hebrew Stage outside levelLabel.ts:** `/(?<![א-ת])(?:[ובכלמשה]){0,3}שלב(?:ים|י)?\s*(?:\d|⟨x⟩)/` and `/(?<![א-ת])(?:[ובכלמשה]){0,3}שלב(?:ים)?\s+(?:מתוך|של)(?![א-ת])/`. The right boundary means "לפני השלב שלו" (familyBass.ts:164) is not a match. Fixtures: שלו, שלה, שלכם (negatives); "שלב 3 מתוך 12" outside levelLabel.ts (positive).
- **Hebrew Round outside levelLabel.ts:** `/(?<![א-ת])(?:[ובכלמשה]){0,3}סיבוב(?:ים)?\s*(?:\d|⟨x⟩|מתוך(?![א-ת]))/`. **Hebrew Step (R5.2):** `/(?<![א-ת])(?:[ובכלמשה]){0,3}צעד(?:ים)?\s*(?:\d|⟨x⟩)/` (fixture: ItemHead.tsx:157 "צעד ⟨x⟩"; "צעד בסולם", "צעדים ראשונים" never match). **Hebrew סבב (R4):** any he string with `/(?<![א-ת])(?:[ובכלמשה]){0,3}סבב(?:ים|י)?(?![א-ת])/` fails unless its text is on the **chorus / canon AL list** (S.3). Fixtures: gamesText.ts:15 "זוכה בסבב" (positive), content/mini/bassNiche.ts:21 "בסבב האחרון" (negative, chorus).
- **English stage / round outside levelLabel.ts:** `/\b(stage|round)s?\s*(\d|⟨x⟩|of\b)/i`. **English step (R5.2):** `/\bsteps?\s*(?:\d|⟨x⟩)(?=\s*(?:of\b|·|$|\)))/i` and `/(?:\d|⟨x⟩)+\s+of\s+(?:\d|⟨x⟩)+\s+steps?/i`, so Drills.tsx:2505 "Step ⟨x⟩ of ⟨x⟩" and ItemHead.tsx:157 "step ⟨x⟩" are caught while rush.ts:242 "half step ⟨x⟩ the root" is not (three fixtures) (R5: "every step of the scale" and "the bass steps 4–♯4–5" do not match the first because of the AL text; "First steps" has no digit).
- **The fresh v5 scan** with these patterns: en round 40 (game/content.ts 36, narration.ts:52, NameTune.tsx:17, PeakHunter.tsx:66, TuneUp.tsx:20), he round 42 (game/content.ts 36, narration.ts:52, BeginnerShell.tsx:84, GuideToneRunner.tsx:49, NameTune.tsx:38, PeakHunter.tsx:100, TuneUp.tsx:50), en step 13 (topicsProgGames.ts:211–214, soulStyles.ts:319 AL, and quests.ts quest ids such as `'steps2'`, id-skipped), he stage 28, en stage 1. Every hit is classified in S.3; none is new beyond the reviewer's list.
- **Classified exceptions** (App. S.3): game step instructions topicsProgGames.ts:211–214 become noun-less ("1 · …"); NameTune.tsx:17 and TuneUp.tsx:20 "Continue — round {n} of {m}" → `LEVEL_WORDS.roundOf`; Drills.tsx:2505 and StageStrip.tsx:32 → `count`; ItemHead.tsx:157 → `unitStep`; Workout.tsx:123 → "steps" / "צעדים"; measureText.ts:212 → Stage. **Text-allowed (AL) lines pass by text, exactly as S.1 AL does**: familyBass.ts:52, :205, the lift lines, the theory "step" lines and the S.3 prose rows (R6). **SM's internal "Stage A / Stage B" never appear in strings.**

### 9.8 G8: Ear credit, routing, the geography steps

| Rule | Check |
|---|---|
| G8-a | For every family and one drill per level: `earTagsOf(drill, 'page-known' \| 'ear-known' \| 'played')` writes **no** `EAR_COURSE_SKILLS`. For novel `'ear-fresh'` / `'page-sight'`, only rows 2–4 and 6 write, at their weights. **No row-5 or row-7 family ever writes an Ear skill** |
| G8-b | `subEvidence` builds no non-primary sub-evidence from events whose `ch` is not `ear-fresh` / `page-sight` |
| G8-c | `defaultChannel`, with **real items** (R3): a `k-ear` 10 item (transposed ii–V–I shells) in a second key → `ear-known` (same fingerprint); a `k-ear` 3 item in a second key (key-seeded, a new melody) → `ear-fresh`; a `b-read` 6 Nashville chart in a second key → `page-known`; derivable families → `played`; after a demo → `-known`; a level-test take writes `channelSeen`, so the next practice take of the same fingerprint is `-known` |
| G8-d | **For every step in `stepCatalogue()`: if its topic declares `forPlays` / `levelPlays`, its skill is `instrument`, or it is in the geography set, then `inCourse(step, 'ear')` is false, except for `isKeysForAll`.** `fret-chords:6–7`, `fret-scales:5` and `string-notes:1–4` are in no course's path. `key-notes:1–3` is in Ear. A fixture topic with `forPlays: ['winds']` lands in no course |
| G8-e | ✓ on `fret-chords` 6 shows ✓ on the linked `bass-shapes` step; Ear units are rebuilt; a sealed unit stays sealed |
| G8-f | `CONCEPTS` behaviour; Ear-MAP-3 |
| G8-g | First Ear open, **from real items** (R3): the fixture takes every real piano row-2 item at T3 from `stepCatalogue()` and the generators (`k-ear` levels at T3 over their keys and options, plus the `*-phrase` items at T3), keeps one first exposure per distinct fingerprint, and spreads them over ≥ 3 days. **The test first asserts the supply** (the count of distinct fingerprints; `k-ear` T3 `intervals` alone gives 9 over options 0–2 × keys [0, 5, 7]). With ≥ 20 at accuracy meeting §3.2 readiness and piano By ear at Level 2, a Level 3 round is offered (cap 2 + 1); the same history at q 0.5 is not. If the real supply is < 20, the test asserts that **no** round is offered from piano alone and the §3A.4 table records that seeded rounds at T3 need cross-family evidence. No Ear level exists before the round. Passing gives levels 0–3 |
| **G8-h (rewritten, R8)** | A take of a row-5 or row-7 family, or any `-known` / `played` take, changes no Ear course skill, no Ear frontier and no Ear readiness. A fresh, novel take of a row-2, 3, 4 or 6 family changes **only** its row's skills, at its row's weight |
| G8-i | The round SPRT reproduces §3.3's simulated rates per k (± 2 points, 40 000 runs, fixed seed). After a fail, no round is offered before 3 days and fresh readiness. **Abandonment:** a round left at item 4 resumes next session with its LLR; a round left at item ≥ 5 with LLR < 0 is a fail; a resumed round left again is a fail; **a round left at LLR 1.2 after 5 items and reopened 8 days later does not pass**: it is closed, counts for α_k, and is re-offered as a new round (R2). Only a round played to item 30 is truncated. The k-th lifetime round at a tier uses α_k = 0.05 · 0.5^(k − 1). Round answers never enter readiness (m9) |
| G8-j | **Voice (row 3):** a known repeat of a sung item (`ear-known`) changes no Ear skill; a fresh sung item at the same level changes its row-3 skills |
| G8-k | **Time (row 6), from real items:** a `k-rhythm` item's first take with no demo → `time-fresh`, writing `timing` at 0.5 on a tapping sub only; its repeat, or the same onset fingerprint in another key, → no Ear skill; **every `d-time` 1–9 item after the first of its level** (same played rhythm, other click) → no Ear skill; a `b-time` synco16 item in a new key (new rhythm) → `time-fresh`. The criterion is the onset fingerprint (§3A.1) |
| G8-l | **Reading (row 4):** a `d-notation` first-sight take is `page-sight`; a `b-posread` first-sight take writes `notes` / `rhythm-reading` at 0.5 at tiers 0–3 only; fixtures use real `d-notation` and `b-posread` catalogue item ids |

### 9.9 G9: one word per sense in every locale (`tests/levelTermsLocale.test.ts`; R2)

For each offered catalogue (`public/i18n/{de,es,fr,it,ja,ko,pt,zh}.json`) and for he (strings.ts and the inline he side):
1. **The term table holds:** `LEVEL_TERMS[loc]` has six distinct words (Level, Stage, Round, Step, Place, **Degree**), and no word contains another as a substring. **The Level word is also distinct from, and not a substring of, the locale's grade-hint word** (the word `levelHint` uses for an exam grade). Fixtures: de Level = "Stufe" fails (it is the Degree word); zh Level = "等级" fails (contains 级, the Degree and grade word); de Stufe vs Etappe. **Each `LEVEL_TERMS` entry carries a match pattern with its inflections (R5.1)**, and every G9 check uses it, never the bare word: es `/\bnivel(?:es)?\b/i`, pt `/\bn[íi]ve(?:l|is)\b/i`, fr `/\bniveaux?\b/i`, it `/\blivell[oi]\b/i`, de `/\bLevels?\b/` (and the Degree word `/\bStufen?\b/`), ja `/レベル/`, ko `/레벨/`, zh `/Level|等级|级别/`, he the G7 Hebrew pattern; the Stage, Round, Step and Degree words likewise carry plurals.
2. **Every catalogue value of a `LEVEL_WORDS` key** is generated from `LEVEL_TERMS` (the test regenerates it and compares).
3. **Sense purity:** a value whose en key belongs to a Stage / Round / Step key, or to an S.1 ST line, must not contain the locale's Level word. A value of a Level key or an S.1 LW line must not contain the locale's Stage, Round or Step word. **Exempt (R5):** `LEVEL_WORDS.first` ("First steps", "צעדים ראשונים", "Erste Schritte") and values of AL texts. Fixture: de `"7 levels" → "7 Stufen"` fails; `"7 Etappen"` passes. **Plural fixtures (R5.1):** pt "7 levels" → "7 níveis" and it "7 livelli" for a Stage key fail; pt "7 etapas", it "7 tappe" pass.
4. **Purge:** after the in-memory extract, no catalogue keeps a key whose en text was renamed in phase 5 (the old text is no longer extracted).
5. **he:** no he string outside levelLabel.ts uses שלב for a Step or סבב / סיבוב for a Stage (the Drills.tsx:2505, StageStrip.tsx:32, Workout.tsx:123 and topicsProgGames.ts:211–214 fixtures).
6. **The Level word with no level in the en (R4).** For de, es, fr, it, ja, ko, pt and zh, a catalogue value that contains the locale's Level word (or, in de, the old "Stufe" for an en "level") while its en key contains no level word must carry a class in `tests/guards/levelWordCatalogue.ts` (App. S.4): **skill** → re-keyed to a `LEVEL_WORDS` phrase; **grade** → the grade-hint word; **degree** → the Degree word; **difficulty** → the difficulty word (D7); **loudness** → the volume word; **stage** → the Stage word; **other** → the word the en means (it "livelli" = layers). An unclassified hit fails. Fixtures: zh "你的耳朵等级" ("Your ear's degree", class degree → 级); pt "Vamos subir um nível" ("turn it up a notch", other); **pt "Níveis 2–3" (en "Grades 2–3", grade), "mais {1} níveis até Master" (en ranks, stage), "quatro níveis" (en tiers, stage)** (R5.1).

### 9.10 Content gates

- **Ear-MAP-1:** `EAR_TIER` basis.
- **Ear-MAP-2:** every round group has ≥ 2 exercises; no content-less tier is awarded; every topic level has one tier.
- **Ear-MAP-3:** `CONCEPTS`.

---

## 10. Migration

### 10.1 Local (no users, no notices)

1. **Instruments.**
   - Stage A records from `passLog` (SM M1–M4); `shownHW` is seeded with the Stage A rank; `provisional` = true for the warm basis (expanded row only).
   - At the epoch, `stageAFrozen` and `shownAtEpoch` are written (§2.2). Shown = max(`shownHW`, `stageAFrozen`, Stage B).
   - A correction lowers `placedTier` only. A Stage B rise below the shown level is not a level-up.
2. **Ear (R6).**
   - The legacy-event proxy (the first trial per skill / contrast per local day), refolded without the removed Ear tags and without the moved steps' events.
   - `earReadiness()` runs over it. **A ready area shows "Level N ready · a short check is next". No level is granted.**
   - The old Ear placement becomes `placedTier`.
3. **Course:** computed. `courseHW` is seeded with `N_last` = the current N.
4. **Silence:** no level-ups, XP or posts at the first derivation.
5. **Dropped:** `Progress.ranks`, `peaks.overall`, promotion paid-bonus keys, `Snapshot.level`. The snapshot `almost` alias stays.

**`PROGRESS_FIELD_CLASS` (TV v17 field map, TV:112; v7).** Every `Progress` field this spec adds or changes is classified there, or CI (`tv-progress-field-map`) fails:
- `ratingEvents` (now with `ch` and `test`): its existing class; `test` is derived for row events (A-PM-3 step 0b), so a rebuild gives the same flags;
- drill items (`ItemState.test`, merged max per field in drillMerge.ts): `merge`;
- the `ax:<course>:*` rows (store, `log:level`, `log:round`, `seen:<family>`): `merge` (union / max, §2.2, §3.3, §3A.1). They must sync, because SPEC-BADGES L01–L06 read the store and the LevelUp log (A-PM-9);
Badge facts live in SPEC-BADGES's own table `toneturn_badge_facts` (merged per key by its RPC), and P05 and the challenge card read one `challengeMonth(p, month)` (SPEC-BADGES v7); PM writes to neither.

### 10.2 Server

New migration `20261220000000_toneturn_progress_model.sql`.

**Baseline (live, rounds 1–3):**
- 3 profiles; 1 with `course_levels`; 2 with a rating;
- 2 league rows;
- 2 `rank` and 4 `level` activity rows, all 4 non-integer;
- the constraint is `toneturn_profiles_course_levels_shape` (`jsonb_typeof = 'object' and pg_column_size(course_levels) <= 512`).

| Step | SQL intent |
|---|---|
| 1 | Census; it must match the baseline |
| 2 | `toneturn_clean_course_levels(p)` v2 (`{course: {l?, u?, a: {axis: AreaRec}}}`). Courses: ear, voice, keys, guitar, bass, **drums** (`jazz` and `exam` dropped). Voice ≤ 7; axis `^[a-z]{2,16}$`, ≤ 12 per course; `i` 0..0.95, `p` 0..8, `v` 1, `u` an ISO date. **The cleaner trims to fit:** if `pg_column_size` of its output exceeds 12 288, it drops `u` older than 14 days, then any `p` ≤ `l`, then areas without `l`, then `i`, until it fits. So its output is always under the constraint. **`alter table toneturn_profiles drop constraint toneturn_profiles_course_levels_shape; add constraint … check (jsonb_typeof(course_levels) = 'object' and pg_column_size(course_levels) <= 16384)`** |
| 2b | **The profile save cannot fail on `course_levels`.** `toneturn_set_profile` (20261127:33ff.) writes country, icon, privacy and birth year in its main UPDATE. `course_levels` is written in a **separate** UPDATE inside `begin … exception when check_violation or invalid_parameter_value then null; end`, so a bad payload keeps the old `course_levels` and the rest of the profile still saves |
| 3 | `update toneturn_profiles set course_levels = '{}' where exists (select 1 from jsonb_each(course_levels) e where jsonb_typeof(e.value) = 'string')` (expected: 1 row). A jsonb predicate, so the `AreaRec` key `"p"` is never hit (m4) |
| 4 | `toneturn_league()`: the new-player branch is `t := 1`, with no read of `p.rating` |
| 5 | `toneturn_daily_peers(p_day date, p_band text)` replaces the one-argument function (20261118:213–229), which is dropped (m12): **peers = the caller's `p_band` on the same day** (the `toneturn_daily_results.band` column). The ±100 rating window is removed. The client passes its band: `dailyPeers(day, band)` (cloud/compete.ts:129–132), with the band from `bandOfTier` as today (Tournament.tsx:55). `toneturn_daily_results` holds 0 rows, so there is no data risk |
| 6 | `delete from toneturn_activity where kind = 'rank' or (kind = 'level' and (payload->>'level') !~ '^[0-8]$')` (expected: 2 + 4) |
| 7 | Return `null::int` for `rating` and `rating_provisional` in **`toneturn_friends`, `toneturn_room_state`, `toneturn_my_classes`** (as TV replaces it). After step 5, `toneturn_daily_peers` reads no rating. `toneturn_league` stops reading it at step 4 (m2) |
| 8 | Phase 7, separate migration: drop `toneturn_profiles.rating`, `rating_provisional`, `rating_peak`, `rating_at` and **`toneturn_report_rating`** (20261115:12; cloud/social.ts:185) |

**Dry run.**
1. Steps 1–7 in `begin; … rollback;`.
2. Check:
   - the census;
   - a v2 round-trip (`'{"keys":{"l":2,"a":{"technique":{"l":3,"i":0.42,"p":4}}}}'` keeps its shape, including `"p"`);
   - `'{"keys":"mf"}'` → `{}`;
   - league tier 1 for a fresh user;
   - the 6 activity rows;
   - `toneturn_daily_peers(day, 'mid')` returns same-band peers, and the one-argument overload is gone;
   - **the worst payload the cleaner allows** (6 courses × 12 areas, every field) is accepted and its stored size is ≤ 12 288;
   - a deliberately oversized payload (20 areas per course) is trimmed, not rejected;
   - a `toneturn_set_profile` call whose `course_levels` raises inside the cleaner still saves the country and the icon (step 2b).
3. Then apply.

### 10.3 Readers

| Reader | Check |
|---|---|
| Friends | v2 `.l` / `.a`; old rows show the update note |
| Compare | `.a` |
| Teacher (TV v17) | `.l` (phases 0–1); `axes` = `AreaRec` keyed `<course>:<axis>`; `barHW` max on `i`. TV v17's class list (`toneturn_my_classes`, a projection of `.l` and `.u` per course plus `{l, i}` for the top two areas, ≤ 512 B a student, TV:223, :1096) reads `course_levels` v2, whose shape TV v17 writes as `{l?, u?, a}` |
| Leagues | tier 1 for new players |
| Daily board | same `band`, same day |
| Feed | numeric `level` only |
| Privacy (stats.ts:882–886) | friends: `'levels'` (default) → levels only; `'activity'` → levels and activity; `'nothing'` → neither. **Teacher: always** the effort line and `course_levels`, whatever `shareStats` says (TV A-PM-TV-1, owner-decided) |

---

## 11. Build phases (reordered; R2)

`npx tsc -b` before every commit. Spec-only review rounds before phases E and B.

| Phase | Content | Size | Tests |
|---|---|---|---|
| 0 | `levelLabel.ts` / `LEVEL_WORDS`, `LevelMark`, `LevelName`, `StageName`, `axisLabel` / `AxisName`, `ui/labels.ts`; guards G1–G8 in report mode with fixtures; **the committed baseline** (`docs/research/progress-model-baseline.md`); extract and translate | M | fixtures; label units |
| **E0** | **AF B.4 freshness** (`played`, `time-fresh`, note-shape fingerprints, `channelSeen` as first exposure per fingerprint, sharded per family; **no seed high-water until SM C6**; `defaultChannel`, the demo rule, the counts, the `channelLabel` texts); **`READ_FAMILIES` + `d-notation` / `d-indep` staff**; **`RatingEvent.ch`** with `drillEvents(…, ch)` at its 3 call sites **and the Vocal.tsx:1144–1150 event builders**; `subEvidence`, `earTagsOf`; **all of SPEC-BADGES v7 A-PM-3 steps 0–9 with 0b, 4b, 8b and 9b (§3A.8): the `test` result kind (client and SQL twin), `applyResult` on a `test` row (0b), `TakeOpts.test`, `RatingEvent.test`, `App.take()` books nothing, `bookDrillTake(…, test)`, **no `markPracticeDay` after five `placement` answers (App.tsx:4281–4283, step 4b)**, test session ids (`testSessionId(course, complete, ts)`, `testOf`, `toneturn_test_of`, the `\d{1,16}` regex with `regexp_match`), `onTestEnd` from unmount, `testResult`, the legacy rule (a `placement` row counts for `ear`), the shared `streakDays`, `openTakeXp`, ledger kind `test`, `resultMinutes`, selection, `practiceEvents()` + B13 (G-EV) and `practiceResults()` + B14 (G-RES)**; the note-shape fingerprint (`shapeKeyOf`, onset fingerprint). Bug fixes, shipped first. Order: TV phase 0 and PM phase 0 → E0 → SPEC-BADGES B0 | M | G8-a, b, c, h, j, k, l; AF tests (`dose.test.ts`); **SPEC-BADGES B6 (a)–(e), B12, B13, B14**; the A-PM-3 9b fixtures; TV v17 `tv-kind-parity-sql`, `tv-server-streak-matches-client`, `tv-test-session-parity`, `tv-test-end-on-done-one-row`, `tv-hub-test-then-practice-onBack`, `tv-progress-field-map` |
| 1 | progressModel over SM Stage A (`shownHW`, majority + `courseHW` evidence and `N_last`, `levelUps`, `AreaRec`) | M | G5 |
| **E** | **Ear levels:** the `EAR_TIER` audit, readiness, SPRT round, grouping, carry-over, `knows`, first Ear open, seeded level test, `inCourse` fix, the geography steps, `CONCEPTS`, the §3A.7 checklist | L | Ear-MAP-1/2/3, G8-d…g, i; harness gates (§3.3) |
| 2 | Progress screens, SkillMap, Over time (Ear levels from E), CourseLevels, Profile; deletions (sectionRank, rating cards, EarChord, Ear Index, XP level, `Snapshot.level`) | L | G1-d sentinel, G1-l, G3, G6; **Ear with no level source still renders**; a 320 × 720 shot |
| 3 | Momentum, league, the moment, SessionEnd, Recap, feed | M | moment and XP tests |
| 4 | Path ladder, `stepLadder`, the 3-star cap, pathMastery (§5.2), the seal (§5.3) | M | G1-g; the 12-key strengthen test (a technique step stays queued until `keys12`); stale re-queue |
| 5 | Stage / Round / difficulty words (Appendix S.1, 197 ST lines; S.3; the §8.9 game lines); `GameStageKey` (95 files); `data-touch` / `data-notation`; `.dyn` → `.stage`; `almost` → `near`; "Getting started"; grade titles; **merged with SPEC-BADGES B3 + B4 (A-PM-2), which land the catalogue and remove the rank badges in the same merge** | L | G2, G4, G7 in fail mode; save, board and band round-trips |
| 6 | Server migration (dry run, then apply); Friends, Compare, Online, Tournament, Classes | M | `course_levels` v2 round-trip |
| B | SM Stage B with A-SM-5 / A-SM-7 | M | R7 test |
| 7 | All guards fail; drop the rating columns and RPC; the UI audit | S | all |

If phase E slips, phases 2–6 ship with the §3.6 interim. The phase-2 test covers it.

---

## 12. UI audit

**Who.** Two independent agents per round. They read this spec and the prototype only, and screenshot the running app (`scripts/shots.mjs`, `scripts/ui-sweep.mjs`).

**Matrix.** The §9.3 render-set screens, plus Ear first open, the seeded round, the round itself and the Ear interim, × he and en × 320, 390 and 1280 × light and dark. Plus de and ja at 390 light.

| # | Check |
|---|---|
| U1 | One scale: First steps / Level N (+ hint). No Elo, T-number or catalogue percentage |
| U2 | No retired word or mark (G2): no pp–ff outside Touch and notation, no Grade, no metal, no Mastered, no rank |
| U3 | No full bar below the top; bars ≤ 92 % |
| U4 | Word meanings, **checked in he, en, de and ja** (D8): Level = skill; Stage = material; Round = inside a run (he סיבוב, never סבב); **Step = a path-unit step** ("Unit 3 · step 4"); session counters have no noun; Place = league; near = status; Almost = verdict; current form only on detail |
| U5 | Area names: English v7 names in `<bdi>` (he / en / de), ja local + English, no Hebrew area name; wrapped labels as classified |
| U6 | The course level matches the majority rule; "N of M areas" is right |
| U7 | Effort apart; the friend effort line only with `'activity'` |
| U8 | No discouraging zeros |
| U9 | `scripts/contrast.mjs` and `scripts/yellow.mjs` pass |
| U10 | Mature design: no emoji or confetti; the moment ≤ 1.2 s |
| U11 | Take screen and moment fit 320 × 720 |
| U12 | Matches its slide |
| U13 | The badge shelf and unlock card are present and populated (SPEC-BADGES) |
| U14 | Ear first open offers "Level N ready" only with carry-over, and never shows a level before a round |
| U15 | No level word except the skill level, in he, en, de and ja: "level" / "רמה" / **de "Level"** / "レベル" (including lesson text on the screens shot). In de, **"Stufe" appears only as the scale degree** |
| U16 | The Ear interim (§3.6) and the Ear hint hidden before the reliability gate |
| U17 | A technique step stays in the strengthen block until all 12 keys are closed |

**Pass.**
- Both agents report zero U1–U5, U13–U17 findings and zero U3 / U8 / U9 findings on every cell.
- At most 3 minor U10–U12 notes.
- Any U1–U5 finding gets a guard fixture before the next round.
- Rounds repeat until one passes.

---

## 13. Amendment blocks

**A-SM (SPEC-SKILL-MAP v7)**
- **A-SM-1 (§2.6; R2-S6, R3-S4):** Ear axes are ranked by §3 (round only). The Elo band words and the "current form, not a grade" caption are retired.
- **A-SM-2 (§4.5, §8.1, §8.3, §2.1):** row text uses `levelLabel` ("Level 3 · ≈ ABRSM 4", "placed: Level 3"…). Bars are drawn ≤ 92 %. The Sight-reading he definition reads "בשלבים העליונים". **SM's own "בדרגה הזאת" strings (SM:513, :754, :762, :763) read "ברמה הזאת"** (דרגה is the degree word; m6).
- **A-SM-8 (m6):** SM Q11 (an Ear rank needs a linking study; SM:885, :1057) is retired: the Ear level comes from §3's rounds, and the Ear hint is a content claim (A-EI-3). SM-ZERO-2's "placed: T…" (SM:829) reads "Placed: Level N" (`placedLabel`).
- **A-SM-3 (§1):** one `axisLabel()`, rendered only by `AxisName` (`translate="no"`); no he name field; D10 on every screen in §2.7.
- **A-SM-4 (§4.4):** `areaLevels()` wraps `axisRanks()`; Ear `form-only` is retired.
- **A-SM-5 (§3.8 M5d):** shown = max(`shownHW`, `stageAFrozen`, Stage B). A correction lowers only `placedTier`.
- **A-SM-6 (§9):** SM-EAR-1…4 are replaced by Ear-MAP-1/2/3, G8 and §3.
- **A-SM-7 (§4.7):** the Stage A "provisional" mark is in the expanded row only. `stageAPoint` is frozen at the epoch (`stageAFrozen`, merge max). Level-ups follow `shownHW`.

**A-H2 (SPEC-HOLISTIC-2 v20)**
- **A-H2-1 (§1.10):** course DYN and "friend level = DYN" are retired; the majority rule replaces them.
- **A-H2-2:** T-scale names leave the UI ("Level N" + hint); "placed: T5" → "Placed: Level 5".
- **A-H2-3 (§1.13):** no Elo on the item page; the practice form is a ♩ trend.
- **A-H2-5 (§1.5):** readers use `areaLevels` / `courseLevelOf`; the Momentum rating term is removed.
- **A-H2-6 (§1.15):** migration per §10.1.
- **A-H2-7 (§1.6):** the Ear variant of the reading-and-transfer test, **exactly as §3.2 condition 3** (R2): the guess correction on the recency-weighted average (per-trial q unfloored, only p̂ floored), the trial weights in n (two-choice 0.25, aided 0.5, rows 4 and 6 0.5), P(q ≥ 0.65) ≥ 0.9, a weighted n ≥ 20 on ≥ 3 days, fresh trials after a failed round. **It differs from H2 §1.6** in applying the design effect to the weighted raw counts, not to the discounted ones, because H2's reading caps n_eff near 15 and would demand q ≈ 0.9 (§3.2).
- **A-H2-8 (m5):** H2:488 ("SPEC-EAR-INTELLIGENCE governs the Ear level itself") reads "SPEC-PROGRESS-MODEL §3 governs the Ear level". H2:489's "weighted by trial difficulty" stays: row 2's "full weight" means no carry-over discount, and H2's difficulty weighting applies on top.

**A-H2-4 (rewritten, R8).** The changes to H2 §1.14:
- **Struck:** "Other drill and lick events never write Ear course skills" and the first guard test ("a non-`*-ear` drill take changes no Ear course skill …").
- **Replaced by:** drill events write Ear course skills **only** through this spec's §3A.2 rows 2, 3, 4 and 6, and only on novel `ear-fresh` / `page-sight` takes:

  | Row | Families | Skills written | Weight / limits |
  |---|---|---|---|
  | 2 | `k-ear`, `g-ear`, `b-ear`, `d-ear` and the `*-phrase` families | their sub tags' Melody / Harmony / Rhythm skills | full weight (no carry-over discount; H2's difficulty weighting kept, A-H2-8) |
  | 3 | sung voice families | Melody, and sight for Sight-reading | full weight |
  | 4 | `READ_FAMILIES` (`k-read`, `g-reading`, `b-read`, `b-posread`, `b-up-read`, `d-read`) + `d-notation`, `d-indep` staff | `notes` and `rhythm-reading` | 0.5, tiers 0–3, `page-sight` only |
  | 6 | time items whose onset fingerprint is new (`k-rhythm`, key-seeded `b-time` levels) | `timing` on tapping subs | 0.5, `time-fresh` (first exposure) only |

- **So the whitelist is widened in families** (rows 3, 4, 6 and `*-phrase` are new) **and tightened in takes** (fresh and novel only, never `-known` or `played`).
- All other second tags go to `instrument/*`.
- **H2 §1.14's second guard** ("a `k-ear` take does change the Ear course skills") is qualified to "**a fresh, novel** `k-ear` take changes the Ear course skills; a `-known` or `played` one does not" (m11). The same qualification goes into H2's traceability rows **18.5-a and 18.5-b**.
- The guards are this spec's G8-a, G8-h and G8-j…l. `EAR_COURSE_SKILLS` = 21 skills.

**A-DA (SPEC-DAILY-ALLOCATION; aligned version = DA v10, R6)**
- `lag(a)` reads `areaLevels()` **over the §2.3 counted set only**.
- `lag` = 0 until an area's first measured take (m13).
- Voice and Ear get lag.
- "rank" in DA = the area level.
- The focus chips use `AxisName`.
- **The DA Ear round block.** DA plans 3 minutes, runs the round to its decision, never cuts it by the budget, and uses 8–11 s per item, which matches §3.3's single time model (mean ≈ 2.7–3.8 min, p90 ≈ 4.8, max ≈ 5.8).
- **What committed DA v9 (`afdb6cb3`) says, as it stands:** :315 the last-segment rule and "2.5–3.5 minutes"; **:316 "the minutes past 3 come from the day's F first, then from the segments' caps (PM v4 A-DA)"**; **:317 "abandoned (left mid-way: void, PM v4 A-DA) … re-offered"**. :316 and :317 contradict this spec and are **not** to be built.
- **DA v10 (being written now) aligns with PM v6:**
  - **declined:** re-offered at the next Ear session, its 3 minutes reserved from the segments, never from the review;
  - **abandoned:** the round **resumes** there with its LLR (§3.3); a losing abandonment or a second abandonment is a **fail** and is not re-offered; a round open more than 7 days is closed without a pass (§3.3) and re-offered later as a new round;
  - **overrun:** the minutes past the plan come from or go to the session's last segment within its floor and cap, and any rest is time past T;
  - the round time reads "2.7–3.8 minutes" (α₁ 0.05); DA's ledger harness adds the resumed round.

**A-TV (SPEC-TEACHER-VIEW v17, `b168425c`).** A-TV-1 is extended (m12, m10), and TV has absorbed it:
- `axes` = `AreaRec`, keyed `<course>:<axis>`, replacing `area[<course>:<section>]` for levels;
- `axes.level` → `l`, `into` → `i`, `barHW` = the max of `i` per (area, level);
- the "closed / almost" area-unit counts (TV:540) read `near` through the snapshot alias;
- TV's reference "PM §10.2 step 4" now points at **step 3**;
- the snapshot `level` field is removed (TV minor 7);
- "Moved up" reads `AreaRec.u`;
- TeacherLoop uses Stage words;
- **TV's A-PM-TV-1 (since v8) is adopted here:** the teacher always sees the effort line and `course_levels`, whatever `shareStats` says (owner-decided). PM §4.4 and §10.3 say so;
- **closed in TV (v16–v17):** the `course_levels` shape is `{l?, u?, a}` and the Ear hint row (TV:1307) requires both an [S] basis and the reliability gate through `levelHint()` (TV:121). TV copies A-PM-3 steps 0, 0b, 5 and 6 and the `streakDays` definition, and is canonical for `openTakeXp`, `PROGRESS_FIELD_CLASS` (TV:112) and the fixture names; its strict parser is `testOf` / `toneturn_test_of`.

**A-PR (SPEC-PATH-ROLE / A+).** This spec removes `rankHold`, stars 4–5, the 5★ seal and the `'mastered'` state, and places units in level sections (§5). The A+ build (concept line, frozen-unit rebuild) stays with A+.

**A-EI (SPEC-EAR-INTELLIGENCE v2)**
- **A-EI-1:** §4.5's round is this spec's §3.3 SPRT: **about 3 minutes, at most about 6**, instead of EI's "2–3", because a reliable decision needs about 16–20 items (p90 = 30). E3 tunes §3.2–3.3.
- **A-EI-2:** owner decision 1 and §4.8 assumed five stars. P6 (later, owner) retires stars 4–5. The substance is kept: speed is never required (`secured` has no speed term), and achieved difficulty is now the Level. No new owner OK is needed.
- **A-EI-3:** the Ear hint shows only with an [S] syllabus basis for the tier **and** after §4.6's reliability gate (test-retest r ≥ 0.8). It is a content claim, never an exam-equivalence claim, so decision 2's linking study is not needed for it (m18). §4.5's "round when the range is too wide" is §3.3's refresh round.
- **A-EI-4:** §6's shared skill graph and the coach's ear question stay. Instrument evidence reaches Ear only through §3A.

**A-EO.** §3A specifies model A. The §5 table is normative. **P14's routing is corrected per §3A.5** (bass content linked to `bass-shapes`; bowed-string content hidden).

**A-BADGES (SPEC-BADGES v7, `605a3f6a`).** That spec governs badges, within §6.12's constraints. **Stage = game tier index + 1** (pp = index 0 = Stage 1). Its §10 amendments to this spec are absorbed **word for word** below. A-PM-3 (steps 0–9 with 0b, 4b, 8b and 9b) is §3A.8 and ships in phase E0. **The one change to the copied text (round 5 m6):** in A-PM-7 and A-PM-8, the bare "(§6.2)" and "(§1.1)" are SPEC-BADGES sections, so they read "(SPEC-BADGES §6.2)" and "(SPEC-BADGES §1.1)" here.

- **A-PM-1 (§6.12, checked against v3 and v4).**
  - Point 4's rename table and the `BadgeTone` (tone1…top) row are moot: the generated families retire, and SPEC-BADGES shows tiers as pips with no tone.
  - "The badge system stays" is implemented by SPEC-BADGES (`BadgeShelf`, `UnlockHost`, share). The files badges.ts, gameBadges.ts and achievements.ts are replaced.
- **A-PM-2 (§11 phase 5).** The badge part of phase 5 is SPEC-BADGES B3 + B4; phase 5 merges with them.
- **A-PM-3: Level tests are not practice.** Canonical text: **§3A.8** (preamble and steps 0–9, word for word from SPEC-BADGES v7), phase E0.
- **A-PM-9 (§3A.8 cross-reference, sync).** Badges read only synced data (SPEC-BADGES D17). The two `progress` fields A-PM-3 step 0b skips for a `test` row, `resultDays` and `finePitch`, are derived in `applyResult`, so `rebuildProgress` rebuilds them from server rows. PM's `ax:<course>` store and LevelUp log (§2.8) must sync, merged by union / max as PM states, because SPEC-BADGES L01–L06 read them.
- **A-PM-4 (§2.5).** `LEVEL_WORDS` gains `levelsFamily` ("Levels" / "רמות"). `allAreas` is already in PM v4 ("Every area at Level {n}"), and so is `first` ("First steps").
- **A-PM-5 (§9.3).** "The badge shelf" in the render set = `BadgeShelf`, `BadgeCard` and the records strip.
- **A-PM-6 (§6.12 ids).** Badge ids are SPEC-BADGES's: `L01:<course>:<area>` (First steps), `L02:<course>:<area>:<n>`, `L03:<course>:<n>`. They replace the placeholder `level:<course>:<area>:<n>` / `courselevel:<course>:<n>`.
- **A-PM-7 (D5 / §6.12 point 3).** "First skill" badge = SPEC-BADGES L01 "First steps", hidden. It gets a badge card when it is the session's chosen card, or a name in that card's "Also" line (SPEC-BADGES §6.2); otherwise the PM §6.9 SessionEnd line carries it.
- **A-PM-8 (§8.1 rankBadges row).** PM's deletion of `techniqueOf` stands. SPEC-BADGES does not use it: its item views parse `ItemState` themselves (SPEC-BADGES §1.1). `repertoireOf` (rankBadges.ts:16) moves to repertoire.ts before rankBadges.ts is deleted; SPEC-BADGES F13 / R01 / R02 read it there.

---

## 14. Owner questions

P1–P14 are decided. §3A.5's routing correction is reported to the owner by the coordinator; it is not a question.

v6's Q1 (the one-year figure) is closed by the main session as a measurement-integrity choice: option (b), the 4-rounds-per-365-days cap, plus (c), the `n_eff` cap, because (b) alone left 360-day cells above 10 % (§3.3).

---

## Appendix S. Scans and the classified inventory (re-run on HEAD 25776371)

### S.0 Scan definitions

**A rough literal scanner, used for the baseline.** The guards use the AST.
- **Strings:** `'…'`, `"…"` and `` `…` `` on one line. Lines starting with `//`, `*` or `/*` are skipped. `${…}` is stripped. Id-like strings are skipped by a **case-sensitive** filter (`^[a-z0-9:_./~-]+$` or hyphenated lowercase class lists), so a bare `'Level'` / `'Levels'` (capitalised: display text) is **kept**, while a bare lowercase `'level'` (an object key or id) is skipped (R1).
- **The in-app changelog** (`CHANGELOG.slice(0, 4)` of version.ts) is scanned too (m15).
- **Files:** `src/**/*.{ts,tsx}`, excluding `measure/sim`, `version.ts`, `dev/` and galleries.

| Scan | Pattern | Raw hits → after filters |
|---|---|---|
| S.1 level words | EN `/\blevels?\b/i`; HE `(?<![א-ת])[ובכלמש]?ה?רמ(ה\|ות\|ת\|תכם\|תך)(?![א-ת])` | 658 → 505 strings → **358 lines in 121 files** in v3; **v4: 368 lines in 124 files** (ST 197, LW 75, DF 4, OT 37, RT 22, AL 32 = 367 classified; v4's "DF 5" was a miscount, m3); **v5: AL 35** (+ the 3 lift lines, R6), after removing 14 tokenizer artefacts (strings inside JSDoc type comments and code expressions inside templates: Drills.tsx:1082, :1386, :1566; PracticeKeys.tsx:282; ImprovStudio.tsx:170; Charts.tsx:97, :237; DrillTake.tsx:784; Compete.tsx:79; scaleMatrix.ts:84; TranscribeCoach.tsx:144; topicsJazz.ts:44; topicsHarmony2.ts:381; topicsWritten.ts:844) |
| S.1 bare words (v4) | a bare `'Level'` / `'Levels'` string (case-sensitive) | 28 lines; 18 were already in S.1 through a twin on the line; **10 added** (Flight.tsx:190, LickTrainer.tsx:74, PeakHunter.tsx:61, Drills.tsx:211, ImprovRules.tsx:14, ReharmSpot.tsx:59, TranscribeRace.tsx:48, TranscribeCoach.tsx:28, strings.ts:417, TeacherLoop.tsx:46). Mixer.tsx:13 moves to OT |
| S.3 stage / round / step (v4) | EN `/\bstages?\b/i`, `/\b(rounds?\|steps?)\s*(\d\|of\b\|\{)/i`, bare `'Round'`; HE `[ובכלמשה]{0,3}שלב(ים\|י)?\s*(\d\|מתוך\|של)(?![א-ת])`, `[ובכלמשה]{0,3}סבב` | stage 13, step 23, round 150 (mostly SVG `strokeLinecap="round"` and the word "round" in prose), he stage 28, he סבב 104 (the jazz chorus). Classified in S.3 |
| S.2 pp–ff (v5, R3) | `/\b(at\|from\|to\|until\|past\|in\|on)\s+(pp\|p\|mp\|mf\|f\|ff)\b/` and `/[בלמ]\s?־\s?(pp\|p\|mp\|mf\|f\|ff)\b/` in strings | 69 raw → **7 stage lines** (gameTiers.ts:434 en + he, ChangesCrossword.tsx:22, :48, HearPlay.tsx:136, BhInTime.tsx:41, :72; §8.9); the rest are pitch names ("to F") and the real dynamics lessons (AL, m10) |
| S.4 catalogue Level word (v5, R4) | the locale's Level word in a value whose en key has no level word; de "Stufe" for an en "level" | App. S.4 |
| S.2 other words | grade (`\bgrades?\b`, כיתה N, diploma), metal, master, rank, band (whole-string), rating, degree (ui / i18n / badges only), almost (whole-string) | grade 50, metal 146, master 88, rank 79, band 62, rating 105, degree 50, almost 154 lines |

### S.1 Level words, classified

Classes: **ST** → Stage / Round; **LW** → `LEVEL_WORDS`; **DF** → difficulty; **OT** → other word; **RT** → deleted with its feature; **AL** → allowed.

**ST (197 lines)**
- `content/mini/bassNiche.ts`: 64
- `content/mini/bassNiche2.ts`: 75
- `content/mini/cadenceCharts.ts`: 40, 44
- `content/mini/drumsCore.ts`: 317, 319, 395, 423, 448
- `content/mini/drumsMore.ts`: 36
- `content/mini/familyBass.ts`: 43, 52, 74, 91, 157, 164, 205, 223, 289
- `content/mini/familyKeysGuitar.ts`: 136, 286
- `content/mini/firstSteps.ts`: 82
- `content/mini/firstStepsMore.ts`: 169, 177, 284
- `content/mini/guitar.ts`: 27
- `content/mini/harris2.ts`: 310
- `content/mini/instrument.ts`: 738
- `content/mini/instrumentCore.ts`: 221, 289
- `content/mini/jazz.ts`: 649, 783, 831, 1265, 1298
- `content/mini/licks.ts`: 60
- `content/mini/path.ts`: 1095, 1178
- `content/mini/progGames.ts`: 108
- `content/mini/reharmColor.ts`: 96, 473, 582
- `content/mini/rhythm.ts`: 725
- `content/mini/soloRules.ts`: 115, 141
- `content/mini/theoryEar.ts`: 485, 744, 1072
- `content/mini/theoryPlay.ts`: 262
- `content/mini/voice.ts`: 77, 163, 253, 428
- `content/mini/voiceCourse.ts`: 50, 77, 149, 174, 190, 219, 267
- `i18n/measureText.ts`: 212 ("The soft-at-speed level": a drill stage, m14)
- **bare strings (v4):** `ui/Flight.tsx`: 190 (→ **Round**), `ui/LickTrainer.tsx`: 74, `ui/PeakHunter.tsx`: 61, `ui/Drills.tsx`: 211, `ui/ImprovRules.tsx`: 14, `ui/ReharmSpot.tsx`: 59, `ui/TranscribeRace.tsx`: 48, `ui/TranscribeCoach.tsx`: 28, `ui/TeacherLoop.tsx`: 46; `i18n/strings.ts`: 417 (→ DF "How hard")
- `content/voiceCourseText.ts`: 10, 11, 38, 41, 42
- `engine/badges.ts`: 810, 842, 860, 873, 909, 934, 941, 1000, 1090
- `engine/drills/coach.ts`: 510, 516 (content start, §6.15)
- `engine/drills/ladder.ts`: 185
- `engine/drumGames.ts`: 411
- `engine/highway.ts`: 83
- `engine/quests.ts`: 70, 71
- `engine/repertoire.ts`: 454
- `engine/socialRound.ts`: 147 (feed level text, §6.13)
- `engine/topicsWritten.ts`: 359
- `game/content.ts`: 251
- `i18n/gamesText.ts`: 5, 6
- `i18n/strings.ts`: 395, 415, 797, 845, 848, 861, 931, 1329, 1349, 1351, 1731, 1779, 1782, 1795, 1865
- `partner/Depth.tsx`: 197, 236, 260
- `ui/Arcade.tsx`: 763, 823, 831
- `ui/BhInTime.tsx`: 43, 65, 74, 96
- `ui/CaseShell.tsx`: 73
- `ui/Charts.tsx`: 170, 171
- `ui/CommandPalette.tsx`: 67
- `ui/Community.tsx`: 449
- `ui/CompCaller.tsx`: 56, 78
- `ui/Drills.tsx`: 225, 1149, 1387, 1432, 3100
- `ui/Flight.tsx`: 192
- `ui/GameBoard.tsx`: 21, 25
- `ui/Games.tsx`: 47, 48
- `ui/GrooveOff.tsx`: 29, 30
- `ui/GrooveTrainer.tsx`: 22, 23
- `ui/Highway.tsx`: 162, 172, 183, 185
- `ui/ImprovLevelPage.tsx`: 57
- `ui/ImprovRules.tsx`: 15
- `ui/ImprovStudio.tsx`: 59, 477, 716
- `ui/KitRead.tsx`: 40
- `ui/LickShare.tsx`: 53
- `ui/MelodyPuzzle.tsx`: 61, 91
- `ui/Path.tsx`: 52, 97
- `ui/Plans.tsx`: 18
- `ui/PracticeKeys.tsx`: 406, 433
- `ui/ReharmSpot.tsx`: 90
- `ui/RunCatcher.tsx`: 51
- `ui/Rush.tsx`: 79, 95, 102, 106
- `ui/SettingsScreen.tsx`: 1493
- `ui/SingInterval.tsx`: 42
- `ui/SkillMap.tsx`: 83, 89, 92, 93
- `ui/Stats.tsx`: 160, 191, 192
- `ui/TeacherLoop.tsx`: 45, 56, 57
- `ui/TierChips.tsx`: 14, 15, 17
- `ui/Tools.tsx`: 104
- `ui/TranscribeRace.tsx`: 77
- `ui/VoiceLevelTest.tsx`: 26, 27
- `ui/VoicingSprint.tsx`: 31, 45
- `ui/WhichBrother.tsx`: 219
- `ui/Workout.tsx`: 64, 147
- `ui/encore/Challenge.tsx`: 450, 715, 805, 863, 1133
- `ui/studio/shareCard.tsx`: 81

**LW (75 lines in 26 files)**
- `content/mini/voice.ts`: 677
- `content/openers.ts`: 510, 515, 516
- `content/voiceCourseText.ts`: 61
- `engine/drills/coachPhrases.ts`: 45 (becomes a content-start phrase, §6.15)
- `engine/path.ts`: 1124
- `engine/pathNames.ts`: 238
- `game/content.ts`: 238
- `i18n/recordingsText.ts`: 23, 107
- `i18n/strings.ts`: 148, 186, 391, 473, 474, 546, 547, 555, 556, 573, 590, 879, 880, 1082, 1120, 1325, 1407, 1408, 1480, 1481, 1489, 1490, 1507, 1524, 1813, 1814
- `i18n/studioText.ts`: 21, 48
- `storage/resume.ts`: 79, 96
- `ui/App.tsx`: 3897
- `ui/CommandPalette.tsx`: 42
- `ui/Compare.tsx`: 54, 68 (68: the copy becomes "No friends yet." only)
- `ui/CourseLevels.tsx`: 28
- `ui/CourseStart.tsx`: 42, 437, 604, 623, 628
- `ui/Drills.tsx`: 222, 236, 2593, 3211, 3224
- `ui/DrumViews.tsx`: 660, 673
- `ui/ExtraCharts.tsx`: 167
- `ui/Friends.tsx`: 352, 357
- `ui/Onboarding.tsx`: 34, 49, 58, 73
- `ui/Path.tsx`: 62, 107, 573
- `ui/PracticeKeys.tsx`: 145, 211, 333
- `ui/SettingsScreen.tsx`: 149
- `ui/Stats.tsx`: 145
- `ui/VoiceLevelTest.tsx`: 17, 34

**DF (4 lines in 3 files)**
- `content/mini/firstStepsMore.ts`: 173
- `content/mini/voice.ts`: 948
- `i18n/strings.ts`: 611, 1545

**OT (37 lines)**
- **loudness, one class everywhere (m14):** `content/mini/drumsCore.ts`: 126, 136; `content/mini/instrumentCore.ts`: 424, 425; `content/mini/familyKeysGuitar.ts`: 60; `content/mini/voice.ts`: 755; `ui/SettingsScreen.tsx`: 1138 → "loudness" / "עוצמה"
- `ui/Mixer.tsx`: 13 ("Volume" / "עוצמה")
- `content/mini/skills.ts`: 108 ("which layer of the beat" / "באיזו שכבה של הפעמה")
- `content/mini/symmetry.ts`: 94 ("one layer up" / "שכבה אחת למעלה")
- `engine/drills/bassNiche.ts`: 77, 78 ("סטנדרט ג׳אז / פרוג")
- `engine/drills/generate.ts`: 6509, 6510 ("One dynamic" / "עוצמה אחת")
- `engine/gameBadges.ts`: 31 ("Two Dynamics")
- `i18n/measureText.ts`: 45, 47, 49, 50, 51, 125, 126, 209, 210, 213, 214 (loudness: "Loudness held", "No step between the loudnesses", "the loudness asks"; he "עוצמה" forms)
- `i18n/strings.ts`: 773, 774, 819, 1707, 1708, 1753 (§8.3)
- `ui/App.tsx`: 4564 (§8.7 recal copy)
- `ui/Classes.tsx`: 500 ("קפדנות")
- `ui/SettingsScreen.tsx`: 1455 ("Privacy" / "פרטיות")
- `ui/SoundQuality.tsx`: 229, 285 ("Quality setting" / "הגדרת איכות", "לכל הגדרה")

**RT (22 lines in 8 files)**
- `engine/achievements.ts`: 102, 104
- `engine/badges.ts`: 36, 296
- `i18n/strings.ts`: 20, 21, 955, 956, 1359, 1384
- `ui/Community.tsx`: 163
- `ui/Compare.tsx`: 41, 55, 67
- `ui/PracticeDiary.tsx`: 103
- `ui/ProgressOverTime.tsx`: 397
- `ui/Stats.tsx`: 97, 185, 187, 381, 383, 397

**AL (35 lines in v5)**, each with its reason (matched by text in G7 and G3):

| Lines | Reason |
|---|---|
| `content/glossary.ts`: 969 | audio level |
| `content/mini/basics.ts`: 160 | "level" = flat (contour) |
| `content/mini/familyBass.ts`: 294 | "הרמה" = lift |
| `content/mini/familyBass.ts`: 318 | the bow's string level |
| `content/mini/firstSteps.ts`: 46, 48, 55, 79, 180 | posture |
| `content/mini/firstStepsMore.ts`: 242 | lift |
| `content/mini/path.ts`: 1163 | lift |
| `content/mini/soloPiano.ts`: 199 | lift |
| `content/mini/sound.ts`: 39, 85, 126, 127, 150, 155 | audio |
| `content/mini/voice.ts`: 295, 296 | posture |
| `content/voiceCourseText.ts`: 149 | lift |
| `engine/badges.ts`: 658 | lift |
| `engine/drills/drumAnalyze.ts`: 639 | mic level |
| `engine/drills/keyMoveDrills.ts`: 76; `engine/keyMoves.ts`: 205 | pop lift |
| **v5 (R6):** `content/mini/keyMoves.ts`: 20; `content/mini/skills.ts`: 215 ("ההרמה הלידית"); `engine/drills/keyMoveDrills.ts`: 382 ("וההרמה הפופית") | lift |
| `engine/drills/pedal.ts`: 58 | pedal lift |
| `engine/topicsHarris2.ts`: 173 | raising a note |
| `engine/verifiedContent.ts`: 212 | a source note |
| `i18n/measureText.ts`: 80 | hand position |
| `i18n/strings.ts`: 780 | drone audio level |
| `ui/Diagnostics.tsx`: 277 | input level |
| `ui/SettingsScreen.tsx`: 754 | mixer (audio) level |

### S.3 Stage, Round and Step words, classified (v5; R5, R6)

| Hits | Class | Target |
|---|---|---|
| ui/StageStrip.tsx:32, :36 (practice-stage strip aria and count); engine/drills/coachPhrases.ts:64 ("Next stage."); ui/Drills.tsx:2505 (session step counter); engine/topicsProgGames.ts:211–214 ("Step 1: …") | Counter | `count` / noun-less (R5) |
| ui/ItemHead.tsx:157 ("Unit {n} · step {n}" / "יחידה · צעד"); ui/Workout.tsx:39, :64, :123 ("steps of Unit"); ui/CourseStart.tsx:436 ("The next step of the course"); engine/badges.ts:1122 ("every step of a path unit") | Step (path) | `unitStep`; he צעד; the un-numbered ones keep their text |
| ui/NameTune.tsx:17, :19; ui/TuneUp.tsx:20, :22; ui/PeakHunter.tsx:66, :69, :76; ui/PolyLock.tsx:27, :35; ui/DrumGame.tsx:28, :29; ui/GrooveOff.tsx:38, :39; ui/ImprovStudio.tsx:68; ui/NameGroove.tsx:23; ui/Rush.tsx:117; i18n/gamesText.ts:22; i18n/strings.ts:60; content/mini/voice.ts:861 ("+1 each round") | Round | `roundOf` / `roundLabel`; he סיבוב |
| **v5 (R6):** game/content.ts:537–649 (36 en + 36 he quick-game prompts "Round {n}. …" / "סיבוב {n}. …"); game/narration.ts:52; ui/BeginnerShell.tsx:84; ui/GuideToneRunner.tsx:49; the he twins ui/PeakHunter.tsx:100, ui/NameTune.tsx:38, ui/TuneUp.tsx:50 | Round | `round` / `roundOf`; he סיבוב |
| the ST lines of S.1 that say "level" for material; i18n/measureText.ts:212 | Stage | `stageOf` / `stageLabel`; he שלב |
| content/mini/familyBass.ts:52 ("השלב של…"), :205 ("הוא שלב של סבולת", prose: a stage of endurance) | AL | allowed **by text** (R6; "kept" is not a class) |
| theory "step" (a scale or melodic step): engine/theoryCore.ts:98, :134, :199, :318; content/mini/path.ts:784, :1264; engine/theoryEar.ts:955; engine/instrumentCore.ts:57; engine/jazzEar.ts:291; engine/verifiedContent.ts:148; engine/drills/soulStyles.ts:319 ("the bass steps 4–♯4–5"); he צעד in scale prose ("צעד בסולם", "צעדים וקפיצות", glossary "הצעד הקטן") | AL | allowed by text; the Step pattern needs a digit, so most never match (R5) |
| engine/rush.ts:242 ("a half step ${…} the root") | — | not a hit with the "⟨x⟩" placeholder (R6) |
| engine/drills/bass.ts:2893–2895, :3141–3143, :3162; engine/drills/upright.ts:25 ("שלבים 1–3" = grades) | renamed | "(≈ RSL 1–3)" / "(≈ ABRSM 1–3)" (§8.10) |
| content/mini/stageC.ts:24 ("מעבר לשלב 8") | renamed | §8.10 |
| content/mini/{instrument,path,sound,written}.ts prose "stage" (a stage in performance or in learning); content/heads.ts:78 "Long Way Round" (a tune title); SVG and CSS "round" (BadgeArt, Glyph, Logo, Splash, Paper, OverTimeCharts, ToniPaper …); he "סבב" = a chorus (bassNiche.ts, bassNiche2.ts, familyBass.ts:231, gig.ts …) | AL | allowed by text (G7 scans only number patterns for these words) |
| **Hebrew סבב (v6, R4), classified by sense (103 lines outside version.ts: 17 Round, 5 rotation, 1 canon, 80 chorus):** **Round** → סיבוב: i18n/gamesText.ts:15, :22; engine/rudimentRush.ts:227; ui/Arcade.tsx:648; ui/BhInTime.tsx:77, :96; ui/DrumGame.tsx:28, :29, :36, :42; ui/GrooveOff.tsx:38, :39; ui/ImprovStudio.tsx:75, :76, :80; ui/Community.tsx:564. **Rotation** → מחזור: ui/ImprovStudio.tsx:71; engine/aiTilt.ts:104; engine/badges.ts:1166; engine/drills/dimColours.ts:212, :296. **Chorus** (AL by text): content/mini/bassNiche.ts:21, :37, :41, :64, :120; bassNiche2.ts:16, :35, :62; familyBass.ts:231; gig.ts:143, :158, :184, :190; reharmColor.ts:604; stageC.ts:130; content/references.ts:80; engine/badges.ts:648; courseStart.ts:325, :578–605 (12 lines); drills/bass.ts:1574, :2800, :2916, :2921; bassEar.ts:52, :59, :341; bassNiche.ts:347, :360, :814, :824, :952, :1125, :1135, :1148, :1218, :1219; bassNiche2.ts:63, :505; drumTop.ts:104, :105, :762, :769, :772; gigDrills.ts:359, :444; guitarAnalyze.ts:1205 ("from the first chorus to the last"); headDrills.ts:377, :378, :1104, :1161; improvCoach.ts:38, :67; improvRules.ts:67, :68, :70, :107, :108, :116, :222, :224, :245, :249; ruleCards.ts:515, :1032, :1115; tasteLessons.ts:113; topicsHarmony2.ts:724; ui/Charts.tsx:769; ui/CourseStart.tsx:704; ui/Drills.tsx:1393. **Canon** (AL): content/mini/written.ts:113 "שיר סבב". **Not rendered:** version.ts (11 lines, all below the first 4 changelog entries) | Round / rotation / AL | סיבוב; מחזור; kept by text |
| engine/diagnose/index.ts:68; engine/drills/keyCoach.ts:1439; ui/Drills.tsx:2421, :2424; ui/avatarSet.ts:135 | id / not progress | skipped |

### S.4 The Level word in the catalogues where the en has none (v5; R4)

Scan (v6, with the inflected patterns of G9.1): each catalogue value matching the locale's Level pattern (fr `niveaux?`, es `nivel(es)?`, pt `n[íi]ve(l|is)`, it `livell[oi]`, ja レベル, ko 레벨, zh 等级 / 级别 / 水平), whose en key has no "level" / "levels" in any case. Classified by the en key (G9.6). Under D8, zh's Level word becomes the Latin "Level", so the zh hits are re-translated by class too.

| Locale | Hits | skill | grade | stage | degree | difficulty | loudness | other |
|---|---|---|---|---|---|---|---|---|
| fr | 41 | 7 | 18 | 13 | 1 | 1 | — | 1 |
| es | 24 | 4 | 2 | 16 | 1 | 1 | — | — |
| pt | **49** (v5: 41; the 8 more are plural-only values such as "Níveis 2–3", "quatro níveis") | 1 | 17 | 28 | 1 | 1 | — | 1 |
| it | 40 (unchanged with plurals: the en side of every "livelli" value without "livello" has "levels") | 4 | 6 | 20 | 1 | 1 | 1 | 7 (mostly "layers" → livelli: OT) |
| ja | 4 | 3 | — | 1 | — | — | — | — |
| ko | 0 | — | — | — | — | — | — | — |
| zh | 23 | 2 | 4 | 12 | 1 | — | 1 | 3 (incl. 水平线 = the staff's horizontal line) |
| **de** | **236** (and 0 values with "Level" for an en key with no level) | values with "Stufe" for an en key with "level": all re-translated (Level / Etappe / the D7 difficulty word), since "Stufe" is now the Degree word only |

**Sense purity (G9.3) on values whose en has "level(s)":** fr 328, es 328, pt 324, it 328, ja 298, ko 284, zh 277 values are checked with the inflected patterns; pt has 97 and it 96 values with only the plural ("níveis" / "livelli"), which v5's singular match missed (R5.1). Each count is recomputed by G9 at build; the numbers here are informational. **The reviewer's pt 66** counted en keys with a capital "Level" as level-free; this scan matches the en word in any case.

Samples: "Your rating in each skill…" → fr "Ton niveau" (skill → `LEVEL_WORDS`); "Your ear's degree" → zh "你的耳朵等级" (degree → 级); "Solid. Let's turn it up a notch." → pt "nível", it "livello" (other → a non-level phrase); "Ratings next to names…" → it "Livelli" (rating → retired with Elo). **Each class is a translation task for phase 0's extract; every non-en / he term goes to native review (D8).**

### S.2 Other words: raw scan lines and rules

**Grade (50 lines).**

| Lines | Rule |
|---|---|
| audit7.ts:60; firstStepsMore.ts:79, :191; scaleWork.ts:143; stageC.ts:24, :198; time2.ts:269; voice.ts:433, :641, :804; drumGames.ts:415; TeacherLoop.tsx:48; custom.ts:550, :1080 | verb or board uses: allowed. stageC.ts:24 is renamed (§8.10) |
| badges.ts:442, :671, :821 | renamed (§6.12) |
| bass.ts:2893–2895, :3141–3143, :3162; bassRiffFeel.ts:72, :143, :148–152; guitarFirst.ts:226, :269, :274–278; upright.ts:25 | renamed (§8.10) |
| tiers.ts:19–26 | deleted |
| socialRound.ts:166; Pieces.tsx:58; encore/bits.tsx:88 | the hint |

**Metal (146 lines).**

| Lines | Rule |
|---|---|
| badges.ts (77 lines: tone keys and titles), gameBadges.ts:75–77, ranks.ts:35–49, socialRound.ts:76, BadgeUnlock.tsx:126–127, Badges.tsx:45–47, achievements.ts:16, Stats.tsx:161 | → pips / I–IV / SPEC-BADGES |
| adaptive.ts:346–348, compete.ts:106, storage/progress.ts:1613–1614, achievements.ts:128, Stats.tsx:207, Arcade.tsx:869, Lesson.tsx:231, game/content.ts:251, strings.ts:154–155, :442, :774, :1088, :1376, :1708 | puzzle medal: keys stay, display → "Solved first try" (§7) |
| game/content.ts:949–1014 | tone `'gold'` → `'amber'` |
| streak.ts:13–14, strings.ts:656, :1590 | the frame colour: allowed |
| strings.ts:796–797, :1730–1731 | achievement hint metal words → I–IV |
| strings.ts:1370 | gems: allowed |
| references.ts:93 | a person: allowed |
| ProgPuzzle.tsx:22–23 | "Yellow" |
| BadgeArt.tsx:1818, :1824, :2020, :2163; paper/art-badge.ts:175 | art keys → `season:top-rush` |
| Workout.tsx:224 | a CSS hue var `--gold` → `--amber` |

**Master (88 lines).**

| Lines | Rule |
|---|---|
| path.ts:91, :1210, :1234, :1971, :1973, :2081; pathMastery.ts:33, :80, :126, :157, :162, :187–188, :200; workout2.ts:186; repLibrary.ts:318; App.tsx:1858, :1863, :3798; openers.ts:1052; Path.tsx:73–75, :118–120, :355, :433, :437, :465, :470, :496, :666, :796; Insights.tsx:54; paper/motion.ts:194; StudioArt.tsx:123, :133 | the `'mastered'` state or copy → §5.2 |
| badges.ts:37, :218, :223, :319, :333, :583, :596, :624, :657, :701, :943, :1038, :1122–1124, :1148; BadgeArt.tsx:1374, :1875; paper/art-badge.ts:170, :201 | → §6.12 / SPEC-BADGES |
| ranks.ts:35–36, :50, :71, :75; BadgeUnlock.tsx:126, :166; elementsText.ts:11 | deleted |
| strings.ts:823, :1477, :1757 | renamed (§8.3) |
| improvRules.ts:146, :227–272 (`masters` group id) | allowed (id) |
| soloPiano.ts:151 ("stride masters"), Encore.tsx:256 ("the great masters") | allowed (people) |
| partner/Depth.tsx:149 | renamed with §5.2 |
| TeacherLoop.tsx:51, :701 | "what you have closed" / §6.14 |
| socialRound.ts:76, :169 | → tones / the hint |

**Rank (79 lines).**

| Lines | Rule |
|---|---|
| socialRound.ts:5, :68, :104, :141; ranks.ts:77; rankBadges.ts:6; badges.ts:29, :1146; gameBadges.ts:11; storage/progress.ts:128; sync.ts:30; App.tsx:2, :150; Arcade.tsx:34, :286–287, :330–360; AreaProgress.tsx:41, :89; BadgeArt.tsx:22; BadgeUnlock.tsx:9, :14, :24–25, :166; Badges.tsx:18, :34, :40, :67, :93; Compare.tsx:16, :341, :347; Path.tsx:76; ProgressOverTime.tsx:397; StudioArt.tsx:7, :105 | deleted with ranks |
| strings.ts:30, :936, :1076, :1079, :1098, :1310, :1326, :1385, :1533, :1559, :1686; studioText.ts:42; mySong.ts:101; voice.ts:348; Community.tsx:163; SettingsScreen.tsx:1493; Encore.tsx:1124, :1444–1463; Challenge.tsx:657, :764 | renamed (§8.3, §8.10) |
| Compete.tsx:60; Friends.tsx:217, :366; Games.tsx:676; Online.tsx:226; Tournament.tsx:188, :502; Intake.tsx:31–32, :210, :554–572; StyleChips.tsx:22 | CSS classes or ids (`rank` = a place number or an Intake step): allowed, not strings shown |

**Band (62 lines).**

| Lines | Rule |
|---|---|
| openers.ts:523, :543, :1024; strings.ts:1304; App.tsx:4380; Drills.tsx:2619; MelodyPuzzle.tsx:65; RoadMap.tsx:56 | "Start": allowed |
| SettingsScreen.tsx:1479; generate.ts:698, :6101, :6409, :6605–6647; repertoire.ts:29; courseStart.ts:282–305; keyLicks.ts:204; keys12.ts:39; tierBounds.ts:73; tonality.ts:19; types.ts:11; topicsSkills.ts:56; analysis/model.ts:481, :491; basics.ts:151 | "Advanced" titles or ids: allowed |
| Trends.tsx:22; topicsStageC.ts:247 | "steady": allowed |
| rating.ts:232–237, :359; path.ts:114, :286, :783; Path.tsx:50, :95, :130; strings.ts:163, :1097; badges.ts:218–222, :349; courseSections.ts:26 | deleted / renamed |
| strings.ts:425, :1359 | `aidsHint` renamed |

**Rating (105 lines).** Plus the two Ear Index texts round 3 found (App.tsx:4332; engine/analysis/profile.ts:209), now in §6.18. The rest are mostly keys and ids (`rating` object fields in code strings, the server column name in cloud/*). The display sites are those in §8.3 and §8.8. G2-g checks text contexts only.

**Degree (50 lines).** See G2-e's allowance list. The non-degree sites are Arcade.tsx:287, AreaProgress.tsx:89, BadgeUnlock.tsx:24–25, :166, Community.tsx:163, CourseLevels.tsx:28, Friends.tsx:352, :357, SettingsScreen.tsx:1493, Stats.tsx:381, :383, :397, Encore.tsx:1463, encore/bits.tsx:88, badges.ts:206, :885, all renamed or deleted.

**Almost (154 lines).** Whole-string "almost" / "כמעט". These are item-status ids (itemStatus.ts, statusLadder.ts, snapshot.ts, progressSeries.ts, stretch.ts, ProgressOverTime.tsx, PracticeKeys.tsx) → `'near'`; take-verdict ids and labels (diagnose/*, analysers, Drills.tsx:3183, :3196, :3312, :3424, TakeReview.tsx:33) → kept; and prose. G2-h checks item-status contexts only.
