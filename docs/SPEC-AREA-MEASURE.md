# SPEC — One measure for every skill-map area (v1.6, 2026-12-21)
Doc status: canonical — draft 1 accepted by the owner 2026-12-09 with the session rule; v1.1 freshness decay (§1.2), v1.2 per-learner memory (§1.3), v1.3 red-team round 2 fixes (§0.3), 2 owner questions open (2026-12-09)
Version: v1.6 (v1.6, 2026-12-21: owner decision on the round retry, §2.5: a growing wait of 2, 3, then 4 sessions, and a clean round take kept only once played clean in practice since the round. v1.5, 2026-12-20: owner decision on the promotion round, §2.4 and §2.5 notes: an exam, cold + random, the same session once ready, folded into the next session when too few cold items; a fixed retry wait; the retry tests only the failed items. v1.4, 2026-12-14: the piano-depth amendments to §3.6–§3.8, last section. v1 = draft 1, accepted with the session rule: measurement counts sessions ≥ 2 h apart, never calendar days; days matter only for the streak. v1.1, owner request 2026-12-09: a re-read, re-heard or re-played item counts partly by freshness w = 1 − R(elapsed gap), §1.2; owner answered Q-F1–Q-F3 the same day. v1.2: Q-F1 yes (count from the release); Q-F2 and Q-F3 replaced by a learned per-learner memory model, §1.3; owner questions Q-M1, Q-M2 in §8. v1.3: red-team round 2, the coordinator's decisions applied, §0.3). Model: docs/SPEC-REPERTOIRE-READING.md v1 (REP), whose engine this spec extends to every area.

**Scope.** Every skill-map area in every course that is not yet specified to REP's standard: Technique and the
drill-content areas (Harmony & voicings, Comping, Solo piano, Chord-melody, Lines & harmony, Coordination, Grooves,
Fills & form), Time, Touch, Improvisation, By ear, the 7 Voice areas, the Ear rounds, and the Sight-reading and
Repertoire fixes. When accepted it supersedes SPEC-SKILL-MAP v7 (SM) §4.3–§4.6 and §5.1–§5.3 where they differ, SPEC-VOICE-2
(V2) §4.3's pass rule, REP §3.4 / §4.2's retry line, and PM §3.2 condition 4 / §3.3 "Retries" only in the counting unit
of the wait (§2.5). Nothing here changes a level id, item id, axis id or library id.

Evidence grades as in REP: **[V]** checked this session (code or spec read), **[J]** my design judgement, tunable,
calibrated in §7.3. Code citations are at HEAD `5539b76c4`.

---

## 0. Summary

### 0.1 The key decisions

| # | Decision | § |
|---|---|---|
| D0 | **Sessions, not days** (owner 2026-12-09): every "on N days" in measurement becomes "in N sessions ≥ 2 h apart" (`COLD_GAP_H` = 2). Calendar time stays only for the streak and for the forgetting triggers (60-day refresh, Repertoire's 8 weeks / R < 0.7) | §1, §1.1 |
| D1 | **One evidence model.** Every area is ranked from sticky pass records `{exerciseId, tier, key, at, src}` of one of five kinds: *drill pass* (the owner's pass rule), *cell pass* (Time and Touch cells), *fresh pass* (first-contact attempts: By ear, Sight-reading, unseen improvisation), *piece pass* (REP), *quiz readiness* (Ear trials). The kind decides how a record is earned, never how it is ranked | §2.1 |
| D2 | **One rank function.** `axisRankStageA` with a named-conditions list (`band`, `character`, `transfer`, `subArea`) is the only code that turns records into a ready tier, for every area including Voice and each Technique sub-area. Ear keeps its readiness test (a statistical test on quiz trials) as its *ready* source | §2.2 |
| D3 | **One level structure: ready → promotion round → level**, through `promote()` (promotion.ts) in every area of every course, Ear included. Only the round *content* differs, chosen from a registry of four round kinds; Repertoire has none (owner 2026-12-18) | §2.4, §4 |
| D4 | **One retry rule:** after the k-th failed round at (area, tier) the next round counts only after 3·2^(k−1) practice sessions in that area, plus fresh evidence. This is Ear's harness-tested growing cooldown, now counted in sessions everywhere; it replaces the flat 3 days of promotion.ts | §2.5 |
| D5 | **Tiers come only from `contentTierOf`** (instruments), `voiceTierOf` (voice), `EAR_TIER` (Ear), REP §2.4 (pieces) and REP §3.3 (reading). `itemTier` stops being read by any rank (fixes progressView.ts:108, :166) | §3.3 |
| D6 | **Technique ranks like SM says:** nps rungs are exercises (pass at `rungBpm`). ~~each sub-area is ranked on its own, the area takes the 2nd-best sub-area (`techniqueRank`), and its round draws from the two top sub-areas~~ **Superseded by the owner 2026-12-15:** Technique ranks like every area (one tier test over its exercises, D1 requires every gating sub-area, the round is the ordinary cold-takes round); `techniqueRank` / `techniqueCore` / `needSubs` are deleted | §3.3 |
| D7 | **"Clean" has a per-level table** for every take kind (§3.2): timing tightens with the exercise's level (`tierTiming(contentTier)`), notes stay exact on short items, long items allow one recovered slip per 32 written notes | §3.2 |
| D8 | **By ear moves to fresh first-contact attempts**, exactly as Sight-reading did (P0 of REP). A memorised phrase never counts | §3.4 |
| D9 | **Improvisation needs unseen evidence:** `improvLog` is built, unseen block takes become fresh passes, a `transfer` condition requires one from Level 2, and a repeated identical line never counts twice | §3.5 |
| D10 | **Time, Touch and Comping get their missing measures:** `takeLog` with time cells; Touch lens cells, and Touch is `not-measured` on microphone input; the band condition is wired for Comping and Time | §3.6–§3.8 |
| D11 | **Voice gets a round and a per-level pitch-and-timing table**; legacy records keep the shown level but no longer make higher tiers ready | §3.9 |
| D12 | **Fixes:** Sight-reading "clean" = REP §3.4 (spec wins over the drill verdict); untagged pieces fill no character class; PM §2.2's `axisRanks()` is renamed to the real API | §3.11, §3.12, §10 |
| D14 | **Freshness decay (v1.1):** a re-attempt of a seen fingerprint counts w = 1 − R(gap) in `FRESH_PASS`, with R from a power forgetting curve whose half-life grows with exposure sessions, shrinks with length (notes), and grows with chunkability and a clean last take; w < 0.3 counts 0; much-practised items stay near 0 (v1.2: through R∞, §1.3.5); first contacts must carry half the weight; rounds use first contacts only. The gap is elapsed time, never sessions | §1.2 |
| D15 | **Per-learner memory (v1.2):** per learner and mode (`mem:read`, `mem:byear`, `mem:ear`, `mem:blk`), a half-life multiplier k_u = e^θ on §1.2's population curve, from quiet probes (old items re-served at information-optimal log-spaced gaps, scored against matched new items of the same session), a grid posterior shrunk to a pooled prior; credit uses the careful side θ̂ + 1·sd; much-practised items stay near 0 through a permanent-memory term R∞ that grows with exposure sessions; learnerRate's synced book and reset | §1.3 |
| D13 | **One engine across modules too** (owner 2026-12-09): the key session, by topic, the daily workout, licks, Encore, the piece coach, level tests, rounds, My song and games all hand their takes to one function, `creditOf(take)`. Credit depends only on the item, the take and its role, never on the module. A take that trains several skills credits each area through one documented split, with no double counting | §3A |

### 0.2 The audit findings and their fixes (be critical)

| # | Finding (checked this session) [V] | Where | Fix |
|---|---|---|---|
| A1 | Drill areas read `itemTier` (a tempo-derived tier) for exercises and passes, although SM §4.3 forbids it and names `contentTierOf` | progressView.ts:108 (`familyExercises`), :166 (`stageAPasses` resolver) | §3.3: `contentTierOf(levelId, option)`; a test forbids `itemTier` in any rank path |
| A2 | Scale and arpeggio nps rungs are not exercises; `rungBpm` does not exist in the code | SM §4.3; no `rungBpm` in src | §3.3 rung exercises |
| A3 | ~~The 2nd-best sub-area rule is not applied~~ (rule removed, owner 2026-12-15) | axisRank.ts | §3.3 |
| A4 | One clean definition for every level: the `timed` profile needs 100 % of the notes and 0 extra notes everywhere, and the timing limit follows the *player's* tier, not the exercise's | analyze.ts:93; tierBounds.ts:45 | §3.2 per-level table |
| A5 | Drill areas, Time, Touch, Comping, Improvisation and By ear rise with no promotion round; only Repertoire and Reading have one (superseded: Repertoire has none since owner 2026-12-18; see §4) | progressView.ts:174 vs :252, :304 | §2.4 |
| A6 | By ear passes on the plain tempo rule (`itemPass`), so a phrase memorised over 20 takes passes. `ear-fresh` takes are tallied, but their first take is never recorded (ladder.ts:313 stores `t0/c0/b0` for `page-sight` only) | progressView.ts:161–174; ladder.ts:313 | §3.4 |
| A7 | Improvisation: `improvLog`, the unseen block takes and the block tiers of SM §4.6 are not built; the area ranks only from item passes of rule-checked levels, which a memorised line can earn | no `improvLog` in src | §3.5 |
| A8 | Time: no `takeLog`, so no time cells and no current form. Touch: no lens cells; a microphone learner gets a Touch level from mic takes of `control` levels. Comping / Time: `conditions: ['band']` and `route` are never passed, so the band step never applies | progressView.ts:174; no `takeLog` in src; passLog has no `src`/`click`/`lens` tag (types.ts:1239) | §3.6–§3.8 |
| A9 | Voice: no round, one cents band for every level (65 ¢ below rating 1300, 60 ¢ above, vocal.ts:393), and `vocal.passed` refs imported as sticky `legacy` records that count for every tier | voicePasses.ts; ui/voiceLegacy.ts | §3.9 |
| A10 | Ear's round lives in earLevel.ts with a growing cooldown (3·2^(k−1) days, :508) and a 10–30-item SPRT (≈ 3 min, max ≈ 6), while promotion.ts has a flat 3 practice days and ≤ 2-minute rounds | earLevel.ts:508; promotion.ts:16, :61–70 (`ROUND_RETRY_DAYS`) | §2.4, §2.5, §3.10 |
| A11 | Sight-reading "clean" contradicts itself: REP §3.4 says notes ≥ 85 % and ≤ 1 restart; the code stores the drill verdict (`c0 = metrics.verdict === 'clean'`, ladder.ts:313), which needs 100 %. The REP §3.3 excerpt tier and tempo factor are not built | readingRank.ts `firstSight` | §3.11 |
| A12 | An untagged piece counts as class C (`x.cls ?? 'C'`), so two untagged pieces meet the character condition | axisRank.ts:101 | §3.12 |
| A13 | PM §2.1 / §2.2 / A-SM-4 name `axisRanks()`, which does not exist | PM lines 606, 628–629, 2266 | §10 amendment |
| A14 (v1.1) | The Ear review queue replays a missed topic item **from its stored seed**, so the identical stimulus and answer come back, and its answers count as ordinary `EarTrial`s | lesson.ts:2002–2006 (`questionTag`); adaptive.ts:143–146, :206–212 (`questionFromTag`); earWriters.ts `earTrialsOfSession` | §1.2.6: rebuild with a new seed; a kept exact replay is weighted |

### 0.3 Red-team round 2 fixes (v1.3, coordinator's decisions 2026-12-09)

| # | Hole | Fix | § |
|---|---|---|---|
| RT1 | Tiny sessions farm waits and spreads (one take at 08:00, 10:00, 12:00 = 3 sessions in 4 h) | a session counts toward a wait or a spread only when **qualifying** (≥ 3 takes or ≥ 5 active minutes in that area); retries also need ≥ 20 h since the failed round; tiny-session adversary in §7.2. 2 h apart still = cold | §1, §2.5, §7.2 |
| RT2 | M0 would switch itemPass to sessions before the leak fix | one change: the leak fix and the session switch ship together, gated by §7.2's pass-rule gate run on the session version | §6, §9 |
| RT3 | "Cold" forgot the same-item warm-up | cold allows one same-item warm-up at ≤ 85 % (`passCold`, owner Q42; By topic warms at 80 %); `COLD_GAP` 1 h → 2 h listed in §6 | §1, §6 |
| RT4 | Untagged old passLog entries defaulted to MIDI, so a mic pianist kept Touch | `src` inferred from the device's input history, else `unknown`, which never counts for Touch | §3.3, §5 |
| RT5 | Stored session ids break on device merge | no session id is stored anywhere; sessions are derived on read from the merged take times | §1, §5 |
| RT6 | Is w frozen or live? | frozen at take time; pass records sticky once written; `seen.nS` merges as the union of exposure sessions | §1.2.4, §1.3.9 |
| RT7 | A smart sandbagger plays probes at about π, so θ̂ runs to the clamp | θ_c floored at 0 until the population m is fitted; the probe ≈ π sandbagger joins §7.2 (i) | §1.3.3, §7.2 |
| RT8 | By ear: hearings inflated nS | hearings and replays inside the take's own session are part of that one exposure | §1.2.2 |
| RT9 | A failed round at t blocked t − 1 | after a failed round at t, t − 1's round is offered when t − 1 > level and t − 1 is ready | §2.5 |
| RT10 | Offer ceiling after migration | `max(shownHW, rankHW, ready) + 1` | §2.7 |
| RT11 | `contentTierOf` can be undefined and falls back to `itemTier` | an untiered exercise is excluded from rank and listed in an audit list; `am-tiered` asserts the list is empty for counted families; derived tiers only where documented | §3.3 |
| RT12 | The A14 replay fix covered only `choice:` / `topic:` | every replayable tag kind varies on review; `am-ear-replay` iterates every kind `questionTag` emits | §1.2.6 |
| m1–m10 | minors: earKnobs in sessions; `RHO_DAY` → session unit; legacy voice excluded only above shownHW; Technique round wording and `fingers-8`; line novelty by best match after small edits; Touch T6–8 fixed spread; §3A.2 rows (practice log, duets / social, calibration sessions, per-mode levels); A10 line reference; caches; §7.2 (g) Ear target marked a guess | in place |

---

## 1. Exact terms (one meaning each, every area)

| Term | Definition |
|---|---|
| **Take** | One judged attempt at one exercise item, with one verdict from `verdictOf` (analyze.ts): `clean`, `almost` or `not` |
| **Clean** | The verdict `clean` under the take kind's profile and the level row of §3.2. One function decides it; the ladder, the pass rule, the round and the feedback line all read the same verdict |
| **Recovered slip** | A wrong or missing note, or a hesitation under 1 beat, after which the next 2 beats are on time with no restart (REP §2.5.1). Never in the last bar of the item |
| **Stop** | A gap with no onset longer than 1 beat at the take's tempo where the score has no rest or fermata (REP §2.5.1). A stop makes a timed take `not` |
| **Timed take** | A take judged against a click or pulse at a tempo. **Untimed** (rubato stage, wait mode) takes are practice and never write a pass entry: *rubato then tempo* is a practice order, not a pass route |
| **Session** | A practice session in a course is a run of takes in that course. A new session starts after a gap of ≥ `COLD_GAP_H` = 2 hours with no take in that course (a constant, calibrated in §7.3). "In N sessions" always means N sessions ≥ 2 h apart, so a flurry of short logins is one session. **Qualifying session (v1.3):** a session counts toward any wait or spread (the drill pass's 2 sessions, cell passes, `FRESH_PASS`'s 3 sessions, Ear readiness, the retry wait, REP learned) only with **≥ 3 takes or ≥ 5 active minutes in that area** [J]; a shorter one still gives cold takes and credit, it just adds no session to a count. **Sessions are never stored:** `sessionOf(takes, COLD_GAP_H)` derives them on read from the merged take times, so two devices' takes join into one consistent set of sessions |
| **Measuring take** | The first take of an item in a later session, at last time's finishing tempo, right after the declared warm-up (warmUp.ts; owner Q44/Q46) |
| **Cold** | The first take of that exercise in a session, ≥ 2 h (`COLD_GAP_H`) after that exercise's last take, possibly after a declared warm-up on other material at ≤ 85 % of the target, **or after one warm-up take of the same item at ≤ 85 % of the take after it** (`passCold`, `WARM_EXCUSE_SHARE` 0.85, ladder.ts:71–80; owner Q42; By topic warms at 80 %, which qualifies) |
| **Drill pass** (owner's pass rule, in sessions) | Measured items: 2 clean measuring takes at ≥ 95 % of the target tempo in 2 sessions. Unmeasured items: 3 clean takes at ≥ 95 % in ≥ 2 sessions, one cold in a later session than the one where the target was first reached. **One-session passes:** the session's first take clean and cold at ≥ 120 % of the target (margin), or another key of the exercise in its fingering group passed first and that session's cold or measuring take is clean at the full target (retention). `itemPass`, ladder.ts:126; **subject to the pass-rule leak fix** (§7.2) |
| **Cell pass** | Keyless Time or Touch cell: ≥ 3 qualifying takes in ≥ 2 sessions (SM §5.1, §5.2). Same counts as the drill pass, no tempo share (cells are about time and touch, not speed) |
| **Fresh attempt** | A take of a novel item, weighted by **freshness w ∈ [0, 1]** (§1.2). The **first contact** with a key-relative fingerprint (never taken, heard as a demo, listened to or probed; SM §5.3 R3, R5; REP §3.1) counts **w = 1**. A **re-attempt** of that fingerprint counts w = 1 − R(gap), where R is the predicted chance the learner still remembers that item; w < 0.3 counts 0. **v1.2:** R is the learner's own predicted recall at the careful side of its estimate (§1.3), and a much-practised item (≥ 4 exposure sessions, or practised to a pass) has a permanent memory R∞ ≥ 0.75, so it stays at 0. A transposed repeat is the same fingerprint, so it is a re-attempt, never a first contact (v1.1) |
| **Fresh pass** | Per exercise and tier: over the weighted fresh attempts, the posterior P(p ≥ 0.6) ≥ 0.95 with **effective n = Σw ≥ 8** in ≥ 3 sessions, and first contacts carrying at least half the weight (`READING_PASS`, measure/readingPass.ts, renamed `FRESH_PASS` and shared by By ear, Sight-reading and unseen improvisation; weighting by §1.2.4) |
| **Freshness gap** | The elapsed wall-clock time since the fingerprint's **last exposure** (any take, demo, listen, probe or Show me). It measures forgetting, so it is time, never sessions (§1.2.5) |
| **Exercise** | One drill level (+ option or spec group where tiers differ, + nps rung), key-free (SM §4.4). Reading and By ear: one per level under the `read:` / `ear:` prefix. Pieces: `rep:<pieceKey>`. Ear: one topic level |
| **Tier** | The exercise's content level 0–8 (voice 0–7) from the one table of D5 |
| **Ready at t** | The tier test (§2.3 items 1–3) holds at t on the sticky records |
| **Round** | A short cold check at the ready tier, of the area's round kind (§4). Passing makes t the level (and every level below) |
| **Level** | The highest tier whose round passed, or the stored high-water. Never falls (P1). Level 0 needs no round (§2.4) |
| **Retry** | Any round at (area, t) after a failed one there, until a round at ≥ t passes |
| **Refresh** | A round at the current level offered after 60 days without a take in the area; it confirms, never lowers (§2.6) |
| **Not measured** | The area cannot be judged on this input or setup; it shows one line and no number, and is outside the course majority (§2.8) |
| **Credit-down** | A record at tier T also meets "≥ 1 pass at tier t" for every t < T (today Repertoire only; §2.3) |

### 1.1 Why sessions, and why 2 hours (research note)

- The ≥ 24 h retention test is a research convention for letting transient performance effects (fatigue, warm-up,
  short-term memory of the passage) fade before judging learning (Schmidt & Lee, *Motor Learning and Performance*;
  Kantak & Winstein 2012, *Behav. Brain Res.*; Soderstrom & Bjork 2015, *Perspect. Psychol. Sci.*) [V2]. It is not a
  finding that learning needs a night.
- Fatigue effects fade within minutes to hours (a 2015 nap study indexed at NLM) [V2].
- Sleep-linked offline gains are mixed: replications show sleep stabilises more than it enhances, and morning-trained
  performance decayed over 12 h awake and recovered after sleep (PMC4412892) [V2]. So a same-day later session is, if
  anything, a **harder** test, not an inflated one.
- A ≥ 2 h gap removes the main inflation risk (warm-up and short-term memory of the passage) [J].
- **Forgetting triggers stay in calendar time** (the 60-day refresh, Repertoire's 8 weeks / R < 0.7): they model decay
  with elapsed time, which sessions do not measure.
- Calibration: §7.3 compares cold takes after a 2–4 h gap with cold takes after ≥ 12 h on the owner's two accounts.

### 1.2 Freshness decay (re-reads count partly) (v1.1, owner request 2026-12-09)

**The request.** "Fresh only" is too binary. An excerpt read again after some days is partly fresh again, because the
memory of it fades. A re-read earns reading credit gradually: by how long ago it was last seen, how long it is, and how
complex it is. The same goes for By ear, unseen improvisation and the Ear course. Every number must rest on research or
on our own data, so that memory is never credited as skill.

#### 1.2.1 What the research says (and where it is thin)

Grades: **[S]** a source supports the direction; **[S−]** only an analogy or indirect evidence; **[J]** my judgement,
calibrated by §1.2.7. Quotes are kept to one short phrase per source.

| # | Finding | Source | What it means for us |
|---|---|---|---|
| F1 | After **two hearings** of unfamiliar melodies, listeners still recognised them at 10 min, 1 day and 1 week: "there was no forgetting over the course of a week". Changing the key hurt recognition at 10 min and 1 day, **not** after a week | Schellenberg & Habashi 2015, *Memory & Cognition* 43, 1021–1031, https://sites.utm.utoronto.ca/sites/sites.utm.utoronto.ca.glenn_website/files/download/SchellenbergHabachi2015.pdf | **[S]** Melody memory lasts **weeks, not days**. A week-old by-ear phrase is still known. The key-relative fingerprint is right: a transposition is no fresher than the original |
| F2 | Recognition of novel melodies did not fall with the number of melodies heard in between, up to 195 | Herff, Olsen & Dean 2018, *QJEP*, https://researchers.mq.edu.au/en/publications/resilient-memory-for-melodies-the-number-of-intervening-melodies-/ | **[S]** Lots of other practice in between does not wash an item out. Only time can be used as the forgetting variable, never "items since" |
| F3 | Melodies with rarer motives were better recognised: "Rarer motives relative to the testset predicted hits" | Müllensiefen & Halpern 2014, https://research.gold.ac.uk/id/eprint/10838 | **[S]** Distinctive (more "complex") material is **more** memorable, not less. So complexity must **not** buy freshness for heard material |
| F4 | Musicians recalled well-structured melodies from notation better than poorly structured or random ones; the musicians' advantage shrank as structure fell (musical grouping) | Halpern & Bower 1982, *Am. J. Psychol.* 95, 31–50, https://digitalcommons.bucknell.edu/fac_journ/334 | **[S]** Predictable, chunkable material (tonal, sequences, repeated motifs) is remembered better: it **lengthens** the half-life |
| F5 | In tonal working memory the **number of notes**, not their duration, set performance, for musicians and non-musicians | Ding et al. 2018, *PLoS ONE*, https://pmc.ncbi.nlm.nih.gov/articles/PMC6084024 | **[S−]** (working memory, not long-term) Length should be counted in **notes**, not bars or seconds. A long excerpt's exact notes exceed what is kept |
| F6 | Musicians lost more on contemporary than on classical scores when sight-reading; prior knowledge helped more with tonal music | Perra et al. 2024, https://lead.ube.fr/wp-content/uploads/2024/07/Perra_et_al._2024.pdf | **[S−]** Tonal predictability helps reading itself, which agrees with F4 |
| F7 | Mistakes at sight and mistakes in a later memorised performance of the same piece were not correlated (11 pianists, 20 min practice) | Aiba & Matsui 2016, *Front. Psychol.*, https://www.frontiersin.org/articles/10.3389/fpsyg.2016.00645/full | **[S−]** Reading skill and memory for a score are different abilities. That is why memory must not count as reading |
| F8 | Expert sight-reading is predicted by accumulated accompanying and repertoire size; when tasks get hard, psychomotor and processing speed take over | Lehmann & Ericsson 1996, *Psychomusicology* 15 (via F7's review); Kopiez & Lee 2006, *Music Educ. Res.*, https://edisciplinas.usp.br/pluginfile.php/5556036/mod_resource/content/0/Artigo-KopiezLee-DynamicModelSightReading-2006.pdf | **[S]** Reading improves with the **amount of new material** read. Rereading is practice, not the thing measured |
| F9 | Sight-reading training studies (92 studies in one meta-analysis; a 100-pianist trial of accompanying, rhythm and style training) measure gains on **new** test material | Mishra 2014, *Psychol. Music* 42, https://profiles.umsl.edu/en/publications/improving-sightreading-accuracy-a-meta-analysis/; Zhukov 2014/2016, https://journals.sagepub.com/doi/10.1177/0305735614550229 | **[S]** The field's convention is the same as ours: test on unseen music. **No study measures how fast the re-read advantage of one excerpt fades.** That curve has to come from our data (§1.2.7) |
| F10 | Perceptual priming from pictures seen for 1–3 s was still present **17 years** later, with no conscious memory | Mitchell 2006, *Psychol. Sci.* 17, 925–929, https://digitalcommons.kennesaw.edu/facpubs/1818 | **[S−]** Some familiarity never fully goes away. The curve must have a **fat tail**: a re-read never becomes fully fresh |
| F11 | Forgetting follows a **power** function of time better than an exponential (also re-checked in Ebbinghaus's savings data); a modern replication of Ebbinghaus found the same shape | Wixted & Ebbesen 1991, *Psychol. Sci.* 2, https://www.psychologicalscience.org/journals/psychological-science/j.1467-9280.1991.tb00175.x/; Murre & Dros 2015, *PLoS ONE*, https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0120644 | **[S]** Use a power-shaped curve R(Δ), not 2^(−Δ/h) |
| F12 | FSRS models memory with Difficulty, Stability and Retrievability; it moved from an exponential to a **power** forgetting curve because the power curve fitted the review data better | FSRS documentation, https://expertium.github.io/Algorithm.html; https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm.html | **[S]** Our R(Δ) takes the FSRS-4.5 shape (decay −0.5) |
| F13 | Half-life regression (Duolingo) predicts recall as a function of the gap and a half-life h = 2^(θ·x), where x holds exposure counts, right/wrong history and item features, fitted on 13 million traces | Settles & Meeder 2016, ACL, https://aclanthology.org/P16-1174 | **[S]** The half-life is a log-linear function of features, fitted from logs. This is our calibration frame |
| F14 | Each new practice event decays at a rate set by how strong the item already is ("the rate of decay for each presentation depended on the activation"), so massed repeats add less lasting memory than spaced ones | Pavlik & Anderson 2005, *Cognitive Science*, https://kilthub.cmu.edu/articles/journal_contribution/Practice_and_Forgetting_Effects_on_Vocabulary_Memory_An_Activation-Based_Model_of_the_Spacing_Effect/6617648 | **[S]** Count exposures by **sessions**: several takes in one sitting count as about one exposure |
| F15 | Retrieving material (a test) builds a more lasting memory than restudying it | Roediger & Karpicke 2006, *Psychol. Sci.* 17, https://journals.sagepub.com/doi/10.1111/j.1467-9280.2006.01693.x | **[S−]** A take **played well** (full retrieval of every note) leaves a stronger trace than a failed one: a longer half-life |
| F16 | Auditory interval learning transfers across **frequencies** (but not across trained time intervals); musical-interval comparison training generalised to an untrained timbre and an untrained identification task | Wright et al. 1997, *J. Neurosci.*, https://pubmed.ncbi.nlm.nih.gov/9133413/; Little, Cheng & Wright 2019, https://pmc.ncbi.nlm.nih.gov/articles/PMC6384134 | **[S]** For short categorical Ear items (one interval, one chord quality) on a random root, learning the item **is** learning the category: there is no item to memorise. Memorisation matters only for long or fixed items, and for exact replays |
| F17 | In dictation, accuracy depended on the number of repetitions and leaps, interacting through working-memory load | dictation study, *Res. Stud. Music Educ.* 2019, https://journals.sagepub.com/doi/10.1177/1321103X18821194 | **[S−]** Hearings before the take are exposures and count toward n (§1.2.2) |
| F18 | In adaptive testing, items a test-taker has seen before inflate ability estimates; exposure control and pre-knowledge detection exist because of it | McLeod, Lewis & Thissen 2003 (Bayesian pre-knowledge detection), https://www.rti.org/publication/bayesian-method-detection-item-preknowledge-computerized-adaptive-testing | **[S]** The same risk applies to our level evidence. Seen items must be down-weighted, or a level becomes a memory score |

**Critical summary.**
1. Melody memory is long, durable and survives transposition and interference (F1, F2, F10). For By ear and long Ear
   items, freshness returns slowly: over **months**, not days.
2. The direction of every feature is supported. The **sizes** are not. There is **no study** of how a re-read's
   advantage on one sight-reading excerpt fades with time (F9). So every parameter below is a guess, marked [J], until
   §1.2.7 fits it from our own logs.
3. Complexity cuts **both ways**. Distinctive material is better remembered (F3), and predictable, chunkable material
   too (F4). Only the **reading load** of a dense score plausibly shortens how much of it is kept, and only for reading.
   So complexity enters as a small, sign-checked term, and never adds freshness to heard material.
4. Recognition is not recall. The studies above test "have I heard this?", while a re-read benefits from partial
   recall of the notes. We model the **benefit** with R, and fit R to the **accuracy gap** between first reads and
   re-reads, not to recognition.
5. **Quick-answer Ear items** on random roots are not a memorisation risk (F16). There are two real gaps (§1.2.6):
   exact replays from the review queue, and long or fixed items.

#### 1.2.2 The model: freshness weight w per re-attempt

For a take of an item whose fingerprint `fp` has prior exposures:

```
w = 1                                    first contact (no prior exposure of fp)
w = 0                                    the line-novelty check fails (§3.5)
w = 1 − R(Δ),  then w := 0 if w < W_MIN  otherwise (v1.2: R is the learner's R_u at the careful side θ_c, §1.3.5)

R(Δ) = (1 + 3·Δ / h)^(−1/2)              FSRS-4.5 power shape (F11, F12), parameterised by the half-life h:
                                         R(h) = 0.5; R(10·h) = 0.18; never reaches 0 (F10). v1.2: this is the
                                         population prior; §1.3.3 adds k_u and the permanent part R∞ (much-practised
                                         items: R∞ ≥ 0.75, so w = 0)
h    = h0[mode] · nS^θn · L · C · P      half-life regression form (F13), in days
```

| Term | Meaning | Starting value [J] | Basis |
|---|---|---|---|
| Δ | the **freshness gap**: elapsed days since fp's last exposure (fractional, from `at` in ms) | — | §1.2.5 |
| nS | **exposure sessions** of fp before this take: sessions (§1) with any take, demo, listen, probe or Show me of fp. **Hearings and replays inside a take's own session are part of that one exposure (v1.3)**; only a further take of the same fp in that session adds 0.25, at most +1 per session. nS is the count over the **union** of exposure times from every device | — | F14 (massed repeats add little), F17 |
| θn | exposure exponent | 1 (each doubling of exposure sessions doubles h) | FSRS stability growth; fit |
| h0[mode] | base half-life at nS = 1, L = C = P = 1 | Sight-reading **14 d**; By ear **21 d**; unseen improvisation block **10 d**; Ear content item **14 d**; Ear exact replay of a short item **3 d** | F1 (no melody forgetting in a week → By ear longest); reading has no data (F9), so it starts conservative (a re-read inside a week counts 0, table below) |
| L | length: L = clip((16 / N)^½, 0.5, 2), N = onsets read or heard (chord = 1 onset; drums: hits); for blocks, N = 2 × chords | 16 notes ≈ 4 bars at reading tiers 0–2 | F5 (count notes); a long excerpt's exact notes are not kept |
| C | complexity: log2 C = +0.5 · pred − βload · load | βload = 0.3 for Sight-reading; **0 for By ear, blocks and Ear** (F3) | F4 (pred lengthens), F3 (no freshness for heard complexity) |
| pred ∈ [0, 1] | chunkability: share of bars (Ear items: beats) whose (scale degree, onset, duration) content repeats an earlier bar exactly or as a sequence (transposed by step) | — | F4 |
| load ∈ [0, 1] | reading load: the mean of the `read` component features (`keysig`, `acc`, `ledger`, `tuplet`, `sync`; `FreeFeatures`, pieceDifficulty.ts) over the item's 4-bar windows, each clipped to [0, 1] | — | already computed for pieces; generated excerpts get the same `windowFeatures()` call |
| P | performance of fp's **last** take: `clean` 1.5, `almost` 1.2, `not` 1.0; heard-only (demo, listen) 1.0 | — | F15 |
| W_MIN | minimum weight: below it the re-attempt counts 0 | 0.3 | so that near-memory re-reads add no noise |
| R∞ (v1.2) | the permanent part of memory: 1 − ρ^max(0, nSeff − 2), with nSeff = nS + 4 after a drill pass, REP learned or chunk practice; it replaces v1.1's fixed "rehearsed" rule and 2-re-attempt cap (§1.3.5) | ρ = 0.5 | Bahrick 1984 (§1.3) |

**What the starting values give** (the population curve, θ = 0; w for one prior exposure, nS = 1; computed from the formula. v1.2: a learner's credit uses θ_c, which for a new learner is +0.5, the more careful table in §1.3.5):

| Item | h (days) | 1 d | 7 d | 14 d | 30 d | 90 d | 365 d |
|---|---|---|---|---|---|---|---|
| Reading, 4 bars (16 notes), read clean | 21 | 0 | 0 (0.29) | 0.42 | 0.57 | 0.73 | 0.86 |
| Reading, 4 bars, read `not` | 14 | 0 | 0.37 | 0.50 | 0.63 | 0.78 | 0.89 |
| Reading, 16 bars (64 notes), clean | 10.5 | 0 | 0.42 | 0.55 | 0.68 | 0.81 | 0.90 |
| Reading, 4 bars, clean, **second** re-read (nS = 2) | 42 | 0 | 0 | 0 (0.29) | 0.44 | 0.63 | 0.81 |
| By ear, 6-note phrase, played clean | 51 | 0 | 0 | 0 | 0.40 | 0.60 | 0.79 |
| By ear, 16 notes, clean | 31.5 | 0 | 0 | 0.35 | 0.49 | 0.68 | 0.83 |
| Unseen block, 4 chords, clean | 21 | 0 | 0 | 0.42 | 0.56 | 0.73 | 0.86 |
| Ear dictation item, 6 notes, last take `not` | 23 | 0 | 0 | 0.41 | 0.55 | 0.72 | 0.86 |

(Values with pred = load = 0. A failed first read gives more credit sooner than a clean one: the failure left less to
remember, F15. v1.3: the By ear rows count a phrase heard up to 3 times and then played as nS = 1, as computed; the
hearings no longer add to nS, so the rows are unchanged.)

**Rejected alternative (one line):** a memory-mixture likelihood (P(clean | re-read) = p + R·m·(1 − p)) is more exact
but needs the memory benefit m per mode before it can run. It becomes the calibration *model* (§1.2.7), and the weight
stays the *rule*.

#### 1.2.3 Per area: what differs

| Area | Fingerprint and exposures | One line on what differs |
|---|---|---|
| **Sight-reading** (instruments, voice) | REP §3.1's key-relative fingerprint; a probe, listen, demo or a piece-coach chunk practice is an exposure; the guitar staff and tab views of one passage are one fp | The only area with βload > 0: a dense page is kept less exactly than a sparse one. The tier is the excerpt's R (REP §3.3 tempo factor) at the re-read's own tempo |
| **By ear** | §3.4 fingerprint; every hearing (allowed replays included) is part of the exposure | Longest h0 (F1): a phrase heard and played comes back to count only after weeks. Heard slowed below 0.75× still costs a tier (§3.4) |
| **Unseen improvisation blocks** | fp = (block level, the progression's key-relative shape, **key**); the key stays in because a known progression in a new key is genuinely new work on an instrument | What is remembered is the learner's **own prepared line**: a re-take whose line matches an earlier counted take (similarity ≥ 0.8, §3.5) is w = 0 whatever the gap |
| **Ear course** | content items only (§1.2.6): `fp` = the stimulus's key-relative event hash; short categorical items on a new root or seed are always first contacts | Weights multiply the trial weight `v` (`EarTrial.v`), so readiness counts n = Σ v·w; the SPRT round keeps using only never-seen items (w = 1) |

**Rounds stay fully fresh.** Every `fresh-items`, `unseen-blocks` and `ear-sprt` round uses first contacts only. A
weighted re-attempt helps readiness, never a round.

#### 1.2.4 How weighted attempts enter `FRESH_PASS`

`readingPosterior` (readingPass.ts) already weights attempts by recency (half-life 10 attempts) and divides by a design
effect, whose clustering unit becomes the **qualifying session** (`RHO_DAY` → `RHO_SESSION`, value 0.15 kept as a guess, refit in §7.3). Freshness multiplies in:

```
u_i   = w_i · 0.5^(a_i / 10)         a_i = Σ w_j over the attempts newer than i (a low-weight attempt barely ages the others)
s     = Σ u_i · clean_i  / deff      f = Σ u_i · (1 − clean_i) / deff
nEff  = Σ w_i                        (replaces the raw count n everywhere in the test, the design effect included)
pass  ⇔ nEff ≥ 8
      ∧ ≥ 3 sessions that each hold an attempt with w ≥ 0.5
      ∧ Σ_first-contacts 1 ≥ Σ_re-attempts w          (fresh majority: memory can never be most of the evidence)
      ∧ P(p ≥ 0.6 | Beta(1 + s, 1 + f)) ≥ 0.95
```

- **w is frozen at take time (v1.3):** it is computed once, from the book and the `seen` store as they stand at the take, and stored on the attempt. A later estimate never rewrites it, and a pass record, once written, is sticky.
- `readingPassIndex` and the §1.3 grid posterior are cached by store version (recomputed only when the attempts or the book change).
- An attempt with w = 0 is stored (for the calibration logs) and ignored by the test.
- The first attempt of a fingerprint always counts 1.0, as in v1.
- `freshCount()`'s "Reading new music: N so far" line shows first contacts only; re-reads show as "+ re-reads" with
  no number below 1 (owner rule: no discouraging zeros).
- `freshReadingAttempts` keeps one entry per (fp, exposure session) instead of one per fp, with `w`, `gap`, `nS` and
  the features of §1.2.2 attached.

#### 1.2.5 Sessions for evidence, elapsed time for forgetting

Measurement counts **sessions** (owner rule, §1: a cold take is a new session ≥ 2 h later). The **freshness gap is
forgetting**, so it is **elapsed wall-clock time** since the last exposure, never a count of sessions or calendar days:
ten sessions in two days leave an excerpt as remembered as two sessions in two days (F2: intervening material does not
wash it out). This joins the 60-day refresh and Repertoire's 8 weeks / R < 0.7 in the short list of things measured in
time (§1.1). Sessions still enter in two places: nS (exposures are counted by session, F14) and the "≥ 3 sessions"
spread of `FRESH_PASS`. A sweep (`am-fresh-elapsed`) checks that the freshness code reads `at` in ms and never
`sessionOf` or `localDayOf` for Δ.

#### 1.2.6 Ear: how memorisation is guarded today, and the two gaps

**Checked this session [V]:** Ear topic items are generated per question from a fresh random seed (`topicLesson`,
topicKit.ts:92–96; rounds: `earRoundLesson`, earWriters.ts:125, draws a new seed per item). The answer is a category
(an interval, a quality, a degree) heard on a random root (e.g. `fine-pitch`, topicsEar.ts: `m = 57 + rnd·12`), so a
learner cannot memorise an item. They can only learn the category, which is the skill (F16). Readiness counts only
cold, unaided, quick-answer, non-round trials (`countedTrial`, earLevel.ts:152), the first 5 per exercise per 8 h
(`markCold`, :162). Fixed melodies, heads and "tunes you know" go to `repertoire-memory`, never to Ear skills (H2 §13.5).

**Gap E1, exact replays (a finding, A14).** The review queue stores a missed topic item as
`choice:<topic>:<level>:<seed>` or `topic:<topic>:<level>:<seed>` (`questionTag`, lesson.ts:2002–2006), and
`questionFromTag` rebuilds it **from the same seed** (adaptive.ts:143–146, :206–212). So a review session replays the
**identical** stimulus with the identical answer, and its answers become ordinary `EarTrial`s (`review` is an Ear lesson
kind, resultKind.ts; `earTrialsOfSession` does not look at the seed). Fix: (a) a review rebuilds **every** replayable tag kind with a new surface: `choice:` / `topic:` from a **new** seed at the same topic and level; tags that fix the stimulus (`abs:`, `slash:`, `tf:`, `nameseq:`, `seq:`, `singseq:`, `name:`, `song:`, `singsong:`, the run tags) transposed to a new root or key and register, keeping the tested category; a tag kind that cannot vary writes its trial as practice (`aided`), never readiness (v1.3); (b) where an exact replay is kept on purpose (a missed long item), its trial gets w by §1.2.2 with h0 = 3 d for
short items and 14 d for content items.

**Gap E2, long and pool items.** Items with ≥ 4 stimulus events (melodic dictation, progressions, rhythm dictation of
≥ 2 bars) and items drawn from a small fixed pool can repeat by chance. They get `fp` = the key-relative event hash
(PM §3A.1's `shapeKeyOf` over the stimulus) and w by §1.2.2 (Ear content: h0 = 14 d, length from the stimulus events,
P from the trial's first score). Short categorical items (< 4 events, random root) are exempt: w = 1 on a new seed.

#### 1.2.7 Calibration plan (the parameters are guesses until this runs)

1. **Log first, from the release on.** Every re-attempt is stored with `{fp, gap, nS, N, pred, load, lastVerdict,
   verdict, score, tier, mode}`, whether it counts or not.
2. **Probes for every learner (v1.2, replaces the owner-only re-serve arm):** §1.3.4's quiet probe schedule, scored against
   matched new items of the same session (§1.3.2).
3. **Fit.** The memory-mixture model P(clean | re-read) = p_tier + R(Δ; h)·m·(1 − p_tier), where p_tier is the
   learner's same-week first-read clean rate at that tier and log2 h = log2 h0 + θn·log2 nS + log2 L + log2 C + log2 P.
   Fit h0, θn, βload, the pred weight, P and m per mode by maximum likelihood (the HLR frame, F13). The graded score p
   (REP §3.4) is fitted the same way as a second check.
4. **How much data.** About 200 re-reads per mode give a usable h0 (±30 %). At about 30 re-reads a week on the two
   accounts that is 7 weeks for reading; By ear pools the beta's learners once they exist. Until then the [J] values
   stand.
5. **Ship rule for a refit.** Change a value only when (a) the fitted R predicts held-out re-read outcomes better
   than the current one (log loss), and (b) §7.2's freshness profiles still pass. Every change is a dated table edit
   with before and after numbers, as §7.3.
6. **Direction guard.** If the fit says re-reads at some gap are **no** better than first reads (m ≈ 0), h0 may fall,
   but never below 3 days for reading and 7 days for By ear without the owner's OK. Those floors are the claim "memory
   is never credited as skill" made concrete.

### 1.3 Per-learner memory (the app learns how fast each learner forgets) (v1.2, owner 2026-12-09)

**The decision (owner, 2026-12-09).** Q-F1: the weights count from the release. Q-F2 and Q-F3: no fixed "never again"
rule and no owner-only A/B. The app learns, per learner and per mode, how fast that learner forgets, the way it already
learns each learner's learning rate (`src/engine/mastery/learnerRate.ts`, RESEARCH-LEARNING-RATE). It uses the same
infrastructure: shrinkage to a population prior, a synced book, one reset control and quiet UI. §1.2's curve is the
**population prior**. This section adds the learner's own multiplier on it.

**Why per learner [S].** Retention after the same training differs between people, and the permanent part of memory
depends on how much original training there was (Bahrick 1984, *JEP: General*, 733 learners over 50 years,
https://pubmed.ncbi.nlm.nih.gov/6242406/). Musicians also remember music better than non-musicians (§1.2.1, F4). One
population curve over-credits the learner who remembers well and under-credits the one who forgets fast.

**Critical expectation (from my own simulation, below).** Forgetting is slow to measure, because each probe carries
little information. With 4 probes a week, 12 weeks cut the error of a learner's predicted recall by about 20 %. With 8
probes a week the cut is about 30 %, and about 37 % for learners far from the population. So the per-learner model
**refines** §1.2. It does not replace the population curve, and credit stays on the careful side of the estimate
throughout.

#### 1.3.1 Modes (one estimate each)

| Mode id | What is remembered | Own estimate? |
|---|---|---|
| `mem:read` | a score: visual and motor (Sight-reading on every instrument, voice sight-singing) | yes |
| `mem:byear` | a heard phrase that was played back (By ear on every instrument) | yes: auditory memory (F1) differs from score memory (F7) |
| `mem:ear` | an Ear-course content item (§1.2.6: ≥ 4 stimulus events, or a pool item) | yes: many cheap trials, so it is the best-measured mode |
| `mem:blk` | the learner's own line over a known progression and key | **pooled**: its prior leans 0.6 on the learner's other modes, and it gets its own estimate only after ≥ 10 events. Blocks are rare (a few a week), and remembering one's own improvised line is a third kind of memory, so a separate mode is justified, but only once there is data |

One book per learner, across courses: a pianist's reading memory and guitarist's reading memory are the same learner's.
Each event records its course for the audit.

#### 1.3.2 Measurement: the probe and its matched baseline

A **probe** is an old item (fp already exposed) that the probe picker (§1.3.4) re-serves in a session, at a known gap
Δ since the fp's last exposure. In the same session, the same mode serves **matched new items**: first contacts with
the same tier (REP §3.3 R for reading, `contentTierOf` for By ear, `EAR_TIER` for Ear, block tier for blocks), length
N within ±30 %, reading load within ±0.15 and chunkability within ±0.2 (the §1.2.2 features).

- **Outcome s** ∈ [0, 1]: the take's graded score: REP §3.4's p = 0.5·notes + 0.3·continuity + 0.2·rhythm for
  reading; the same weights for By ear; the trial's first score for Ear; the block score for blocks. It holds
  accuracy and fluency at once, and it carries more information than the binary verdict, which is logged too.
- **Baseline π** (what this learner would score on new material of that kind today):
  `π = (Σ s_new + 2·π̄) / (n_new + 2)`, where s_new are the session's matched new items and π̄ is the learner's
  28-day mean graded score on first contacts of that mode and tier (0.6 when there are none). Shrinking toward π̄
  keeps one lucky new item from setting the baseline.
- **Why same-session matched new items:** skill grows between the first read and the probe. The matched baseline
  holds the learner's current skill, warm-up, fatigue, input (MIDI / mic) and the day's form. So the **gap** s − π is
  what memory adds, and growth in skill is never read as memory.
- **Order:** the probe goes at a random position from the 2nd item of the mode in that session on, never first, so
  that warm-up and order effects average out.
- **Exposure:** a probe is an exposure. It resets Δ and adds to nS for its fp, so each old item is probed at most a
  few times in its life. A probe shown and then voided, abandoned or Show-me'd counts as an exposure but writes no
  calibration event.
- **Only picker-served re-attempts calibrate.** A re-read the learner chose (re-opening a piece, replaying a phrase)
  still earns w by §1.3.5, but writes no calibration event. A learner picks what they remember (or forgot), which
  would bias k.

#### 1.3.3 The model and the exact update rule

**Recall with the learner's multiplier.** For a learner u, a mode and an item:

```
R_u(Δ) = R∞ + (1 − R∞) · (1 + 3·Δ / (k_u · h))^(−1/2)
h      = §1.2.2's population half-life (h0[mode] · nS^θn · L · C · P) at the moment of the take
R∞     = 1 − ρ^max(0, nSeff − 2)          the permanent part (Bahrick 1984): 0 for nSeff ≤ 2
nSeff  = nS + 4 · [fp reached a drill pass, REP learned, or piece-coach chunk practice]
k_u    = e^θ                               the learner's half-life multiplier for this mode
```

**The likelihood of one probe event i** (the memory-mixture model of §1.2.7, now per learner):

```
μ_i(θ) = clip( π_i + m · R_u,i(θ) · (1 − π_i),  0.02, 0.98 )
ℓ_i(θ) = ω_i · [ s_i · ln μ_i(θ) + (1 − s_i) · ln(1 − μ_i(θ)) ] / φ       (quasi-binomial on the graded score)
ω_i    = 0.5^(age_i / 180 d) · q_i,  q_i = 1 with ≥ 2 matched new items, 0.6 with 1 (no event with 0)
```

`m` (how much full memory lifts a score, per mode) and `φ` (the graded score's dispersion) are **population**
parameters, fitted across learners (§1.3.8). Per learner, only θ is fitted, because m and θ cannot be separated from
one learner's few probes.

**The posterior** (a grid, so it is exact, deterministic and cheap: 81 points × ≤ 300 events; cached by store version, v1.3):

```
θ_j ∈ {−2.00, −1.95, …, +2.00}
log p(θ_j) = −(θ_j − μ0)² / (2τ²) + Σ_i ℓ_i(θ_j)      normalised over j
θ̂ = Σ_j θ_j · p_j        sd = √( Σ_j (θ_j − θ̂)² · p_j )
μ0 = W_POOL · θ̄_u        θ̄_u = the precision-weighted mean of the learner's other modes' θ̂ (0 when none)
```

| Constant | Value | Status |
|---|---|---|
| τ (between-learner spread of ln k) | 0.5 (k within ×0.6 to ×1.65 for most learners) | **guess**; refit from the population's spread of θ̂ (§1.3.8) |
| W_POOL | 0.3 (`mem:blk` 0.6) | **guess**, the same weight as learnerRate's `PRIOR_W`; RESEARCH-LEARNING-RATE §2.1 found rates largely task-specific |
| m | 0.8 per mode | **guess**; population fit |
| φ | 0.5 | **guess**; population fit |
| ρ | 0.5 (each exposure session past the 2nd halves what can still be forgotten) | **guess**, direction from Bahrick 1984; population fit from practised-item probes (§1.3.4) |
| event half-life | 180 days | **guess**: forgetting rate is a trait that changes slowly (learnerRate uses 42 days for the faster-moving pace) |

**Minimum evidence before k_u moves (`ready`):** ≥ 8 events in ≥ 4 sessions, from ≥ 3 distinct gap bands, and
sd ≤ 0.9·τ (the data narrowed the prior by at least 10 %). Before that: θ̂ = μ0 and sd = τ. The same idea as
learnerRate's `RATE_MIN_DAYS` / `RATE_MIN_ITEMS`, in sessions.

**Three uses, three points of the posterior:**

| Use | θ used | Why |
|---|---|---|
| **Credit** (w) | θ_c = clamp(θ̂ + 1.0·sd, ln 0.5, ln 3), **floored at 0 until the population m is fitted** (≥ 500 events in the mode and m's 90 % interval narrower than ±0.15; v1.3) | the careful side, about 84 % one-sided: a longer memory means less credit. Uncertainty costs credit exactly where R depends on θ, and fades as sd falls |
| Prediction (probe planning, the diagnostic line, the teacher view) | θ̂ | the best estimate |
| Population fit | the events themselves | — |

**Inconsistency guard (sandbagging).** Memory cannot make an old item worse than new ones of the same kind. If the
mean residual s_i − π_i over the learner's last 8 events in a mode is below −0.15, the record is flagged
`inconsistent`. While flagged, θ_c cannot fall below its value at the flag, so credit cannot rise. The flag clears
when that mean is back above −0.05.

**Floors (unchanged from §1.2.7):** k_u · h ≥ 3 days for reading and ≥ 7 days for By ear, whatever the fit, unless
the owner OKs a change.

#### 1.3.4 The probe schedule

**Gap bands** (log-spaced, about doubling): **1, 2, 4, 7, 14, 28, 56, 90 days**. An old item is eligible for a band
when its Δ lies within ±25 % of it.

**Which band next.** The band b with the largest expected Fisher information about θ, averaged over the current grid
posterior:

```
I(b) = Σ_j p_j · (∂μ/∂θ |θ_j, Δ=b)² / ( φ · μ(1 − μ) |θ_j, Δ=b )
```

For the power curve, ∂R/∂θ peaks at Δ = (2/3)·k·h, so probes gather around 1–4 weeks for reading and 3–8 weeks for By
ear. That is where the learner's curve is least known. Three spread guards keep it robust to a wrong curve shape:
(a) until 3 distinct bands are used, only untried bands; (b) no band holds more than 40 % of a learner's probes in a
mode; (c) every 5th probe uses a random eligible band.

**Which item.** Among eligible old items in the band: predicted π ∈ [0.3, 0.85], so a ceiling or a floor does not
hide memory; nS ≤ 2 for 9 probes in 10; and 1 probe in 10 from a practised item (nSeff ≥ 3) when the learner has one,
which feeds the population fit of ρ. Never an item with a demo or Show me in the last 7 days. Ties go to the oldest
first contact.

**When.** Only in a session that serves ≥ 4 items of that mode, ≥ 2 of them matched new items. Never in rounds, level
tests, games, warm-ups, the piece coach's learning stages, teacher-assigned items, or the first item of a session.

**Caps (so practice is not diluted):**

| Mode | Per session | Per week while learning (sd > 0.35) | Per week after (sd ≤ 0.35) |
|---|---|---|---|
| `mem:read`, `mem:byear` | ≤ 1 per mode, and ≤ 20 % of that mode's items | ≤ 6 | ≤ 2 |
| `mem:ear` | ≤ 2 per lesson, ≤ 1 per 6 counted items | ≤ 12 | ≤ 4 |
| `mem:blk` | ≤ 1, in sessions with ≥ 3 blocks | ≤ 2 | ≤ 1 |

**For every learner, quiet in the UI.** A probe looks like any other item. Its result line is the ordinary one, and no
"test" or "probe" label appears. Settings → Learning → "How we measure" says it in one sentence: "Sometimes an item
you met before comes back, so the app can learn how long you remember music." The teacher view marks a probe in the
take detail ("met 14 days ago"). A beginner with no old items gets no probes; nothing changes on screen.

#### 1.3.5 How a probe (and every re-attempt) counts

```
w = 1                                     first contact
w = 0                                     the line-novelty check fails (§3.5)
w = 1 − R_u(Δ; θ_c),  then w := 0 if w < W_MIN (0.3)     every other re-attempt, probe or not
```

**Why this form (and not a flat cap).** Under the mixture model, a re-attempt is, with probability R, a draw driven by
memory and otherwise a fresh draw. So 1 − R is the expected share of fresh evidence it carries, taking m = 1, the worst
case for us. The coordinator's suggestion (w ≤ 0.5 while k_u is uncertain) has the right aim but the wrong shape:

- a flat cap costs credit where the uncertainty does not matter. A 4-bar excerpt read once a year ago has
  R ≈ 0.11–0.18 for any plausible k (θ from −0.5 to +0.5), so it deserves 0.82–0.89, not 0.5;
- it also gives none where uncertainty matters most: mid gaps, where R swings with θ.

Evaluating R at θ̂ + 1·sd does both at once, and the protection shrinks by itself as evidence narrows the posterior.
For a new learner (θ̂ = 0, sd = τ = 0.5), θ_c = +0.5: the half-life is ×1.65 the population's, so every number in §1.2's
table is replaced by a more careful one:

| Item (new learner, θ_c = +0.5) | 7 d | 14 d | 30 d | 90 d | 365 d |
|---|---|---|---|---|---|
| Reading, 4 bars, read clean once | 0 | 0.33 | 0.47 | 0.66 | 0.82 |
| By ear, 6-note phrase, played clean once | 0 | 0 | 0.30 | 0.51 | 0.73 |

**A probe is scored for calibration whatever its w.** Its event enters §1.3.3, and its credit toward the level is the
w above, like any re-attempt. Rounds still never contain one (§1.2.3).

**Items already practised a lot (the old Q-F2).** R∞ decides, not a fixed rule. With ρ = 0.5:

| nSeff | R∞ | w at most | So |
|---|---|---|---|
| 1–2 | 0 | 1 − R(Δ) | counts again as the memory fades |
| 3 | 0.50 | ≤ 0.50 | counts at most half, and only after a long gap |
| ≥ 4, or any drill pass, REP learned or chunk practice (+4) | ≥ 0.75 | ≤ 0.25 < W_MIN | **0**: a memorised item stays at 0 |

The rule that keeps memorised items near 0: **an item's permanent memory R∞ grows with every exposure session past
the second, and w can never exceed 1 − R∞.** Practice to a pass adds 4 sessions' worth. If the population fit finds
ρ larger (memories fade more completely), R∞ falls and well-practised items regain a little credit after long gaps.
That would be the data's decision, and it is guarded by the §7.2 memoriser gates.

#### 1.3.6 Over time: credit and feedback get more accurate

As events accumulate, sd falls. θ_c moves toward θ̂, so credit approaches the learner's true fresh share. Predictions
(the diagnostic line "You met this 3 weeks ago: counted 45 %", and the teacher view) use θ̂. My toy simulation in the
scratch folder (grid posterior as above, info-optimal bands, π ∈ [0.3, 0.7], true θ ~ N(0, 0.5²), RMSE of R over Δ
from 1 to 90 days on a log grid, 50 learners) gave this:

| Probes / week | Week 0 | Week 4 | Week 8 | Week 12 | Week 12, learners with \|θ\| ≥ 0.5 (vs week 0) | sd at week 12 |
|---|---|---|---|---|---|---|
| 4 | 0.064 | 0.058 | 0.054 | 0.051 | 0.089 (0.112) | 0.43 |
| 8 | 0.064 | 0.054 | 0.049 | 0.045 | 0.071 (0.112) | 0.38 |

The careful-side curve (θ_c) starts above the truth by design and falls from week 4 on. The §7.2 gates (v1.2 rows) turn
this into a ship condition run with the real functions.

#### 1.3.7 Cross-module: one model, every module (the one-engine rule)

`memoryBook` (one per learner, synced), `probePick(mode, session, book, seen)` (the only function that serves a
probe) and `freshWeight(fp, take, book, seen)` (the only function that computes w) live in one engine module. They are
called from the one material supplier that every module uses for reading and ear material, and from `creditOf` (§3A).
No module computes its own w or schedules its own re-reads.

| Module | Serves probes? | Its re-attempts weighted by w? |
|---|---|---|
| Key session, by topic, drills hub, path steps | yes (reading, By ear, blocks) | yes |
| Daily workout and its reading / ear / Ear blocks | yes | yes |
| Ear lessons, Ear review queue, Ear path steps, mock exams | yes (`mem:ear`; the review queue uses new seeds, §1.2.6) | yes |
| Improvise (unseen blocks) | yes (`mem:blk`) | yes, plus line novelty |
| Piece coach | no (its "Read it first" is a first contact; chunk practice adds 4 to the passage's nSeff, so it stays near 0) | its excerpt re-reads: yes |
| Teacher-assigned items | no | yes |
| Licks, Encore, My song, heads | no (memorised material, H2 §1.10; never reading or hearing evidence) | n/a |
| Level tests, promotion rounds | no (first contacts only) | n/a |
| Games | no (registered fresh games write first contacts only, Q9) | n/a |

#### 1.3.8 Calibration plan (population parameters, then each learner)

1. **From the release on**, every learner's probes write events, so calibration is not limited to the owner. The
   owner's two accounts are the first and densest source (calibration-accounts: ids stay server-side).
2. **Population fit** (a server script, monthly, or after every 500 new events per mode): maximum likelihood of h0,
   θn, βload, the pred weight, P, m, φ and ρ on all events, with per-learner θ as random effects with spread τ. This
   is the HLR frame (F13) as a mixed model, and it yields the refit τ.
3. **Owner accounts check** after 4 weeks: predicted vs observed probe scores in deciles of μ, within ±0.05; if not,
   the curve shape (decay −0.5) is refit before any per-learner use widens.
4. **Ship rule for a refit:** as §1.2.7 step 5 (held-out log loss better, §7.2 gates pass, a dated table edit).
5. **What the owner sees:** the probe count per mode per account, the posterior of θ per mode, and the calibration
   plot. Nothing is shown to learners beyond §1.3.4's sentence.

#### 1.3.9 Data (no id changes)

| Where | Fields | Merge |
|---|---|---|
| `Settings.learnerMemory` (synced like `learnerRates`, storage/progress.ts) | `MemoryBook = Record<mode \| '~reset', MemRecord>`; `MemRecord {mode, events: MemEvent[] (≤ 300, newest last), applied: {theta, sd, ready, day}, flag?: 'inconsistent'}`; `MemEvent {fp, at, course, gap, s, clean, pi, nNew, q, h, rInf, w}` (no session id: sessions are derived on read; `w` frozen at take time) | union of events by `fp + at`; applied = recomputed from the events, never merged; the reset record wins (learnerRate `sinceReset` pattern) |
| `seen` store (§1.2, MF) | adds `exp: at[]` (exposure times, newest 40), `nSeff`, `practised` (drill pass / learned / chunk practice), `lastProbeAt?` | union of `exp`; nS derived from the merged times' sessions; max `last`; `practised` or-ed |
| take record / `channelLog` | `probe?: true`, `w?` | — |
| `EarTrial` | `fp?`, `tag?` (the replayable item tag with its seed, so a content item can be re-served), `probe?`, and `v` already exists (× w) | union by id (unchanged) |
| code | `memoryBook`, `memEstimate`, `probePick`, `freshWeight`, `mergeMemoryBooks`, `resetMemoryBook` (new; built on learnerRate's merge and reset helpers) | — |

**Reset.** Settings → Learning's "Reset my pace" also resets the memory book (one control, owner Q-M1): every event up
to the reset day is dropped, and each mode returns to the prior with its careful side (θ_c = μ0 + τ). A reset can
never raise credit for a learner who remembers well, so it cannot be gamed.

#### 1.3.10 Completeness gate (spec-check checklist, answered)

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit, clean | a weighted fresh attempt (§1, §1.2.4); clean unchanged (§3.2, REP §3.4); probes use the graded score for calibration only |
| 2 | Pass rule in sessions | `FRESH_PASS` in sessions (§1.2.4); only the freshness gap is in elapsed time (forgetting, §1.2.5); probe caps per week are a practice budget, not a measure |
| 3 | Memory vs skill | the subject of §1.2–§1.3 |
| 4 | One engine | `creditOf` attaches w from `freshWeight`; ranks via `axisRankStageA`; levels via `promote()` (§1.3.7) |
| 5 | Ready → round → level, retry, refresh | unchanged (§2.4–§2.6); rounds use first contacts only |
| 6 | Challenge keeps rising | unchanged (§2.7); probes are ≤ 20 % of a mode's items and are matched to the current tier |
| 7 | Courses | keys, guitar, bass, drums (reading, By ear), voice (sight-singing as `mem:read`, sung By ear as `mem:byear`), Ear (`mem:ear`); drums have no key, so the fingerprint keeps the GM note (PM §3A.1) |
| 8 | Modules | §1.3.7 table |
| 9 | Inputs | a probe and its matched baseline come from one session, so one input; a mic area that is `not-measured` (Touch) never probes |
| 10 | Beginner day 1 | no old items, so no probes and no change on screen; the "Reading new music: N so far" line is unchanged |
| 11 | Returner 2 weeks / 3 months | long gaps make the 28–90-day bands available, which the picker welcomes; the first item of the session is never a probe; levels never fall (§2.6) |
| 12 | Strong player placed high | probes need old items, so none until the learner has read some; placement writes no fp exposures except the items played |
| 13 | Teacher view | a probe is marked "met N days ago" with its counted share; no forgetting number is shown to the teacher (Q-M2 decides learners) |
| 14 | Offline, reload, device | the book syncs by event union; applied values are recomputed; a probe abandoned mid-take is an exposure with no event; the picker's state is derived from the book and the `seen` store, so a reload never repeats or loses a probe |
| 15 | Gaming | §1.3.11 H1–H6 |
| 16 | Wrongly held back | the careful side costs credit only while sd is wide; long-gap returns keep ≈ 0.8 (table above); a fast forgetter's θ̂ falls, and its θ_c follows as sd shrinks; the fresh-majority rule needs only that first contacts are half the weight, and every learner's normal supply is mostly first contacts |
| 17 | Constants | every constant is in §1.3.3's table, flagged as a guess, with the §1.3.8 fit |
| 18–19a | Display | one new Settings sentence, a teacher-view mark and the diagnostic line: build gives screenshots in he + en at 390 and 320 px with the longest strings (Hebrew settings sentence, "met 120 days ago: counted 82 %"); no change to exercise screens |
| 20 | No two layers | §1.2's fixed "rehearsed" rule, the 2-re-attempt cap and the owner-only re-serve arm are deleted (amended in place, v1.2); grep at build: no `rehearsed` constant, no second re-read scheduler, no per-module w |
| 21 | Amendments | §10 A-AM-13, A-AM-14; SPECS-INDEX in step |
| 22 | Owner principles | never lose progress (the synced book); measurement in sessions (§1.2.5); no discouraging zeros (re-reads never show "0"); hands-free and one screen (probes are ordinary items); only verified theory (n/a); principle sweep tests (§7.1); learning rate is pacing only (the memory model changes credit weight, never the clean rule) |

#### 1.3.11 Red team (my own pass: holes found and how they are closed)

| # | Hole | Closed by |
|---|---|---|
| H1 | **Selection bias:** a learner re-opens excerpts they remember badly, so k looks small and credit rises | only picker-served probes calibrate (§1.3.2); a self-chosen re-read earns w but writes no event |
| H2 | **Sandbagging:** the learner recognises a probe and plays it badly to look like a fast forgetter | the inconsistency guard (old worse than new freezes credit); θ_c on the careful side; the k clamp ≥ 0.5 and the 3 / 7-day floors; the fresh-majority rule caps memory at half the evidence; probes are unlabelled; sandbagging also costs the learner the take's own credit |
| H3 | **Skill growth read as memory** (or as forgetting) | the baseline is matched new items in the same session (§1.3.2), not the item's first read |
| H4 | **No information at a ceiling or floor** | the picker takes items with predicted π ∈ [0.3, 0.85] |
| H5 | **m and k confounded** | m is population-only; per learner, only θ |
| H6 | **Practice dilution** | per-session and per-week caps; probes are real reading or hearing at the current tier, which is useful practice |
| H7 | **The curve shape is wrong** (decay −0.5) | spread guards (≥ 3 bands, ≤ 40 % per band, a random band every 5th); the decile calibration check (§1.3.8 step 3) |
| H8 | **Ear items cannot be re-served** (no seed kept) | `EarTrial.tag` stores the replayable tag (§1.3.9) |
| H9 | **Improvisation too thin for its own estimate** | `mem:blk` pooled (W_POOL 0.6), own estimate only after ≥ 10 events |
| H10 | **Reset farming** | a reset returns to μ0 + τ, the most careful point (§1.3.9) |
| H11 | **Two devices probe the same item twice** | the probe is an exposure in the synced `seen` store; the second device sees nS + 1 and a new Δ; a duplicate event is dropped by the `fp + at` key |
| H12 | **Probe at a returner's very first item** (cold and rusty after a break) | never the first item of a session; the matched baseline is taken from the same rusty session |
| H13 | **Over-promise:** the model claims precision it lacks | §1.3.6's honest numbers; credit uses θ_c; the gate demands only a modest fall in error |

A fresh-context red-team agent (spec-check step 3) is the coordinator's call. This table is my own pass.

---

## 2. The one engine

### 2.1 One evidence model

| Kind | Earned by | Areas | Record id |
|---|---|---|---|
| **Drill pass** | `itemPass(…).target` on a full-click, lens-free, MIDI-or-comparable entry (§3.2) at the exercise's target (or `rungBpm` for a rung) | Technique sub-areas, Harmony & voicings, Comping, Solo piano, Chord-melody, Lines & harmony, Coordination, Grooves, Fills & form, Time and Touch families, rule-checked improvisation levels, Voice levels | the exercise id |
| **Cell pass** | §1 cell pass over `takeLog` entries | Time cells (T2–T3), Touch lens cells (≤ T3) | `cell:<kind>:<cond>:<tier>` |
| **Fresh pass** | `FRESH_PASS` over fresh attempts | By ear, Sight-reading, unseen improvisation blocks, voice Sight-reading | `ear:<level>`, `read:<level>`, `blk:<course>:<blockTier>` |
| **Piece pass** | REP §2.5 learned at u | Repertoire; transfer records `xfer:` on Technique / Solo / Touch (REP §2.9) | `rep:<pieceKey>`, `xfer:<family>:<tier>` |
| **Quiz readiness** | PM §3.2 readiness over `EarTrial`s | the 6 Ear areas | none: Ear readiness is per tier, not per record (one line why: quick-answer trials are a statistical sample, not repeatable takes) |

Every record is sticky (merged by union, earliest `at`; `rep:` by max tier) in `ax:<course>:pass:<axis>` (SM §4.8). A
record never disappears and never lowers a level.

### 2.2 One rank function

`axisRankStageA` (axisRank.ts) with `conditions: AxisCondition[]` where

```ts
export type AxisCondition = 'band' | 'character' | 'transfer' | 'subArea';
```

| Condition | Areas | Meaning at tier t (waived when no available exercise can meet it at t, as the band step) |
|---|---|---|
| `band` | Comping (all instruments), Time / Time & groove | from t ≥ 2: ≥ 1 passing take with the band heard on an exercise in t's range (SM §4.4), route-waived for display only |
| `character` | Repertoire | REP §2.6 item 3, with §3.12's fix |
| `transfer` | Improvisation | from t ≥ 2: ≥ 1 fresh `blk:` record at a tier ≥ lo of t's range (§3.5) |
| `subArea` | Technique | not a per-tier condition: the area's ready tier is `techniqueRank` over the sub-areas' ready tiers (§3.3) |

No other module derives a level (sweep `am-one-engine`, §7.1).

### 2.3 The ladder in one rule (every area)

An area **stands at Level t** when **all** hold:
1. **Hardest items beaten.** ≥ min(3, |E(t)|) distinct exercises with a sticky record at tiers ≥ lo of t's range
   (`rankRange`), at least one of them at exactly t (Repertoire: at ≥ t, credit-down), and ≥ 2 distinct exercises
   (fix 1).
2. **Breadth of keys** (keyed areas only): those records in ≥ min(2, |keys available|) distinct keys.
3. **The area's condition** (§2.2), if it applies at t.
4. **The round at t passed** (§4), in a later session than the one where t became ready.

Items 1–3 make t **ready**; item 4 promotes. Nothing else enters: no minutes, XP, take counts or placement (placement
sets only the hollow Placed marker and the entry ceiling). Ear replaces items 1–2 with its readiness test (PM §3.2).

**Worked: "Piano Technique Level 3 done."**
- *Scales* sub-area: `scales-3` home (T2), its rung at T3 passed at `rungBpm(d, 3)`, `k-modes-2` (T3) passed, both in C
  and G → scales ready at 3.
- *Independence*: `fingers-7` (T3), `fingers-8` (T4 level, topLadder.ts:293; a level, not a rung), `k-indep-2` (T3) in C and F → independence ready at 3.
- *Arpeggios*: only T1 passes → ready at 1.
- ~~2nd best of {3, 3, 1} = 3 → Technique ready at 3~~ (owner 2026-12-15: removed). Under D1 the arpeggios stand at 1, so Technique waits at the sub-area with the fewest passes until arpeggios reach 3 (or pass by average, §3.3).
- The round (a later session): three cold takes of three different passed exercises, ≥ 2 clean and none "not" (owner 2026-12-15: from any sub-area).
- (the old line "Independence: 1 of 3 exercises" is gone with the 2nd-best rule.)

### 2.4 Ready → round → level (one module)

> **Owner decision 2026-12-20 (supersedes the later-session rule and "at the start of a session" below).** A promotion
> round is an EXAM: cold + random. It may be offered the SAME day or session once the tier is ready: its items are a
> random draw (seeded by device, area, tier and session, so a reload shows the same round) from the level's items not
> played in the last COLD_GAP (2 h; the exercise in no key and the item itself). A round counts when it begins after the
> tier became ready. If too few cold items exist, the round is folded into the next session as its first cold takes: no
> separate brief screen (`RoundCand.folded`, the runner starts at once, the take's brief says "These first takes are your
> Level n check"); those takes ARE the round, graded by the round rule unchanged. Built: promotion.ts `tryGate`,
> `triedTier`, `recordTries`; areaRound.ts `composeColdRound` (`seed`); roundPlan.ts `roundItems`, `roundQueue`;
> roundRun.ts `startRun`. Deleted: the ready-session check in `tryGate`, the "no exercise with a take this session"
> filter and `RoundCtx.areaTakenThisSession` (Check now and the end row now go through the cold draw).

`promote()` (promotion.ts) becomes the only path from ready to level, for every area:

```ts
export type RoundKind = 'cold-takes' | 'fresh-items' | 'unseen-blocks' | 'ear-sprt'; // 'performance' removed: Repertoire has no round (owner 2026-12-18)
export interface RoundRecord { id: string; course: CourseId; area: string; t: number; kind: RoundKind; deviceId: string;
  startedAt: number; status: 'open' | 'abandoned' | 'passed' | 'failed' | 'closed'; retry: boolean;
  takes: { exerciseId: string; key: number | null; verdict: Verdict }[]; shown: boolean }
```

- **Ear's `EarRound` becomes a `RoundRecord` with `kind: 'ear-sprt'`** and its extra SPRT fields; its store keeps the
  row `ax:ear:log:round:<area>` and its merge. Instrument and voice rounds use `ax:<course>:log:round:<area>` with the
  same merge (status order passed > failed > closed > abandoned > open; or-ed flags). Repertoire and Reading may keep
  reading their rounds from their logs (as built) but write a `RoundRecord` too, so one reader serves every area.
- **Level 0 has no round** [J]: the first level is never held behind a check, and a beginner's first row is never empty
  (no-discouraging-zeros).
- **The round is offered, never forced**: as a short block at the start of a session in that course (the cold rule,
  §4), or from the row's "Check now". Declining is never a miss; it is offered again in the next session.
- **Copy (one line):** "Level 3 ready · a 2-minute check confirms it" / Ear "· a 3-minute check". Fail: "Not this time.
  Keep practising and the check comes back." Never "failed", never a lower number.

### 2.5 One retry rule

> **Owner decision 2026-12-21 (approved; supersedes the fixed wait and the 2026-12-20 default below; pass rules
> otherwise unchanged): variant C + default'.**
> - **C, a gently growing wait:** after the k-th failed round at (area, t) the next one counts after
>   `retryWait(k)` = min(k + 1, `RETRY_SESSIONS_MAX`) qualifying practice sessions in the area: 2, 3, then 4 at most
>   (`RETRY_SESSIONS_FIRST` = 2, `RETRY_SESSIONS_MAX` = 4, promotion.ts), with the 20 h floor and fresh evidence as before.
>   Ear's retry reads the same `retryWait`.
> - **default', kept only once played clean:** a clean take from a failed round is kept for the retry only when the
>   learner has played that item clean in practice since the round (a clean counting take, or a clean cold take / check
>   outside a round; an improvisation block by a clean studio take) and no practice of it missed since; otherwise the retry
>   tests it again (`retryBasis(records, t, practice: RetryPractice)`: `kept`, `pending` = clean takes still waiting for
>   that practice take, `failed` = what the retry tests, `pending` included). Kept takes still hold for ONE retry: a failed
>   retry (kept or not) is followed by a whole fresh round (`RetryBasis.retest` false). When nothing is confirmed yet, the
>   retry re-tests the failed round's items (preferred, in their keys) rather than a new random draw.
> - **Screens (never a bare not-yet):** the failed round's end card says when the check comes back ("The check comes back
>   after 2 practice sessions") and names what the retry tests ("The check tests only: … The rest stay passed once you have
>   played them clean in practice."); the retry's brief says "Only what is not confirmed yet, each after a light warm-up ·
>   about {m} min" and when the next try would come should it miss ("Next try, if needed: after 3 practice sessions":
>   `AreaRound.nextWait` = `retryWait(k + 1)`, promotion.ts `roundFails`). Mockup: the round screens of SKILLS-FIX §1.4 /
>   §1.9; the next-try line is the brief's existing `tb-why` line.
>
> Sims (tests/roundExamSim.test.ts on the real engine, 600 learners each, one 40-minute session a day, ready at Level 3 on
> day 0; the retry composed as the planner composes it):
>
> | Learner | Level within 30 days: before / fixed 2 as asked / default 12-20 / **C + default'** | Median hours ready → level: before / as asked / default / **C + default'** | First round passes / rounds to pass (C + default') |
> |---|---|---|---|
> | lucky p=0.3 | 45 % / 99 % / 81 % / **66 %** | 120 / 144 / 216 / **168** | 13 % / 3.43 |
> | lucky p=0.5 | 81 % / 100 % / 99 % / **93 %** | 120 / 72 / 72 / **72** | 30 % / 2.52 |
> | lucky p=0.7 | 98 % / 100 % / 100 % / **100 %** | 24 / 0 / 0 / **0** | 59 % / 1.62 |
> | memoriser (0.95 on 3 rehearsed, 0.35 else) | 68 % / 100 % / 99 % / **89 %** | 24 / 72 / 72 / **168** | 20 % / 3.16 |
> | fresh-material control p=0.35 | 55 % / 100 % / 86 % / **76 %** | 120 / 144 / 144 / **168** | 19 % / 3.14 |
> | returner (away days 1-21, p 0.9 -> 0.5 on return) | 57 % / 100 % / 94 % / **94 %** | 528 / 0 / 0 / **0** | 88 % / 1.09 |
> | genuine strong p=0.9 | 100 % / 100 % / 100 % / **100 %** | 24 / 0 / 0 / **0** | 88 % / 1.14 |
>
> Reading: the lucky-sloppy player at p = 0.3 reaches the level within 30 days about 2 times in 3 (66 %; 81 % with the
> 12-20 default, 45 % before 0.241). The memoriser's first round is no easier than the fresh-material control's (20 % vs
> 19 %); over a month he keeps the same 13-point lead over the control as under the fixed wait (89 % vs 76 %; 99 % vs 86 %):
> the items he rehearses come up in the random draw and are confirmed by his practice. A genuine learner is not slowed: the
> strong learner is promoted the same session (median 0 h, 100 % within 30 days), p = 0.5 keeps its 72 h median and the
> returner its 0 h. The test gates: p = 0.3 under 0.75 within 30 days, the memoriser within 0.15 of the control, the strong
> learner ≥ 0.95 and ≤ 24 h, p = 0.5 ≤ 72 h.

> **Owner decision 2026-12-20 (the fixed wait: superseded by the 2026-12-21 decision above; kept for the record).** After a failed round:
> a FIXED wait of `RETRY_SESSIONS` = 2 qualifying sessions in the area and `RETRY_FLOOR_H` = 20 h, no doubling; the same
> for the Ear course's retry (earLevel.ts `roundView` reads the one `retryWait`). The retry tests ONLY the items that
> failed (not clean, or served and never played): the passed ones stay passed, carried on the retry's record
> (`RoundRecord.kept`, `retryBasis`), and the round rule judges kept + new takes together, unchanged (≥ 2 of 3 clean, none
> `not`). The Skill map names the items the retry tests ("The check tests only: … The rest stay passed."). Fresh
> evidence and the tier-below rule stay. Not built yet: the practice planner's focus on the failed items between attempts
> (the hook is drills/select.ts `bonus`, as PIECE_TROUBLE_BONUS).
>
> spec-check §2 sims on the real engine (tests/roundExamSim.test.ts; 600 learners each, one 40-minute session a day, ready
> at Level 3 on day 0; before = the rule up to 0.240):
>
> | Learner | First round passes (before → after) | Level within 30 days | Median hours ready → level | Rounds to pass |
> |---|---|---|---|---|
> | lucky p=0.3 | 15 % → 16 % | 45 % → 100 % | 120 → 144 | 2.25 → 3.22 |
> | lucky p=0.5 | 36 % → 37 % | 81 % → 100 % | 120 → 72 | 1.95 → 2.02 |
> | lucky p=0.7 | 61 % → 62 % | 98 % → 100 % | 24 → 0 | 1.54 → 1.47 |
> | memoriser (0.95 on 3 rehearsed, 0.35 else) | 45 % → 20 % | 68 % → 100 % | 24 → 144 | 1.66 → 2.81 |
> | fresh-material control p=0.35 | 22 % → 20 % | 55 % → 100 % | 120 → 144 | 2.13 → 2.81 |
> | returner (away days 1-21, p 0.9 -> 0.5 on return) | 36 % → 88 % | 57 % → 99 % | 528 → 0 | 1.37 → 1.14 |
> | genuine strong p=0.9 | 89 % → 89 % | 100 % → 100 % | 24 → 0 | 1.12 → 1.11 |
>
> Reading: a single round is as hard as before (first-round pass rates unchanged), and a memoriser gains nothing (a
> retry re-tests the same failed items; he equals the fresh-material control). The strong learner is promoted the same
> session. **But the retry that keeps passed items lets a lucky-sloppy player accumulate clean takes across attempts:**
> at p = 0.3, 99.5 % reach the level within 30 days (45 % before). The spec-check gate "p = 0.3 passes at most about 0.4
> of the time" holds per round, not over a month. Flagged to the owner with the build report.
>
> **Default 2026-12-20 (the coordinator's; superseded by the owner's 2026-12-21 decision above; kept for the record).**
> Kept takes hold for ONE retry only: when that retry fails, the next round is a whole fresh cold random round (nothing
> kept; `retryBasis` returns no kept takes when the failed record was itself a retry). A kept item also expires when the
> learner's practice of it after the round misses (a cold take not clean outside a round, or the item's latest takes
> failing: progressView `missedSince`). The Skill map and the end card say "The rest stay passed while you play them
> clean". Between a failed round and its retry the practice planner focuses on the failed items (roundPlan.ts
> `roundFocusOf` → dailyAllocation.ts `ROUND_FOCUS_NEED` = 0.4 through select.ts `bonus`, above the frontier's 0.3). The
> learner's own pick (SKILLS-FIX §1.5 rule 4) is kept but is no exam item: it opens the round as its lead-in, never
> counted, outside the random draw ("Your pick first, not counted · then 3 exercises at random").
>
> Sims (the same harness with practice verdicts, 600 learners; "before" from the first table; variant B = the retry
> waits until every failed item came back clean in practice, measured as a harness gate on top of the default):
>
> | Learner | Level within 30 days: before / as asked / default / default + B | Median hours ready → level: before / as asked / default / default + B |
> |---|---|---|
> | lucky p=0.3 | 45 % / 99 % / 81 % / 67 % | 120 / 144 / 216 / 216 |
> | lucky p=0.5 | 81 % / 100 % / 99 % / 98 % | 120 / 72 / 72 / 72 |
> | lucky p=0.7 | 98 % / 100 % / 100 % / 100 % | 24 / 0 / 0 / 0 |
> | memoriser (0.95 on 3 rehearsed, 0.35 else) | 68 % / 100 % / 99 % / 20 % | 24 / 72 / 72 / 0 |
> | fresh-material control p=0.35 | 55 % / 100 % / 86 % / 84 % | 120 / 144 / 144 / 168 |
> | returner (away days 1-21, p 0.9 -> 0.5 on return) | 57 % / 100 % / 94 % / 94 % | 528 / 0 / 0 / 0 |
> | genuine strong p=0.9 | 100 % / 100 % / 100 % / 100 % | 24 / 0 / 0 / 0 |
>
> Neither the default nor B brings p = 0.3 back to about 0.5 within 30 days: one whole round passes 13 % of the time at
> p = 0.3, and the fixed wait (2 sessions + 20 h) allows about 10 rounds a month (1 − 0.87^10 ≈ 0.75). Only a longer or
> growing wait, or a harder round, reaches the old rate; that is the owner's call (the fixed wait is his decision). B
> also stalls a learner who never practises a failed item (the memoriser: 20 % instead of 99 %), so the default alone is
> built. Expiry rewards not practising a kept item (an unplayed item never misses); flagged with the default.

After the k-th failed (or closed-while-losing, Ear) round at (area, t), a new round at t counts only when both hold:
- **Wait:** 3·2^(k−1) **qualifying practice sessions in that area** (3, 6, 12, 24, …) since the failed round (§1), **and ≥ 20 h of elapsed time since it** (v1.3, a floor against tiny-session farming; listed in `am-sessions` as an allowed time read). `retryWait(k)` moves
  to promotion.ts; earLevel.ts's `cooldownDays` re-exports it. k resets when a round at ≥ t passes. Records older than
  365 days compact into the per-(area, t) summary (PM §3.3).
- **Fresh evidence** since the failed round: Ear, fresh readiness (PM §3.2 condition 4, unchanged); drill and voice
  areas, ≥ 1 clean measuring take at tier ≥ t in each of 2 sessions; fresh areas, ≥ 4 new fresh attempts at tier ≥ t;
  Repertoire: no round, so no retry evidence (owner 2026-12-18).
- **The tier below stays open (v1.3):** a failed round at t never blocks t − 1. When t − 1 > the area's level and t − 1 is ready, t − 1's round is offered under its own wait (k at t − 1, usually 0).

**Why one growing wait:** PM §3.3 measured that a flat cooldown lets a learner whose practice reads higher than the
round (gap cells) reach 27–33 % false promotion in a year; the growing wait brought it under 10 %. A cold-takes round
is also a lottery for a borderline learner (§7.2), so the same protection applies. **What changes for Ear:** the wait is
counted in practice sessions of the area, not calendar days, and readiness needs n ≥ 20 in ≥ 3 sessions (was 3 days).
The false-promotion and time gates **must be re-run** (`measure/ear-gate.py`, with session counts); a session can be
shorter than a day, so this is a real change to check, not a formality.

### 2.6 Decay and refresh (levels never fall)

| Area kind | Refresh trigger | Refresh | While in "refresh" |
|---|---|---|---|
| Every area except Repertoire | 60 days with no take in the area (PM A-EI-3's Ear rule, extended) [J] | the area's own round at the current level, offered once; the row reads "Back after a break · a short check refreshes it" | a round for the next tier is offered only after the refresh passes; practice content still rises (§2.7) |
| Repertoire | REP §2.7 per piece (8 weeks or R < 0.7) | one cold run | REP §2.7 |
| Exercise level (inside any area) | FSRS / the coach's maintenance gap | a due review in selection | — |

A failed refresh changes nothing shown; it sets the area's next round to wait by §2.5. Never shown: a falling level,
"forgotten", a count of overdue items in red.

### 2.7 Challenge rises even when the rank lags

- The **offer gate** ceiling (PM §15.2 (a)) for an area is `max(shownHW, rankHW, ready) + 1` (v1.3; `max(level, ready) + 1` before the migration snapshot exists), not `level + 1`: a ready tier opens the next tier's content before its round, and a migrated learner never loses content he had (amendment A-AM-3, §10).
- Within a tier, the tempo ladder, the rung ladder and the Ear Elo keep rising on clean takes, whatever the row shows
  (key-session-must-develop; PM §3.3 G5-ch).
- A failed round lowers nothing and holds nothing back in practice: it only delays the shown number.
- Sweep `am-challenge-rises` (§7.1): a learner held at the same level for 60 days with clean takes sees the served
  tier or tempo rise in every 14-day window, in every area.

### 2.8 Not measured

| Area | When | Row line (en / he) |
|---|---|---|
| Touch (piano) | the learner's input is the microphone, or no MIDI take in the area ever | "Not measured with the microphone (MIDI only)" / "לא נמדד במיקרופון (MIDI בלבד)". A MIDI level earned before stays, marked "measured on MIDI" |
| Repertoire | bass, drums, voice until a piece source exists (REP Q1) | REP §6 |
| Voice Expression | takes with AGC on (`agc === true`) never count; a device that cannot turn AGC off | "Not measured on this microphone (automatic gain)" |
| Improvisation (gated) | SM §2.6 gate (no improvisation style and no scored take) | hidden, outside the majority (unchanged) |
| Chord-melody | `opens-later` (SM §4.5) | unchanged |
| Ear Improvisation | `placed-only` (PM §3.4) | unchanged |
| Time on microphone | **measured**, with the microphone thresholds (`bassThresholds(band, mic)`, `IOI_FLOOR_MS.mic`); a piano microphone take with chords counts only its single-line onsets [J] | — |

A not-measured area is outside the course majority (`isCounted`), has no radar point, and never shows "0".

---

## 3. Area by area

### 3.1 The master table

| Area (courses) | Evidence unit | Take → tier | Pass | Area condition | Round kind |
|---|---|---|---|---|---|
| Technique / Rudiments (all instruments) | drill pass; nps rung = own exercise | `contentTierOf`; rung → its rung tier | drill pass at target / `rungBpm` | none (Technique ranks like every area, owner 2026-12-15; D1 requires every gating sub-area) | cold-takes |
| Harmony & voicings, Solo piano, Chord-melody, Lines & harmony, Coordination, Grooves, Fills & form | drill pass | `contentTierOf` | drill pass | none (Chord-melody `opens-later`) | cold-takes |
| Comping | drill pass | `contentTierOf` | drill pass | `band` | cold-takes (one take with the band when a source and route exist) |
| Time / Time & groove | drill pass of time families + cell pass | `contentTierOf`; cells T2–T3 | drill pass; cell pass | `band` | cold-takes |
| Touch (piano) | drill pass of `control` / `k-pedal` + lens cells; MIDI only | `contentTierOf`; lens cell = min(host tier, 3) | drill pass; cell pass | none | cold-takes (MIDI) |
| Improvisation (instruments, voice scat) | drill pass of rule-checked levels + fresh `blk:` passes | `contentTierOf`; block tier (SM §4.6 table) | drill pass with rule checks; `FRESH_PASS` on unseen blocks | `transfer` from T2 | unseen-blocks |
| By ear (instruments) | fresh attempts | `contentTierOf`, −1 if heard slowed below 0.75× | `FRESH_PASS` | none | fresh-items |
| Sight-reading (instruments, voice) | fresh attempts | REP §3.3 R (tier × tempo factor) | `FRESH_PASS` | none | fresh-items |
| Repertoire | piece pass | REP §2.4 | REP §2.5 | `character` | none (owner 2026-12-18) |
| Voice Pitch, Time, Range & agility, Expression & control, Harmony | drill pass of sung levels | `voiceTierOf` | V2 warm rule made a drill pass (§3.9) | none | cold-takes (sung) |
| Ear (6 areas) | quiz trials | `EAR_TIER` | PM §3.2 readiness | — | ear-sprt |

### 3.2 What counts as clean, per level (the one table)

The verdict function is unchanged (`verdictOf`); what changes is that **the limits come from the exercise's content
tier t**, not from the player's tier, so a beginner on a Level-6 item is held to Level-6 timing and the ladder, the
pass and the round agree.

**Instrument timed takes** (profiles `timed` and `harris`):

| Exercise level t | Notes right | Extra notes | Recovered slips | Timing: onset SD / IOI CV, share of the note gap (`tierTiming(t)`) | Hands together | Stops |
|---|---|---|---|---|---|---|
| 0–1 | all | 0 | ≤ 1 per full 32 written notes (so 0 on items under 32) | 12 % / 15 % | `thresholds(band).hands` (tempo band, unchanged) | 0 |
| 2–3 | all | 0 | same | 9 % / 11 % | same | 0 |
| 4–5 | all | 0 | same | 7 % / 8 % | same | 0 |
| 6–8 | all | 0 | same; none on a rung above the item's home tier | 5.5 % / 6 % | same | 0 |

- "All notes right" counts a recovered slip as allowed; a second slip in the same 32 notes is `almost`.
- `harris` (rule-checked lines) keeps its rule-hit share (≥ 90 %, analyze.ts:95) at every level: the rule, not the
  notes, is what the line is judged on; the timing column applies.
- Touch, voice, by-ear, reading and improvisation rows are in their sections; Time adds `driftOk` / `swingOk` (§3.6).
- The slip allowance and the timing values per level are [J] (the timing values are SPEC-COACH-2 §5's, re-keyed from
  player tier to exercise tier). Calibrate in §7.3.

### 3.3 Technique and the drill-content areas

| Part | Rule |
|---|---|
| Exercises | One per level (+ option group), tier `contentTierOf(levelId, option)`. **Rung exercises**: each nps rung of a Technique scale / arpeggio row above the level's home tier is its own exercise `<levelId>#r<t>` at tier t (`rungTiers`, topLadder.ts:586; bass at its home and RSL steps T2, T3, T5, T8). Rungs inside content areas (`b-chord`, `g-harm-1`) count once at their home tier (SM §4.3) |
| `rungBpm` (new) | `rungBpm(d, t) = wholeBpm(rungTargetNps(t, inst, factor) × 60 / notesPerBeat(d), itemTargetBpm(d))` (SM §4.3; `rungTargetNps` stages.ts:106; `wholeBpm` ladder.ts:196). The rung passes by `itemPass(st, start, rungBpm(d, t))` on the cell's main item |
| Pass entries that count | full click, no lens, not a band take (SM §4.3, A.3), and comparable input. passLog entries gain `click`, `lens`, `src` tags (§5); untagged older entries count as full click and no lens; their `src` is inferred from the device's input history (device-settings: a MIDI input connected on that device at that time → `midi`; only a microphone → `mic`), else `unknown`, which counts everywhere except Touch (v1.3) |
| Sub-areas | SM Appendix A.1 (piano scales / arpeggios / independence; guitar scales / arpeggios / picking hand / fretting hand; bass scales / plucking hand / fretting hand; drums one). Each sub-area runs `axisRankStageA` on its own exercises; transfer records (REP §2.9) count in their sub-area at 0.5 weight in current form only |
| Area ready | owner 2026-12-15: the one tier test over all of Technique's exercises, like every area; D1 (keyState `keyCoverage`) requires every gating sub-area with content at the level. No 2nd-best rule, no `techniqueRank`. **Pass by average (owner 2026-12-15, every area):** A sub-area counts as **passed at a level** when (a) every item in it has passed (the item pass rule, unchanged), or (b) the sub-area's average score at that level is >= 90 and no item in it is below 80. The score is the scale the level views draw: an item's best clean tempo as a share of its target, 0-100 (itemStatus `tempoShare`). One function (`src/engine/passByAverage.ts`) serves every area and course; an exercise of the sub-area at that level with no played item counts as an item at 0. |
| Round | cold-takes: 3 different passed exercises like every area (owner 2026-12-15: the two-top-sub-areas composition is gone) |
| Untiered exercise (v1.3) | `contentTierOf` returns `undefined` for an unknown id (contentTier.ts:432–444). Such an exercise is **excluded from rank** (its records count for nothing until it has a tier) and listed by `untieredAudit()`; `am-tiered` asserts that list is empty for every counted family. Derived tiers are allowed only where documented: rung tiers (`rungTiers`), `familyAggregate` inside `contentTierOf`, REP §3.3's reading tier. Never `itemTier` |
| Other drill-content areas | the same minus sub-areas: Harmony & voicings, Solo piano, Chord-melody, Lines & harmony, Coordination, Grooves, Fills & form |

### 3.4 By ear (fixes A6)

| Part | Rule |
|---|---|
| Evidence | fresh attempts only, weighted by §1.2 (v1.1): the item's first `ear-fresh` take counts 1, a re-hearing after a gap counts w (By ear h0 = 21 d). ladder.ts writes `t0 / c0 / b0` for `ear-fresh` as it does for `page-sight`; `freshEarAttempts` = `freshReadingAttempts` over the By-ear families (`EAR_FAMILIES`, `d-ear`) |
| Forfeits | a demo, Show me, the notation shown, a void, or the phrase heard in another key before (the key-relative fingerprint). A replay *inside* the allowed hearings is not a forfeit |
| Tier | `contentTierOf(level)`; heard slowed below 0.75× the written tempo → tier − 1 [J] |
| Pass | `FRESH_PASS` per level; records `ear:<levelId>` |
| Supply | salted calls for `*-phrase` (SM G3) before ship; small pools (`*-phrase` 3, 4, 6; `k-ear` 10–11 …) are fresh once per shape and run out: the dose falls back to the salted kinds |
| Migration | existing By-ear item passes stop feeding the rank; the shown high-water stays (REP §5 rule) |

**Clean for a by-ear take, per level** [J]:

| Level | Material | Hearings before the take | Clean |
|---|---|---|---|
| 0–1 | 2–4 notes, stepwise, tonic 5-note range | up to 3 | every pitch right, onsets on the pulse (`tierTiming(t)`) |
| 2–3 | 4–8 notes, skips in the scale, ≤ 1 bar | up to 3 | every pitch right, timing row t |
| 4–5 | 1–2 bars, chromatic neighbours, syncopation | 2 | ≥ 90 % of the notes, 0 stops, timing row t |
| 6–8 | 2–4 bars → a chorus → guided transcription of own audio | 2 per segment (transcription loops per segment) | ≥ 90 % per segment, 0 stops, timing row t |

### 3.5 Improvisation (fixes A7)

| Part | Rule |
|---|---|
| Rule-checked levels | drill pass with the level's rule checks (`chordToneOnBeats`, `rules`, `improvChecks`) as today, plus **line novelty**: a take counts toward the pass only when its played line differs from every earlier counted take of that level (v1.3: the line's (beat, scale-degree) token sequence is compared with its **best-matching** earlier counted take after small edits: similarity = 1 − edit distance / longer length, where an edit is one inserted, deleted or changed token or the whole line shifted by one beat; counted only when that best similarity < 0.8) [J]. A memorised line becomes practice after its first counted take |
| Unseen blocks | the first block take of a level in a key (or progression) never played at that level is a fresh attempt (a later re-take counts w by §1.2, h0 = 10 d, and 0 when its line repeats an earlier counted take); clean = every card passes (`TakeMetrics.improv[]`) and score ≥ the level row below. `FRESH_PASS` per block tier → record `blk:<course>:<T>` |
| Block tiers | SM §4.6 table: levels 1–2 T1; 3–4 T2; 5–6 T3; 7, 8, 10 T4; 11 T5; 9, 12 T6; 13–14 T8 (T7 empty: grouped upward) |
| `transfer` condition | from Level 2, ≥ 1 `blk:` record at ≥ lo of t's range; waived where no block exists in the range (voice scat until its blocks exist) |
| `improvLog` (new, SM §4.6) | `ax:<course>:log:improv`, newest 200: `{takeId, at, day, level, key, score, cardsPass, fresh, src, lineKey}` |
| Current form (display) | SM §4.6 block line, unchanged |

**Score needed per level** [J]: T1–T3 ≥ 0.6 (SM's value); T4–T5 ≥ 0.65; T6–T8 ≥ 0.7. Every card must pass at every level.

### 3.6 Time (fixes A8, Time part)

| Part | Rule |
|---|---|
| `takeLog` (new, SM §5.1 as written) | `ax:<course>:log:take`, newest 200, one entry per timed take (≥ 8 notes): `{takeId, at, day, family, level, key, src, click, sub, tol, sd, cv, driftOk, swingOk, clean, band, lens?, touchOk?}` |
| Time families | drill pass, `contentTierOf` (piano `k-rhythm`, `k-odd`; guitar `g-meter`, `g-riff`, `g-prog`; bass Time & groove; voice `v-time`) |
| Time cells | keyless: click `13`, `24`, `and`, `one` → T2; `gap`, `fade`, `none`, `drums`, `band` → T3; never above T3 (SM Q2). A take counts for a cell at t only when its `tol` ≥ t |
| Clean for Time | the §3.2 row for the take's tier, plus `driftOk` and `swingOk` not false |
| Levels 4–8 | from time families only (cells stop at T3) |
| `band` condition | §3.8 |
| Current form (display) | SM §5.1 every-take line, unchanged |

### 3.7 Touch (fixes A8, Touch part)

| Part | Rule |
|---|---|
| Exercises | `control` levels (not 11 / 12), `k-pedal`, and **lens cells**: a take with a touch lens (`withLens`: crescendo, accents, even p, even f, staccato) logged with `lens`; cell = lens × min(host tier, 3) |
| Input | MIDI only. A microphone take writes no Touch pass entry; a learner with no MIDI take is `not-measured` (§2.8) |
| Velocity | per device, as percentiles of the learner's last 2 000 notes on that device (REP §2.8 `velMap`); contrasts only, never absolute |

**Clean for a Touch take, per level** [J] (percentile points on the device map):

| Level | Dynamics | Articulation | Voicing / pedal |
|---|---|---|---|
| 0–1 | p vs f ≥ 25 points apart | staccato ≤ 60 % of the written value; legato overlap ≥ 0 ms | — |
| 2–3 | p / mf / f, adjacent ≥ 15 points; accents ≥ 15 over neighbours; a hairpin's velocities rise or fall (Spearman ≥ 0.7) | same | — |
| 4–5 | same | same | top voice ≥ 8 over the accompaniment; pedal changes within ½ beat of the mark, no blur over ¼ beat |
| 6–8 | pp and ff ≥ 55 percentile points apart, adjacent marked levels ≥ 15 (a fixed spread on the device map built from the learner's other takes, not from this one, v1.3) | same | top voice ≥ 12; half pedal (CC64 40–90) where marked |

### 3.8 Comping and the band condition (fixes A8, Comping part)

- progressView passes `conditions: ['band']` and `route` for Comping and Time (SM §4.4, rows at SM:491).
- `route.band` = this device has MIDI or headphones; `route.recentBandTake` = a `takeLog` entry with `band: true` in
  60 days. No route and no recent band take → display-only waiver ("measured without the band"), never a stored
  high-water.
- The cold-takes round on a band-capable tier includes one take with the band when the route exists.

### 3.9 Voice, all 7 areas (fixes A9)

| Part | Rule |
|---|---|
| Exercises | `vocal:<ref>`, `voiceTierOf`, keyless (V2 §4.3, unchanged) |
| Pass | a drill pass in sung form: 2 clean takes of the level in 2 sessions (V2's warm rule, in sessions), each clean by the table below; Expression takes need `agc !== true` |
| Legacy records | records imported from `vocal.passed` (`source: 'legacy'`) **hold the shown level reached at migration** (written once as `shownHW`), but get `countsForRank: false` for readiness **above it only**; at and below shownHW they count as before. One clean sung take of that level after the release upgrades it to `warm` [J] (owner Q5) |
| Round | cold-takes in sung form: 3 different passed levels of the area at ≥ t, first take each, ≥ 2 clean, none `not` |
| Sight-reading (voice) | fresh attempts (`v-sight` salted, first exposure of fixed melodies), `FRESH_PASS`, fresh-items round |
| Improvisation (voice) | the scat grader's rule checks + `transfer` once scat blocks exist |

**Clean for a sung take, per level** (timing first, owner 2026-11-13; the pitch band is the owner's 65 / 60 ¢, vocal.ts:393;
the timing windows belong to SPEC-SUNG-TIME and V2 §4.6.1):

| Level (T) | Pitch band per note | Notes in band | Timing | Clean |
|---|---|---|---|---|
| 0–1 | ±65 ¢ | ≥ 75 % | each onset within the ST window; pulse kept | timing first: a take outside timing is never clean |
| 2–3 | ±65 ¢ | ≥ 80 % | ST window | and the level's own pass score |
| 4 | ±65 ¢ (item rating < 1300) | ≥ 85 % | ST window | same |
| 5–7 | ±60 ¢ | ≥ 85 % (T5), ≥ 90 % (T6–7) | ST window | same |

One note out of band with timing clean is `almost` at T0–T3. The in-band shares are [J].

### 3.10 Ear: one structure (fixes A10)

**Decision.** Ear stays standalone with shared concept ids (model A, unchanged). Its *ready* source stays the PM §3.2
readiness test and its round stays the SPRT (10–30 quick items, α 0.05 first / 0.005 retry, β 0.25), because both
are harness-gated (false promotion < 10 % a year in every cell, PM §3.3). What moves:
- the round becomes a `RoundRecord` of kind `ear-sprt`, read by the same `promote()` (§2.4);
- the wait is the one `retryWait(k)` in qualifying practice sessions plus the 20 h floor (§2.5), and readiness needs n ≥ 20 in ≥ 3 qualifying sessions; a fast learner's `earKnobs` (learnerRate.ts) lowers that to n ≥ 14 in ≥ 2 qualifying sessions (was 2 days), with the harness re-run as the ship gate;
- the copy uses the shared lines (§2.4);
- (v1.1) exact replays and long or pool items are weighted by freshness, `EarTrial.v × w` (§1.2.6); short categorical items on a new seed stay w = 1.

**Why the length differs (one line):** a quick-answer test needs 10–30 items to separate q 0.5 from q 0.75 at α 0.05;
capping it at 2 minutes (about 13 items) would break the 10 % gate, so Ear's check is "about 3 minutes (at most 6)".

### 3.11 Sight-reading fixes (fixes A11)

- **Clean = REP §3.4** (0 stops over 1 beat, ≤ 1 restart, pulse within the loose tolerance, notes ≥ 85 % with
  key-signature misses counted). **The spec wins over the code:** exam sight criteria put continuity and pulse before
  notes (REP R.1), and 100 % of the notes on unseen music is a drill standard, not a reading one. Built as a new verdict
  profile `sight` (`clean: 0.85, almost: 0.7`, a stop → `not`, faults = restarts − 1), and `c0` is written from it.
- **Flat across levels, on purpose:** the excerpt tier (REP §3.3) already carries the difficulty, and ABRSM's marking
  criteria do not change per grade. The 85 % is [J]; calibrate.
- **The excerpt tier and the tempo factor** (REP §3.3, `readingTier`, R) are built in M7 (§9). Until then the level's
  content tier stands in (readingRank.ts build note).
- **Re-reads (v1.1):** a re-read counts w by §1.2 (h0 = 14 d, length in notes, reading load). It replaces REP §3.5's "the same excerpt again: no" and SM R3d's fixed 60 days (A-AM-10).
- **Exercises per level, not per family per tier:** the code wins (readingRank.ts note): a one-family course would
  otherwise have one exercise per tier and fix 1 would push every tier up.

### 3.12 Repertoire character fix (fixes A12)

- A piece with no class fills **no** class: `classesOk` reads `cls` only when present (axisRank.ts:101 drops `?? 'C'`).
- `cls` is written on the `rep:` record from `LibraryMeta.character`, else derived from the piece's tags (REP §2.6
  rule), else absent. An upload with no tags shows "Untagged · tap to say agile, lyrical or other style"; a teacher
  or the learner can set it (logged).
- The "outside the dominant period → C" rule stays, and applies only when both periods are known.

---

## 3A. Module coverage: one engine inside every course (owner 2026-12-09)

**The rule.** "One engine" means the same engine across courses **and** across every module inside a course. A module
(a practice option, a host, a test, a game) only *serves* items and *records* takes. It never judges, tiers or ranks.
Every take, from every module, goes through one pipeline:

```
take → verdictOf (§3.2 row of the exercise tier) → takeRole (one role) → creditOf(take) → sticky records / logs
     → axisRankStageA / earReadiness → promote
```

`creditOf(take: TakeRecord): Credit[]` (new, `src/engine/credit.ts`) is the only writer of pass entries, cells, fresh
attempts, Ear trials and transfer records. Its input carries `module: ModuleKind` for logging only; a test asserts that
the output does not depend on it (`am-module-invariance`).

### 3A.1 The split rule (a take that trains several skills)

One take gives at most:
1. **One content credit**, on the item's **primary area** (SM §3.0, after `LEVEL_HOME`), by its role:
   `first-contact` → the fresh area (By ear or Sight-reading, by channel); `prepared` → a drill pass entry (or a piece
   log entry, REP); `memory` / `performance` → REP marks. Never two content credits (REP `takeRole`, extended to drills).
2. **Secondary measures** that add no exercise and no breadth (SM A.4): a Time cell entry when the take is timed
   (`takeLog`), a Touch lens cell when a lens was on (MIDI), a REP §2.9 transfer record when a tagged piece passage was
   clean (0.5 weight in current form, never the only exercise at a tier).
3. **Ear carry-over** only through PM §3A.2's table rows, at their weights.

Nothing else. A comping take with the band is one Comping credit plus one Time cell, never also a Harmony credit; a
by-ear lick take is one By ear attempt (first time) or nothing on By ear (later), never also a Repertoire record.

### 3A.2 The table (modules × areas)

Abbreviations: **DP** drill pass entry on the item's primary area; **FA** fresh attempt; **TC** Time cell; **LC** Touch
lens cell (MIDI); **ET** Ear trial (PM §3.2a); **XP** effort only (XP, minutes, streak, league), no level evidence;
— = the module never serves that area.

| Module | Technique & drill-content areas | Time | Touch | Improvisation | By ear | Sight-reading | Repertoire | Voice areas | Ear areas |
|---|---|---|---|---|---|---|---|---|---|
| Key session (by key) | DP | DP (time families) + TC | DP + LC | DP (block F lines); FA (unseen block) | FA (block R salted call, first take) | FA (sight dose, first take) | — | — | — |
| By topic (`coach` spiral) | DP | DP + TC | DP + LC | DP | FA (first take) | FA (first take) | — | — | — |
| Daily workout and its blocks | as the item served (host only) | as served | as served | as served | as served | as served | REP (refresh / segment) | DP (voice block) | ET (Ear blocks) |
| Drills hub, path technique nodes, teacher lists | DP | DP + TC | DP + LC | DP | FA | FA | — | DP | — |
| Licks | XP (a lick is fixed material: the `played` channel, SM R2) | TC | LC | XP ("licks used" never counts) | FA once per lick shape (by-ear lick) | — | list only (no record; REP covers pieces and standards) | — | — |
| Encore / phrase studio | XP (prepared phrase) | TC | LC | XP | FA once per phrase shape heard first, never for the learner's own captured phrase | — | list only | — | — |
| Piece coach | transfer record (REP §2.9) | TC (timing of runs) | LC / transfer (MIDI, tagged passages) | — | — | FA (first chunk take after "Read it first") | piece pass (REP §2.5) | — | — |
| Improvise / changes player, trading 4s | — | TC | — | FA (unseen block); else XP | — | — | — | — | — |
| Voice coach and vocal sessions | — | DP (`v-time`) | — | DP (scat rules) | — | FA (`v-sight` first exposure) | list only (songs) | DP | — |
| Ear lessons, path topic steps, mock exams | — | — | — | — | — | — | — | — | ET |
| Level test | placement only (`placedTier`, entry ceiling); never DP, never a round take | same | same | same | marks the fingerprint seen, writes no FA | same | places nothing (REP) | placement only | placement only (no ET) |
| Promotion round | `RoundRecord` only; its takes count for XP, streak and the tempo ladder, never as DP / FA toward readiness (PM §3.2 m9, extended) | same | same | same | the round's unseen items are consumed by the round | same | performance run (REP) | same | SPRT answers (never ET for readiness) |
| My song | XP | XP (honesty line, REP §2.12) | — | — | FA per segment in guided transcription of own audio (T6–T8, SM §5.3), first take only | — | list only | XP | — |
| Games | **Q9**: XP only, unless the game is registered as a fresh check (below) | XP | XP | XP | XP or FA (Q9) | XP or FA (Q9) | — | XP | XP or ET (Q9) |
| Practice log (self-reported, v1.3) | streak only (no XP, streak rule 2026-12-01; never evidence) | — | — | — | — | — | — | — | — |
| Duets and social rounds (v1.3) | each player's own take is credited exactly as the module that serves the item (a duet in a key session = key-session credit); a social round with no judged take = XP | as served | as served | as served | as served (a partner's demo of the phrase forfeits fresh) | as served | as served | as served | as served |
| Calibration sessions (v1.3) | none (device and voice calibration write device settings only) | — | — | — | — | — | — | — | — |
| Per-mode levels (v1.3: bass vs upright, ukulele, organ) | each mode is its own set of area rows (owner 2026-12-05: level per mode); a take credits only the mode it was played in, through the same `creditOf` | same | same | same | same | same | same | — | — |

### 3A.3 Games (owner question Q9)

Today's rule: games never tick the Path and never count toward any level (zoom-out decisions 2026-11-30; PM §3.2
R-game). **Recommended default (Q9):** a game counts as evidence only where it is a real, fresh skill check under the
same clean rule, and it is then registered in `GAME_EVIDENCE` with the area, the take kind and the tier mapping it uses:
- an Ear game that answers unseen, quick-answer, unaided items at a placed tier writes an `EarTrial` exactly as an Ear
  lesson would (`inRound` rules, cold cap, no two-choice items);
- an instrument game that plays a never-seen generated phrase at a tier writes a fresh attempt through `creditOf`.

Every other game earns XP only and never moves a level or ticks the Path. A game not in `GAME_EVIDENCE` that writes
evidence fails `am-games`.

---

## 4. The promotion rounds

| Round kind | Areas | Content | Length | Pass | Cold rule |
|---|---|---|---|---|---|
| **cold-takes** | Technique, the drill-content areas, Comping, Time, Touch, Voice (5 drill areas) | 3 takes of 3 different exercises the learner has passed at tiers ≥ t (≥ 1 at exactly t; ≥ 2 keys where keyed; Technique per §3.3; one band take per §3.8), each in its passed key not played for longest, at ≥ 95 % of its target (`rungBpm` for rungs); the first take of each counts | ≤ 2 min of playing | none `not`, ≥ 2 `clean` | each exercise's first take in the session (cold); a declared warm-up on other material at ≤ 85 % is allowed |
| **fresh-items** | By ear, Sight-reading (instruments and voice) | 4 unseen items at tier t (REP §4.2), a 30 s look (reading) or the level's hearings (by ear) | ≤ 2 min | ≥ 3 of 4 clean | the first 4 fresh attempts of a session at ≥ t |
| **unseen-blocks** | Improvisation | 3 block takes on progressions or keys never played at that level, tier t | ≤ 2 min | ≥ 2 of 3 clean | first block takes of the session |
| ~~performance~~ | Repertoire | **Removed, owner decision 2026-12-18**: Repertoire has no promotion round. Its tier test (3 learned pieces, each one clean run, credited at ≥ t in ≥ 2 keys) is the level at once (REP §4.2). `roundKindOf` is null for it; `promote()` takes `noRound`. | — | — | — |
| **ear-sprt** | Ear | PM §3.3 | ≈ 3 min, max ≈ 6 | SPRT | PM §3.3 (area-scoped 8 h) |

Retry: §2.5 for every kind. Refresh: the same kind at the current level (§2.6). The "≥ 2 of 3, none not" bar is [J]
and is checked in §7.2 together with readiness (the round is the second filter, not the only one).

---

## 5. Data (exact fields; no existing id changes) and migration

| Where | Field | Notes |
|---|---|---|
| `ItemState.passLog[]` (types.ts:1239) | `click?: 'all' \| '13' \| '24' \| 'and' \| 'one' \| 'fade' \| 'gap' \| 'none' \| 'drums' \| 'band'`; `lens?: string`; `src?: 'midi' \| 'mic' \| 'unknown'` | absent click / lens = full click, no lens; absent src = inferred from the device's input history, else `unknown` (never Touch) (v1.3) |
| `ItemState.channels['ear-fresh']` | `t0`, `c0`, `b0` written as for `page-sight` | the by-ear first take |
| `ax:<course>:log:take` | `TakeLogEntry` (SM §5.1) | union by `takeId`, newest 200 |
| `ax:<course>:log:improv` | `{takeId, at, day, level, key, score, cardsPass, fresh, src, lineKey}` (no session id: derived on read) | union by `takeId`, newest 200 |
| `ax:<course>:log:round:<area>` | `RoundRecord` (§2.4) | Ear's existing row is the same type |
| `AxisPass` | `fresh?: true`; `countsForRank?: false` on legacy voice records **for tiers above shownHW only** (at and below it they count as before) | — |
| `ax:<course>:pass:<axis>` | new record ids `<levelId>#r<t>`, `cell:…`, `ear:…`, `blk:…` | new ids only; no existing id renamed |
| `VERDICT_PROFILES` | `+ sight`, `+ byear`; per-tier timing via `tierTiming(contentTier)` | analyze.ts |
| `TakeRecord` (credit.ts) | `module: ModuleKind` (logged, never read by `creditOf`'s logic); `takeLog` / `improvLog` / `channelLog` entries gain `module` | §3A |
| `COLD_GAP_H` (new constant, measure/) | 2 (hours) | the session boundary and the cold gap (§1); sessions are derived on read by `sessionOf` from merged take times, never stored (v1.3); logs keep `day` for the streak only |
| code | `sessionOf`, `creditOf`, `MODULE_CREDIT`, `GAME_EVIDENCE`, `rungBpm`, `retryWait`, `freshEarAttempts`, `FRESH_PASS` (alias of `READING_PASS`), `lineKeyOf`, `RoundKind` registry in promotion.ts | — |

**Migration (dry run first, every step; owner rule):**
1. Before any rank change ships, a one-time **snapshot of every area's currently shown level into `shownHW`** (merge
   max), so the switch from `itemTier` to `contentTierOf`, the new rounds and the fresh-only By ear can never lower a
   shown number (P1). Dry run prints old vs new rank per area for the two calibration accounts; it must show no row
   that would fall below its snapshot.
2. Existing item passes keep their sticky records; By-ear and Reading item passes stop feeding their ranks.
3. A tier that is ready under the new rule above the snapshot waits for its round.
4. Voice legacy records: §3.9.
5. No server migration: every row is an `ax:` row (SM §4.8).

---

## 6. Where code and spec disagree, and which wins

| Topic | Code | Spec | Wins | Why |
|---|---|---|---|---|
| Exercise tier | `itemTier` (progressView.ts:108, :166) | `contentTierOf` (SM §4.1, §4.3) | **spec** | level = hardest items beaten needs the audited content tier; a tempo tier rewards speed on easy material |
| Sight-reading clean | drill verdict, 100 % | REP §3.4, 85 % + continuity | **spec** | exam sight criteria; a reading measure must allow reading errors |
| Reading exercise unit | one per level | one per family per tier (REP §3.3) | **code** | fix 1 would push every tier up on one-family courses |
| Days vs sessions | `localDayOf` in itemPass, readingPass, promotion.ts, earLevel.ts | qualifying sessions ≥ 2 h apart (owner 2026-12-09; §1) | **spec** | owner decision; research note §1.1 |
| Cold gap | `COLD_GAP_MS` = 1 h (ladder.ts:69, fingering/cold.ts:8) | `COLD_GAP_H` = 2 h (§1) | **spec** | the owner's 2 h rule; one constant for the session and the cold take |
| Drill pass | itemPass (ladder.ts:126) | the same rule | **neither yet** | the research harness found a leak: a learner clean 30 % of the time passes within 28 days (pass rate 1.00 vs 0.35 under V1). Another agent is diagnosing it by rule (margin / retention / passCold) and will propose an itemPass fix; the drill pass of §1 is subject to it. **The leak fix and the switch to sessions ship as one change (v1.3)**, gated by §7.2's pass-rule gate run on the session version |
| Retry wait | flat 3 practice days (promotion.ts) | REP §4.2 same; PM 3·2^(k−1) days | **PM's growing wait** (in practice sessions) | measured: flat cooldowns give 27–33 % false promotion in gap cells |
| Ear round length | SPRT ≈ 3 min | AUDIT-UNIFY "~2 min" | **code / PM** | statistical power (§3.10) |
| Voice legacy | counts for every tier | V2 §4.3 rule 2 (counts) | **this spec** (holds the shown level only) | an import without warm evidence must not make new tiers ready; nothing shown falls |
| Character of untagged pieces | class C | REP §2.6 (by tags) | **spec** | an unknown class is no evidence |
| By ear evidence | item tempo passes | SM §5.3 fresh attempts | **spec** | a memorised phrase is not hearing |
| Timing tolerance key | player tier (tierBounds.ts:45) | exercise tier (this spec) | **this spec** | a pass must mean the same thing whoever plays it |

---

## 7. Tests

### 7.1 Principle sweep tests (each over every activity kind that can write area evidence)

| Test | Asserts |
|---|---|
| `am-one-engine` | grep guard: only `axisRankStageA` (+ Ear `earReadiness`) derives a ready tier and only `promote` a level; no rank path imports `itemTier` |
| `am-one-round` | every area of every course rises only through `promote` with a registered `RoundKind`; Level 0 needs none |
| `am-sessions` | grep guard: no measurement module (pass rule, cells, `FRESH_PASS`, readiness, rounds, retry, REP learned) counts `localDayOf` days; only the streak and the calendar forgetting triggers read calendar time. Fixture: 3 clean takes in two sessions 2 h apart on one day pass; two logins 30 min apart are one session. v1.3: a session with < 3 takes and < 5 active minutes in the area adds no session to any count; the only allowed time reads besides the streak and the forgetting triggers are the 20 h retry floor and the freshness gap; no session id is stored in any row |
| `am-one-retry` | every round kind uses `retryWait`; `cooldownDays` is a re-export |
| `am-one-verdict` | every take kind (drill timed / untimed, harris, piece, sight, by ear, sung, block, touch lens, time cell) gets its verdict from `verdictOf` with the §3.2 row for its exercise tier |
| `am-connects` | every take kind reaches path, map, XP, league, level test and workout (PM 6-point rule) or is a listed exception (games, the level test itself) |
| `am-fresh` | a repeated, transposed, demoed, shown or listened item never adds a fresh attempt, in By ear, Sight-reading and unseen blocks |
| `am-line-novelty` | 10 identical clean improvisation takes give exactly 1 counted take |
| `am-fresh-decay` (v1.1) | over every fresh-evidence kind (Sight-reading, voice sight-singing, By ear, unseen blocks, Ear content items, review replays): a first contact is w = 1; w never exceeds 1 − R; w rises monotonically with Δ and falls with nS and with a clean last take; w < W_MIN → 0; a failed line-novelty check → 0; (v1.2) w ≤ 1 − R∞, so nSeff ≥ 4 (or a drill pass, REP learned, chunk practice) → 0, nSeff = 3 → ≤ 0.5; a transposed repeat has the same fp; a demo, listen, probe or Show me resets Δ and adds to nS |
| `am-fresh-elapsed` (v1.1) | grep guard + fixture: Δ is computed from `at` in ms; the freshness module never imports `sessionOf` or `localDayOf`; ten sessions in two days give the same w as two sessions in two days |
| `am-fresh-weighted` (v1.1) | `FRESH_PASS` uses nEff = Σw (the design effect included), the w ≥ 0.5 session spread and the fresh-majority rule; rounds of kind `fresh-items`, `unseen-blocks` and `ear-sprt` never contain a re-attempt |
| `am-ear-replay` (v1.1, v1.3) | iterating **every tag kind `questionTag` emits** (`choice:`, `topic:`, `abs:`, `slash:`, `tf:`, `nameseq:`, `seq:`, `singseq:`, `name:`, `song:`, `singsong:`, the run tags and every categorical kind): a review rebuild never reproduces the original stimulus; a kind that cannot vary writes `aided` trials; a kept exact replay writes `EarTrial.v × w` |
| `am-tiered` (v1.3) | `untieredAudit()` is empty for every counted family; an untiered exercise writes no rank record; no rank path reads `itemTier` |
| `am-frozen-w` (v1.3) | a stored attempt's w never changes when the book or the `seen` store changes later; a written pass record survives any later estimate; `seen.nS` after a two-device merge equals the sessions of the union of exposure times |
| `am-mem-probe` (v1.2) | over every module of §1.3.7: only `probePick` serves a re-attempt as a probe; probes never appear in rounds, level tests, games, warm-ups, piece-coach stages, assigned items or as a session's first item; per-session and per-week caps of §1.3.4 hold; a probe needs ≥ 2 matched new items in its session; the probe is unlabelled in the UI strings |
| `am-mem-update` (v1.2) | fixtures: with no events θ̂ = μ0, sd = τ; events whose old items score like new ones lower θ̂; events far above the baseline raise it; `ready` only at ≥ 8 events / 4 sessions / 3 bands and sd ≤ 0.9τ; a learner-chosen re-read writes no event; the inconsistency flag blocks any rise of credit; the result is identical on two devices after a merge, and after a reload |
| `am-mem-credit` (v1.2) | for every fresh kind: w uses θ_c = θ̂ + sd (clamped), never θ̂; w ≤ 1 − R∞; nSeff ≥ 4 or practised → 0; the 3 / 7-day floors hold for any θ; a reset never raises any w |
| `am-mem-one-engine` (v1.2) | grep guard: only `freshWeight` computes w and only `probePick` re-serves old reading / ear items; no module keeps its own re-read scheduler |
| `am-not-measured` | a microphone-only piano learner: Touch is `not-measured`, no radar point, outside the majority; a later MIDI level stays |
| `am-band` | Comping and Time apply the band step where a band-capable exercise sits in t's range; a speaker route shows the display waiver and never lifts `rankHW` |
| `am-subarea` | owner 2026-12-15: Technique ranks like every area; D1 blocks the level while a gating sub-area has no pass (tests/areaMeasureTechnique, tests/passByAverage) |
| `am-character` | two untagged pieces never meet the character condition |
| `am-legacy` | voice legacy records never make a tier above the migration snapshot ready |
| `am-no-zero`, `am-no-full-bar`, `am-never-falls` | no area row renders "0" after practice; bars ≤ 92 % below the top; no shown level falls across the migration or a failed round / refresh |
| `am-challenge-rises` | §2.7: served tier or tempo rises in every 14-day window while the level is held |
| `am-ids` | no level / item / axis / library id differs from HEAD |
| `am-docs` | every function name this spec cites exists in src (catches the next `axisRanks()`) |
| `am-module-coverage` | iterates every `ModuleKind` (key session, by topic, workout and each block kind, drills hub, path, teacher list, licks, Encore, piece coach, improvise, voice, Ear lesson, level test, round, My song, every game): each has a row in `MODULE_CREDIT` matching §3A.2, and every take writer in src passes through `creditOf` (grep guard: no other module writes `passLog`, `takeLog`, `channelLog`, `improvLog`, `EarTrial` or `stageAPass`) |
| `am-module-invariance` | for every `ModuleKind`, the same take fixture (item, verdict inputs, role) gives an identical `Credit[]`; only the logged `module` differs |
| `am-no-double-count` | for every module and take kind: ≤ 1 content credit and exactly one role per take; secondary measures never add an exercise or a key to breadth |
| `am-module-clean` | for every module, the verdict equals `verdictOf` with the §3.2 row of the exercise tier (no module-local threshold: the AUDIT-UNIFY §2 copies are gone) |
| `am-games` | no game writes evidence unless it is in `GAME_EVIDENCE`; a registered game's takes obey `am-fresh` and the cold cap |

### 7.2 Simulation (measure/sim, 400 synthetic learners per profile, 16 weeks, the real scheduler)

| Profile | Must show |
|---|---|
| **pass-rule gate (LIVE itemPass)** | a learner clean p = 0.3 of the time passes an exercise within 28 days at a rate ≤ 0.4; p = 0.5 → ≥ 0.75. Today's rule fails (1.00 at p 0.3); the itemPass fix must meet this before any phase ships |
| typical, per area | Spearman(true, shown) ≥ 0.85; bias ≤ 0.5 level |
| memoriser (By ear, the same phrases) | By ear does not rise (it rises today: a regression test of A6) |
| **freshness gates (v1.1)**, Sight-reading and By ear, true first-contact clean p ∈ {0.4, 0.5}, a re-read's clean chance p + R·0.9·(1 − p) (memory helps strongly) | (a) **daily memoriser**: reads 10 excerpts once, then re-reads the same 10 every session: never reaches the level in 16 weeks; (b) **weekly memoriser**: the same 10 every 7 days: never reaches it; (c) **spaced recycler**: a 40-excerpt pool cycled oldest first: P(level by week 16) ≤ the fresh-only learner's at the same p + 3 points; (d) **mixed**: half fresh, half recycled: no faster than fresh-only (median weeks ≥, rate ≤ +3 points) |
| **genuine reader (v1.1)**, p ∈ {0.75, 0.85} | (e) with re-reads added to the same fresh supply: median time to the level ≤ v1's (re-reads never slow a reader); (f) a sparse reader (1 fresh excerpt a week) with 1 re-read a week reaches the level at least as often as without |
| **returner (v1.1)** | an excerpt read once a year ago counts w ≥ 0.7; a phrase heard once 90 days ago counts ≥ 0.5 |
| **tiny-session farmer (v1.3)** | one take at 08:00, 10:00 and 12:00 (and every 2 h after) in an area: no session counts (< 3 takes, < 5 min), so the retry wait, the drill pass's 2 sessions, `FRESH_PASS`'s 3 sessions and Ear readiness do not advance; with ≥ 3 takes a sitting, the retry after a failed round still waits ≥ 20 h. False promotion < 10 % a year, as the borderline gate |
| **by-ear hearings (v1.3)** | a phrase heard 3 times and played once has nS = 1; its re-hearing weights equal §1.2.2's By ear rows |
| **per-learner memory (v1.2)**, 400 learners, true θ ~ N(0, 0.5²), the real `probePick` / `memEstimate` / `freshWeight` and caps, 12 weeks | (g) RMSE of R̂_u (θ̂) over Δ ∈ 1–90 d falls in every 4-week window, and at week 12 is ≤ 0.85 × week 0 for `mem:read` and `mem:byear` (≤ 0.80 × for learners with \|θ\| ≥ 0.5) and ≤ 0.75 × for `mem:ear` (**a guess**: extrapolated from the 8-probes-a-week toy run, 0.70 ×; no Ear-specific simulation yet, it is run in M9); (h) credit safety: over all probes, P(w > 1 − R_true + 0.1) ≤ 5 %; (i) the §1.2 gates (a)–(f) still pass with per-learner credit, including a memoriser with a true slow-forgetting θ = +0.5 a sandbagger who scores probes at π − 0.2, and (v1.3) a smart sandbagger who scores probes at π ± 0.05 (no memory shown, so θ̂ runs low): none reaches the level faster than the fresh-only learner, and the last one's credit never exceeds the θ_c = 0 curve before m is fitted; (j) probes are ≤ 20 % of each mode's served items in every week |
| line repeater (improvisation) | Improvisation held at Level 1 without unseen blocks |
| speed on easy material | Technique not above the content tier of what was passed (regression of A1) |
| one-sub-area pianist (scales only) | Technique held by the sub-areas with no pass (D1, owner 2026-12-15) |
| borderline learner (true cold clean p 0.5) | readiness + cold-takes round: false promotion < 10 % in any 365-day window (Ear's gate, applied to every round kind) |
| ready learner (p 0.85) | ≥ 90 % promoted within 14 days of ready |
| mic pianist; speaker-only comper; legacy singer | not-measured Touch; display waiver; no new tier from legacy |
| returner (90 days away) | levels unchanged; refresh offered; next round only after it |

### 7.3 Calibration: which numbers are guesses, and how they are fixed

| Number | Status | How it is calibrated |
|---|---|---|
| per-level timing (§3.2) | SPEC-COACH-2 §5's values, re-keyed; not validated per exercise tier | owner accounts: compare the verdict with the owner's own "clean / not" call on 100 recorded takes per tier band |
| slip allowance (1 per 32) | [J] | same, on long items (4-octave scales, études) |
| Touch percentile gaps | [J] | the owner plays each lens at intended p / mf / f; fit the gaps at the 10th percentile of his intended contrasts |
| By ear and sight 85–90 % | [J] | the two accounts' fresh attempts vs the owner's judgement; the simulation's reading/ear skill sweep |
| improvisation scores 0.6–0.7, novelty 0.8 | [J] | the owner's block takes: which ones he calls "a real new line" |
| voice in-band shares | [J] | the singing calibration sessions (calibration-sessions-plan) |
| round 2 of 3 / 3 of 4 | [J] | §7.2 borderline and ready profiles |
| refresh 60 days | [J] (Ear's A-EI-3 value) | the owner's results after real gaps; Psych. Bull. 2025 half-lives say 60 days is conservative |
| `COLD_GAP_H` = 2 h | [J] backed by §1.1 | the two accounts: clean rate of cold takes after a 2–4 h gap vs after ≥ 12 h; raise the gap if the short-gap takes are clearly cleaner |
| `FRESH_PASS` (P(p ≥ 0.6) ≥ 0.95, 8 attempts / 3 sessions) | simulated in SM §5.3 | unchanged; report P(pass) per tier from the accounts |
| freshness h0 (14 / 21 / 10 / 14 / 3 d), θn = 1, L, βload 0.3, pred 0.5, P 1.5 / 1.2 / 1.0, W_MIN 0.3 (v1.1) | [J], directions sourced (§1.2.1) | §1.2.7: re-serve arm on the two accounts, the memory-mixture fit, held-out log loss; floors 3 d (reading) and 7 d (By ear) without the owner's OK |
| per-learner memory: τ 0.5, W_POOL 0.3 / 0.6, m 0.8, φ 0.5, ρ 0.5, event half-life 180 d, ready 8 / 4 / 3 bands, careful side +1 sd, inconsistency −0.15 (v1.2) | guesses (§1.3.3) | §1.3.8: the population mixed-model fit on every learner's probes, first from the two accounts; the decile check; §7.2 (g)–(j) |

Process: a server script reads both accounts' synced rows (ids server-side only), computes every area under this spec,
prints old vs new per area, takes the owner's short judgement form ("which level does each area feel like"), fits the
[J] values as dated table changes with before / after numbers, re-runs §7.2, and ships only if no profile regresses.

---

## 8. Owner decisions (2026-12-09: all nine defaults accepted, with the session rule)

| # | Decision |
|---|---|
| Q1 | A ready area is confirmed by a 2-minute check of 3 already-passed exercises played cold: none failed, ≥ 2 clean |
| Q2 | The wait after a failed check grows (3, 6, 12 … practice sessions in the area), the same in every course including Ear |
| Q3 | On items over 32 notes, one recovered slip per 32 notes still counts as clean |
| Q4 | Sight-reading clean = no stops, ≤ 1 restart, ≥ 85 % of the notes |
| Q5 | Old voice passes keep their levels; one new clean take before they help a higher level |
| Q6 | Touch on microphone input shows "not measured" |
| Q7 | Improvisation from Level 2 needs one pass on unseen changes; a repeated identical line counts once |
| Q8 | After 60 days away, one short refresh check (never lowering) before the next level opens |
| Q9 | A game counts only where it is a real check on new material under the same clean rule (registered in `GAME_EVIDENCE`); every other game gives XP only |
| S | **Sessions, not days:** measurement counts sessions ≥ 2 h apart; calendar days only for the streak and the forgetting triggers (§1, §1.1) |

**v1.1 / v1.2 decisions (owner 2026-12-09):**

| # | Decision |
|---|---|
| Q-F1 | Re-reads count from the release (§1.2) |
| Q-F2, Q-F3 | Replaced by the learned per-learner memory model (§1.3): no fixed "never again" rule (a much-practised item stays near 0 through R∞), and quiet probes for every learner instead of an owner-only re-serve arm |

**Open for v1.2, each with the recommended default:**

| # | Question | Recommended default |
|---|---|---|
| Q-M1 | Does the one "Reset my pace" button also reset the memory estimate? | **Decided 2026-12-09 (owner accepted): yes, one control.** A reset can only make credit more careful, so it cannot be abused |
| Q-M2 | Does the learner see a line about their own memory (for example "You keep music longer than you did in March"), as `rateLine` does for pace? | **Decided 2026-12-09 (owner accepted): no.** Only the "How we measure" sentence and the per-item "met N days ago: counted X %" diagnostic. A memory number invites gaming and adds nothing a learner can act on |

---

## 9. Build order (agent-hours; my earlier estimates ran 4–7× long, these are adjusted down)

| Phase | Work | Est. |
|---|---|---|
| **M0** | Core: `sessionOf(takes, COLD_GAP_H)` (derived on read, qualifying-session rule) and every measurement `localDayOf` replaced by session counts **in the same change as the itemPass leak fix, shipped only when §7.2's pass-rule gate passes on the session version (v1.3)** (itemPass, readingPass / `FRESH_PASS`, promotion.ts, earLevel.ts readiness and cooldown, voicePasses, REP learned), `AxisCondition` list, `RoundKind` registry and `RoundRecord` store in promotion.ts, `retryWait`, passLog `click / lens / src` tags, the §5 step-1 `shownHW` snapshot (dry run on the two accounts), sweeps `am-one-engine`, `am-one-round`, `am-one-retry`, `am-never-falls` | 2.5 |
| **M1** | Technique group: `contentTierOf` in progressView, rung exercises + `rungBpm`, sub-areas + `techniqueRank`, the §3.2 per-level verdict rows, the cold-takes round for every drill-content area; `am-subarea`, `am-one-verdict` | 4 |
| **M2** | By ear fresh: `ear-fresh` t0/c0/b0, `freshEarAttempts`, `ear:` records, fresh-items round, the salted call (G3); `am-fresh` | 2 |
| **M3** | Improvisation: `improvLog`, unseen blocks as fresh passes, block tiers, `transfer` condition, line novelty, unseen-blocks round; `am-line-novelty` | 3 |
| **M4** | Time / Touch / Comping: `takeLog`, time cells, lens cells, Touch not-measured on mic, band condition + route; `am-band`, `am-not-measured` | 3.5 |
| **M5** | Voice: sung verdict table, cold-takes round, legacy handling, voice reading as fresh; `am-legacy` | 2 |
| **M6** | Ear alignment: `EarRound` as `RoundRecord`, `retryWait` in practice sessions, readiness in sessions, shared copy; Ear harness re-run (time gate) | 1.5 |
| **M7** | Sight-reading: `sight` profile and `c0` from it, `readingTier` + tempo factor (REP P5's reading part, if not already built) | 2 |
| **M8** | Repertoire character fix; refresh rounds (§2.6); offer-gate ceiling `max(level, ready) + 1` (A-AM-3) | 1.5 |
| **M9** | §7.2 simulation, the full sweep, calibration from the two accounts, one review round | 3 |
| **MC** | Module coverage (§3A): `creditOf` + `ModuleKind` + `MODULE_CREDIT`, route every take writer through it (key session, topic, workout, hub, licks, Encore, piece coach, voice, Ear, level test, rounds, My song, games), `GAME_EVIDENCE` per Q9; sweeps `am-module-*`, `am-games`. Built with M0 (the pipe) and filled per phase | 3 |
| **MF** (v1.1) | Freshness: `seen` store per fp `{first, last, nS, nSeff, lastVerdict, practised}`, `freshWeight()` (§1.2.2) with `pred` / `load` from `windowFeatures`, weighted `FRESH_PASS` (§1.2.4), per-exposure-session attempts in `freshReadingAttempts` / `freshEarAttempts` / blocks, Ear review new-seed fix + `EarTrial.v × w` (§1.2.6), re-attempt logging; sweeps `am-fresh-decay`, `am-fresh-elapsed`, `am-fresh-weighted`, `am-ear-replay`; the §7.2 freshness gates. Built with M2 / M7 on PM E0's fingerprint | 2.5 |
| **MM** (v1.2) | Per-learner memory: `Settings.learnerMemory` book (merge and reset on learnerRate's helpers), `memEstimate` (grid posterior), `probePick` (bands, information, caps, matching) in the one material supplier, `freshWeight` with θ_c and R∞, `EarTrial.tag` / `fp` / `probe`, the Settings sentence, the teacher-view mark; sweeps `am-mem-*`; §7.2 (g)–(j); the population-fit script | 3 |
| | **Total** | **≈ 33.5 agent-hours** |

**Order of value** (most visible and most wrong first): M0 + MC's pipe → M1 → M2 → M3 → M4 → M5 → M6 → M7 → M8 → M9. M9's
calibration can start on the owner's existing logs right after M1.

---

## 10. Amendments to other specs (applied when this spec is accepted)

| Id | Spec | Change |
|---|---|---|
| A-AM-1 | PM §2.1, §2.2, A-SM-4 | `axisRanks()` → "`courseAreas()` (progressView.ts), which runs `axisRankStageA()` per axis and `promote()` per area, then `instrumentAreaLevel()`". Stage A shown = max(`shownHW`, promoted level) |
| A-AM-2 | PM §3.2 conditions 3–4, §3.3 Retries | readiness n ≥ 20 in ≥ 3 qualifying sessions (fast learners via `earKnobs`: n ≥ 14 in ≥ 2), the 20 h retry floor; the cooldown 3·2^(k−1) counted in Ear practice sessions of the area (§2.5); the round in a later session than readiness; harness re-run as the gate |
| A-AM-3 | PM §15.2 (a) | an area's ceiling is `max(shownHW, rankHW, ready) + 1` (§2.7, v1.3) |
| A-AM-4 | SM §4.3, §4.6, §5.1–§5.3 | the evidence, conditions and rounds of §3; Technique's round; By ear as a fresh area |
| A-AM-5 | REP §2.5, §3.3, §3.4, §4.2 | learned = 2 clean runs in 2 sessions, one cold (the first run of the piece in a session, ≥ 2 h after its last take); the 120 % margin counts as both sessions; `READING_PASS` ≥ 8 attempts in ≥ 3 sessions; the reading round = the first 4 fresh attempts of a session; clean via the `sight` profile; retry by §2.5. REP §2.7's 8 weeks / R < 0.7 stay in calendar time |
| A-AM-6 | V2 §4.3 rules 2–3 | legacy records hold the migrated level only (§3.9); warm evidence = 2 passing takes in 2 sessions |
| A-AM-9 | SM §4.3, §5.1, §5.3; SPEC-SPIRAL-PRACTICE §4.2; the warm-up / measuring-take docs (owner Q44/Q46); ladder.ts `itemPass` doc comment | every "day" in the pass rule, cell pass, `FRESH_PASS`, cold take, margin, retention and measuring take reads "session ≥ 2 h apart" (§1); the itemPass leak fix (§6, §7.2) lands in the same change |
| A-AM-7 | AUDIT-UNIFY "Decided 2026-12-06" | rounds are "about 2 minutes" on instruments and voice, "about 3" on Ear (§3.10) |
| A-AM-10 (v1.1) | REP §3.1, §3.3, §3.5 | §3.1 "No repeat of that material ever counts again" → "a repeat counts partly, by freshness w (AREA-MEASURE §1.2); a much-practised item (R∞ ≥ 0.75: ≥ 4 exposure sessions, or learned) never, by §1.3.5". §3.3 the reading pass runs on weighted attempts: nEff = Σw ≥ 8, ≥ 3 sessions with w ≥ 0.5, fresh majority. §3.5 rows "the same excerpt again (any key): no" → "partly: w by §1.2 (0 inside about a week)"; "a fixed chart after ≥ 60 days (R3d): yes, once" → "w by §1.2"; "a memorised take": unchanged (much-practised → 0, §1.3.5). The reading round (§4.2) stays first contacts only |
| A-AM-11 (v1.1) | SM §5.3 R3d, SM-NOVEL-2; PM §3A.1 `channelSeen` | R3d's fixed 60 days becomes the §1.2 curve for every fresh kind; `channelSeen` (fp → last day) becomes the `seen` store (fp → first, last in ms, nS, last verdict, nSeff, practised; v1.2 §1.3.9) |
| A-AM-12 (v1.1) | PM §3.2a, §3A.1 (Ear trials) | a review rebuilds a topic item from a new seed (A14); an exact replay or a long / pool item writes `EarTrial.v × w` (§1.2.6); readiness n = Σ v·w |
| A-AM-13 (v1.2) | RESEARCH-LEARNING-RATE §3 (the learnerRate design); storage/progress.ts settings sync | a second synced book, `learnerMemory`, beside `learnerRates`, with the same merge and reset; "Reset my pace" clears both (Q-M1) |
| A-AM-14 (v1.2) | PM §3.2a `EarTrial`; SPEC-TEACHER-VIEW take detail; SPEC-DAILY-ALLOCATION reading / ear segments | `EarTrial` gains `fp?`, `tag?`, `probe?`; the teacher take detail shows "met N days ago: counted X %" on a re-attempt; probes come out of the mode's own served items (no extra minutes, never in DA's round blocks) |
| A-AM-8 | PM §3.2 R-game; AUDIT-UNIFY §2 | per Q9: registered games may write evidence through `creditOf`; the per-module verdict copies listed in AUDIT-UNIFY §2 are removed by `am-module-clean` |
---

## Amendments from the piano-depth sections (v1.4, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **§3.6 (T §13).** `takeLog` gains the shadow fields `t1…t7` (SPEC-TIME-DEPTH §5.3), beside VL's `{k, load, rho, combo}`.
- **§3.7, Touch (B §B9).** The code's velocity needs (B M1) are the rule. The percentile numbers become logged review targets.
- **§3.7, Pedal (SPEC-PEDAL §13).**
  - "Within ½ beat … no blur over ¼ beat" becomes the code's rule: drill windows in ms, and ±½ beat on pieces and reading.
  - "CC64 40–90" becomes the device's half zone (SPEC-PEDAL §3.5).
- **§3.8, Comping (D §9).** The comping feedback measures are logged in shadow, with the ms line derived from `COMP_WIN`. The verdict does not change.
