# SPEC — Ambient evidence: every measured signal reaches an area (v2, 2026-12-11)
Doc status: draft — v2: owner Q1–Q4 answered and folded in (early offer 4 weeks in shadow then numbers to the owner; Ear answer speed stored and shown only; drum accents and ghosts → Rudiments; echo games on a new generated phrase count as By ear fresh items under three conditions, §6.6, not a Path tick); variants moved to SPEC-VARIATIONS v1, piece-derived round items to SPEC-CONTENT-GAPS v2 §7–§8; build chunks AE1–AE9; red-team rounds 1–2 applied, no open owner questions; spec only, no product code (2026-12-11)

**Why (owner, 2026-12-11).** Timing is measured on every MIDI take, but piano Time ranks only from its 14 Time
exercises; every other take's timing is used for that take's verdict and then thrown away. The same holds for velocity
and Touch. Asked: a thorough check of every parameter the app can measure, in more takes than currently count, so that
no measured signal is discarded when ranking. Measure first.

**Reads with:** SPEC-AREA-MEASURE v1.3 (the one engine, §2–§3), SPEC-SKILL-MAP v7 §3.0 and §5.1–§5.3 (secondary
measures, time cells, lens cells, novelty), SPEC-SKILLS-FIX v2 (round records, the round planner, K-chunks),
SPEC-REPERTOIRE-READING (transfer records, `velMap`), SPEC-VARIATIONS v1 (one variation layer: dynamics, displacement,
articulation, swing, hand split; a variant take writes an L2 cell, never form), SPEC-CONTENT-GAPS v2 §7–§8 (pieces as
evidence for every area; piece spans as round items: the L2 side of piece takes, this spec keeps the L1 side). Course
order everywhere: piano, ear, voice, guitar, drums, bass.

**v2 changes (owner answers, 2026-12-11).** Q1: the early offer runs 4 weeks in shadow, then its numbers go to the
owner (§7.3). Q2: Ear answer speed is stored and shown only, decided after 4 weeks (§6.7). Q3: drum accents and ghost
notes count toward Rudiments (§6.5). Q4 **changed from the default:** an echo game played on the instrument with a new
generated phrase counts toward the By ear **rank** as a fresh item when the phrase was never heard, the replays stay
within the By ear drill's limit and the phrase gets a tier by the By ear drills' tiering; otherwise it is everyday
form only (§6.6). Area evidence is not a Path tick: games still never tick the Path (§6.6).

---

## 0. Summary

### 0.1 What the code does today (measured, not assumed)

- **≈ 250 per-take or per-answer metrics** are computed across **16 modules** and **9 input paths** (§1; the full
  inventory is Appendix A).
- **≈ 60** of them are kept anywhere. **≈ 25** are synced for every account. The rest are kept only on the device, only
  for the two calibration accounts (`TAKE_DETAIL_ALL_USERS = false`, cloud/calibUpload.ts:138), or not at all.
- **Only 9 kinds of value reach an area's rank** (§2):
  - the take's verdict and tempo, through its own item's pass, in its own family's area;
  - four cross-area paths: piece-passage transfer records (`xfer:`), the Sight-reading pool, the side credit, and Ear trials;
  - the best vocal take's metrics, through the voice level pass;
  - round-take verdicts;
  - fresh first-contact flags.
- **A timing or velocity figure never reaches any area other than its own item's area.** And there it arrives only
  folded into clean / almost / not.
- **The "ambient" design already existed on paper, but was never built.** SPEC-SKILL-MAP v7 §3.0 and §5.1 specify:
  - a per-course `takeLog`;
  - Time cells from thinned-click takes;
  - Touch lens cells;
  - an every-take "current form" line;
  - a By-ear secondary pool.

  SPEC-AREA-MEASURE §3.6–§3.7 repeats them. A grep finds no writer for `log:take`, `cell:` or a form (only the
  item-level `takeLog` of take times exists, types.ts:1272). Even as designed, full-click takes (the large majority)
  made no Time cell: SM §5.1 says "`all` is not a cell".

### 0.2 The proposed model in 10 lines

1. Every area has three layers: **L1 ambient form**, **L2 announced evidence**, and **L3 not measured**.
2. **L2 decides rank, unchanged.** That covers item passes, cells, transfer records, fresh passes and the promotion round, through `promote()`. The pass rule is frozen.
3. **L1 is one number per area:** the **form band**. It is a timing (or touch, or pitch) precision band, computed from every eligible take of any module. It is counted in merged sessions (never days), judged with the analyser's own limits, and below the learner's own ceiling.
4. **Hold (built):** while form confidently contradicts a ready tier, the *automatic* round offer waits. The wait is bounded at 6 qualifying sessions per tier, ever. It is a planner-only rule: "Check now", `roundCountsNow` and `promote()` do not change.
5. **Early offer (specified; owner Q1: 4 weeks in shadow, then the numbers go to the owner):** at T2–T3, with 2 drill passes and confirming form, a round of 2 passed + 1 unpassed exercise. Through an explicit, sticky `early` input to `promote()`, never through the sliding form.
6. Form never promotes, never lowers a level, never touches an item pass, a tempo, XP, a badge or the path.
7. **Orthogonality:** each signal has ONE ambient owner area, and an area's own families' takes never feed its own form. A take that writes anything `itemPass`, a transfer record or a fresh attempt reads never counts as form, so L1 ∩ L2 within a take = ∅.
8. **Storage:** one synced row per area of per-session aggregate counts (≈ 1 kB per area, no raw notes). `EarTrial` gains `ms`.
9. **Transparency:** SKILLS-REFERENCE gains a "measured always / in announced takes / overlap within a take" table per area. A sweep test fails on any computed metric that no area consumes and no allow-list entry explains.
10. **Build order:** piano Time and Touch first, then Ear fluency (stored and shown only), then voice (shown only until its round exists), guitar, drums and bass; echo-game fresh items (AE9) after AE3.
11. **Echo games (owner Q4):** a new, tiered, never-heard phrase played on the instrument within the By ear replay limit is an **L2 fresh attempt** of By ear, exactly as a By ear drill item; every other echo take is L1 display. It never ticks the Path.

### 0.3 Why not "ambient = a partial pass weight" (the alternative the owner named)

The code already has a partial-weight mechanism: transfer records count `XFER_WEIGHT` = 0.5 in breadth and never stand
alone (axisRank.ts:49, :134–141). A second weighted source in the breadth sum would make one more path into rank. Each
such path has needed its own guard (fix 1, the keys rule, `countsForRank`). Ambient takes also differ from transfer
records in kind. A transfer record is a clean run of a figure at a tempo, so it is a pass-like event. An ambient take is
one sample of a continuous statistic. Samples belong in an estimator, and the form band is that estimator.

The estimator is used where it is safe:
- **To delay an automatic offer.** That is planner-only, bounded, and always overridable by the learner.
- **To bring an offer forward.** That changes readiness and the round's composition, so it goes through an explicit
  sticky input and ships in shadow first (§7.3).

The round, which is announced, cold and compositional, keeps deciding rank.

---

## 1. The signal inventory (summary; Appendix A has every row)

Counts are metric names as computed; "kept" = stored anywhere; "synced" = synced for every account.

| Input path · module | Computed in | Metrics | Kept | Synced (all users) | Reaches an area |
|---|---|---:|---:|---:|---|
| MIDI keys · every drill module (By key, By topic, workout, path, licks, Encore runs, list runs) | drills/analyze.ts `analyzeTake` (:722–1557), touch.ts `analyzeTouch` (:1048) | 33 + 21 touch | 12 (`ItemState.ewma`, `history`, `passLog`, `cold`, `takeLog` times) + device traces | 8 | verdict + bpm → own item pass only |
| Mic keys | micTouch.ts (:122–238), analyze.ts mic thresholds | 3 + core | core only | core | same; `nc` takes kept out of passLog |
| Guitar / bass (mic or MIDI) | guitarAnalyze.ts (:502–1305), bassAnalyze.ts | 13 guitar + 24 bass | core; guitar extras in opt-in GC log | core | same |
| Drums (MIDI) | drumAnalyze.ts (:78–565), drumChoke, drumSplash | 35 | hitRate→acc, SD, cv | 3 | same |
| Special graders (harmony, free comping, ct-free, prog, voice leading) | harmonyGrade.ts:67, freeCompAnalyze.ts:30, ctFreeAnalyze.ts:113 | 4 + core | verdict, acc, bpm | 3 | same |
| Diagnosis (every void or not-clean take) | diagnose/index.ts:20, rhythm.ts:85, octave.ts, fast.ts:183 | 7 | case; `sideLog` | `sideLog` | side credit → a sibling item (credit.ts:18) |
| Piece coach | piece/judge.ts:83, rubato.ts:28, continuity.ts:28, recovery.ts:49, waitTake.ts | 17 | `PlanState.log` (tempo, acc, clean, bars, stops, u …) | yes (`toneturn_piece_state`) | Repertoire; `xfer:` → Technique / Solo / Touch (0.5); reading pool (first read) |
| Level test | levelPlacement.ts, ladder.ts:494 | verdict, bpm | `ItemState.test`, `ax:` starts | yes | placement only |
| Ear quizzes and exam mode | game/controller.ts (:670–1423), scoring.ts, earWriters.ts:51–86, fluency.ts | 10 | `items[].score`, `timeMs` (results table); `EarTrial` (no time) | yes | Ear level (score, aided, k, cold) |
| Rhythm reading in Ear | rhythm.ts:331–347 | 5 | `<id>:timing` precision item; groove fingerprint on device | partly | Ear Rhythm via trials (score only) |
| Sung answers (Ear) | sing.ts:23–48, sungWindows.ts:28–102, singPulse.ts:51–63 | 8 | folded into score; per note cents → calibration accounts only | no | Ear (score only) |
| Voice trainer | vocal.ts:578–1866, voiceTime.ts:126–195, voiceGrade.ts:241–742 | 35 | **best take per item**: `VocalTake.m` + `items[].m` | best take only | voice levels (warm pass) |
| Games (16 graded) | rush.ts:462, instGames.ts:290–591, riffEcho.ts:171, drumGames.ts:330, bhInTime.ts:239, transcribeRace.ts:180–325 … | ≈ 30 | right / wrong / accuracy / best | best score | none (rating, XP, game tier) |
| Improv studio + debrief | improvRules.ts:349–373, improvPhrasing.ts:58–133, rotationSheet.ts:274, soloChorus.ts:206 | 9 | take score; `inSet` in snapshot | partly | none (K9 pending) |
| Calibration | latency.ts:18, guitarCalib.ts:18–72, encore/calibration.ts (not called) | 5 | device settings | no | none (device property) |
| My song | mySong.ts, voiceMySong.ts | analysis only, no skill metric | recordings | opt-in | none |

**Size:** ≈ 250 metrics × 16 modules × 9 input paths. The sparse matrix has ≈ 610 populated (metric, module) cells. Of
those, ≈ 95 cells reach an area at all, and every one of them through a verdict or a pass event. Not one cell reaches an
area as a continuous statistic.

**Metrics that do not exist** (checked):
- the fingering actually used;
- pitch in cents for piano or guitar notes (only guitar bend and vibrato, and fretless or upright bass);
- reaction time to the first played note;
- a first-sight flag on the take itself (only `channels[...].t0/c0/b0`);
- a vowel or formant;
- swing and register range in the improv studio;
- an onset SD in Riff Echo and Playback (only `meanOffsetMs`).

---

## 2. What feeds an area today (the consumption map)

| Path into rank | Code | What it carries | Areas |
|---|---|---|---|
| Item pass | ladder.ts `itemPass` via progressSources.ts:117 `stageAPasses`, progressView.ts:231 `instrumentRows` | clean measuring takes at ≥ `PASS_SHARE` (0.95) of target in 2–3 independent sessions; `passLog` entries tagged `click / lens / src / band` | the item family's **primary** area only (`rankAreaOf`) |
| Technique rungs | progressView.ts:276–290, techniqueAreas.ts `rungBpm` | the same pass at a rung tempo | Technique |
| Transfer records | library/transfer.ts, repertoireArea.ts `transferPasses`, axisRank.ts:134 | a clean passage of a technique / control figure inside a piece run, 0.5 in breadth, never alone | Technique, Solo piano, Touch (`control`) |
| Fresh attempts | measure/readingRank.ts, readingPool.ts, progressView.ts:493 `readingRow` | first contact on `page-sight` / `ear-fresh` of READ / EAR families; piece first reads; library excerpts | Sight-reading; By ear (own families only, no secondary pool) |
| Side credit | diagnose/credit.ts | a void take that re-grades clean as a sibling → `sideLog` on the sibling | the sibling's own area |
| Round records | promotion.ts `recordTries`, areaRound.ts | verdicts of announced round takes | every area |
| Ear trials | earWriters.ts:51–86 → earLevel.ts | score `s`, `k`, `aided`, `cold`, `inRound`: **no time** | the 6 Ear areas |
| Voice passes | voicePasses.ts:58–134 | a passed vocal level (best-take metrics) | the level's voice area |
| Learner rate (pace only, never rank) | mastery/rateEvents.ts | cold tempo per item and Ear day accuracy | pacing |

No other module derives a level: the `am-one-engine` sweep, SPEC-AREA-MEASURE §2.2.

**Side finding (not this spec's scope, flagged for the owner's ledger):**
- rateEvents.ts:9 still pairs cold takes on "different days (≥ 8 h apart)".
- `EarTrial.cold` is "first 5 per exercise per 8 hours" (earLevel.ts:141).

Both predate sessions-not-days (2 h, `COLD_GAP_H`). They are listed in §12 so the sessions sweep (`am-sessions`) can be
pointed at them.

---

## 3. The gap list (signals measured on more takes than count), ranked by evidence discarded

The take share is estimated from the exercise share. The DB check was schema-only, so the share of practice takes was
not read. "Exercises with the signal" counts the non-Repertoire exercises (SKILLS-REFERENCE summary) whose takes compute
the signal; "ranked" counts the exercises in the area itself.

| # | Signal → natural area | Exercises with the signal / ranking it | Discarded share | Kept today? | Mic? | Disposition |
|---|---|---|---:|---|---|---|
| G1 | **Onset timing (`timingSD`, `cvR/L`, `drift`) → piano Time** | ≈ 729 timed / 14 | **≈ 98 %** | `ewma.sd` and `ewma.cv` (smoothed, per item); per take: calibration accounts only | yes, at low density (§9) | **L1 form** (§6.1). Thinned-click takes: SM time cells (L2, a later chunk, §12) |
| G2 | **Velocity evenness (`velSD`) and contrast (`bandHit`, `accentGap`, hairpin slope) → piano Touch** | ≈ 726 MIDI / 17 | **≈ 98 %** | `ewma.vsd` only when `vsdGraded` | no | **L1 form** (§6.2), MIDI only. Lens takes: SM lens cells (L2, later) |
| G3 | **Ear response time `timeMs` → fluency (Ear areas)** | every button, voice and sung answer / 0 | 100 % (stored, unused for level) | yes (results table) | n/a | add `ms` to `EarTrial`; **display + calibration only** (owner Q2: decided after 4 weeks of data) |
| G4 | **Sung pitch (cents) in non-Pitch voice items and in Ear sung answers → voice Pitch** | 124 voice exercises + Ear sing topics / 40 | ≈ 76 % of voice; all of Ear | best take only; per note on calibration accounts only | mic only (native) | **L1, display only** until the voice round exists (§6.3) |
| G5 | **Sung onset timing → voice Time** | timed sung items in Pitch, Range, Improv, Sight-reading / 21 | ≈ 80 % | `feelMs` / `feelSd` best take | mic only | **L1, display only** (§6.1) |
| G6 | **Guitar timing → guitar Time** | ≈ 348 / 19 | ≈ 95 % | core `ewma` | yes (mic is the main input) | **L1 form** |
| G7 | **Drum per-limb timing → Grooves; dynamics (`velCv`, `accentGap`, ghost) → no area** | 133 non-groove timed / 96 groove; dynamics on 229 / none | ≈ 58 % timing; 100 % dynamics | 3 core fields | MIDI kit only (owner's setup) | timing **L1 → Grooves**; dynamics **L1 → Rudiments** (owner Q3: yes) |
| G8 | **Bass timing / pocket (`pocket`, `barDrift`, `kick lock`) → Time & groove** | 329 / 100 | ≈ 77 % | none of `BassMeasures` | yes (mic thresholds) | **L1 form** |
| G9 | **Piece coach: timing (`timeSev`, rubato `jitter`), articulation (`kot`/`kdr`), pedal, hand balance (`melody`, `hands.diff`) → Time, Touch** | every piece take / only control-figure `xfer:` | ≈ 90 % of piece takes | `log` keeps tempo, acc, bars; not timing or touch | timing yes; touch no | **L1 form** (Time: non-rubato pieces; Touch: MIDI) |
| G10 | **Licks, Encore runs: timing, touch → Time, Touch; rate figures → Technique** | all lick takes / 0 (licks are Repertoire) | 100 % | IS core | timing yes | timing and touch → **L1**; rate figures → `xfer:` (L2, AE6) |
| G11 | **Echo games (Riff Echo, Playback, Sing Back) → instrument By ear** | every game take / 0 | 100 % | score only | yes | **L2 fresh attempt → By ear rank** when new, within the replay limit and tiered (owner Q4, §6.6); otherwise **L1 display** |
| G12 | **Improv studio: note choice → Improvisation; timing → Time** | every studio take / 0 | 100 % | take score | timing weak | note choice: K9 (`blk:`, L2); timing: **allow-list** until a grid statistic exists (§6.8) |
| G13 | **Tempo reached in non-technique families → Technique** | every take | — | `cleanBpm` | — | **allow-list**: content tier ≠ speed (skill-map decision 1). Exception: rate figures in licks and heads via `xfer:` (AE6) |
| G14 | **First-sight plays of novel non-reading items → Sight-reading** | chart / head at sight; level-test `sight` | small | `channels.page-sight` | — | already L2 (pool) for pieces and excerpts; SM secondary pool for charts stays K-scope; no L1 (fresh is binary) |
| G15 | **Comping / voicing correctness inside pieces → Harmony / Comping** | piece takes | — | bars | — | **allow-list for the played notes** (they test reading, not building from symbols); the score's harmony becomes symbol-only Harmony items in SPEC-CONTENT-GAPS v2 §7.1 (L2, not form) |
| G16 | **Ear melodic dictation → instrument By ear** | Ear dictation | — | score | — | **allow-list**: answered on buttons, not produced on the instrument; it feeds Ear Melody already |
| G17 | **Hand balance (`hands.corr/diff`, `melody`) → Touch** | MIDI two-hand takes with a melody hand | 100 % | no | no | **L1 (Touch)**, only where a melody hand is declared |
| G18 | **Learning-rate / forgetting models ← ambient** | — | — | — | — | **allow-list (v1)**: rate events are per item; form is per area, and feeding it would count one take twice |

**Ranked by what is discarded (rough, take volume × share):**
1. G1 piano timing;
2. G2 piano velocity;
3. G3 Ear response time;
4. G9 and G10 piece and lick timing and touch;
5. G4 and G5 voice pitch and timing;
6. G6 guitar timing;
7. G7 drums;
8. G8 bass;
9. G11 echo games;
10. G17 hand balance;
11. G12 improv timing.

G13–G16 and G18 are deliberate allow-list entries.

---

---

## 4. The three-layer model

| Layer | What | Decides | Never |
|---|---|---|---|
| **L1 ambient form** | every eligible take of any module (§5) through its area's form statistic (§6) | (a) **hold**: the automatic round offer waits while form contradicts the ready tier (planner-only, bounded); (b) **early offer** at T2–T3: shadow first, owner Q1 | promotes; lowers; touches an item pass, a tempo, XP, a badge, the path; blocks "Check now" |
| **L2 announced evidence** | item passes, rungs, transfer records, fresh attempts, rounds; later SM cells (thinned click, lens) | **rank**, through `axisRankStageA` + `promote()` (unchanged) | — |
| **L3 not measured** | an area, signal or band the input cannot judge (§9; SPEC-AREA-MEASURE §2.8) | shows "not measured" or "measured up to …" | a guessed level or band |

**Announced** means the learner was told what is judged before the take: the brief, a lens, a thinned click, a round,
or a dose. A thinned-click take is announced Time evidence, so SM's time cells are L2. A full-click scale is not, so its
timing is L1.

**Why a hold and not a weight.** The owner's principle is that everyday performance should count. The strongest honest
use of a noisy everyday statistic is to *not ask yet* when it plainly disagrees with what the dedicated evidence says.
Asking costs the learner a round, and a failed round starts a retry wait (`retryWait`, promotion.ts:100). A hold that
spares a likely-failing round is a gain for the learner. A bounded hold costs at most a few sessions.

---

## 5. Which takes count, and the anti-redundancy rule (orthogonality)

### 5.1 Eligibility (a take enters L1 only when all hold)

| Rule | Content | Why |
|---|---|---|
| **O1 one owner** | each signal (registry §10) names ONE ambient area per course; the sweep fails on a second | one timing figure feeding Time **and** Grooves **and** Technique would triple-count one skill |
| **O2 never its own area's family** | the takes of an area's own L2 families never feed that area's form: Time families → not Time form; `control` and `k-pedal` → not Touch form; voice Pitch levels → not Pitch form (SM §3.0 rule 4) | the area's own exercises are already counted as content |
| **O3 never an L2 write** | a take that writes anything L2 reads is excluded: a `passLog`, `cold` or `checks` entry (everything `itemPass` reads), a `sideLog` entry, a transfer record, a fresh or pool attempt, a round take. **Cost:** an item's first take in each session (its cold entry) never counts as form | **L1 ∩ L2 within a take = ∅ by construction**: no take is counted twice |
| **O4 below the learner's own ceiling** | the item has a clean take ever (`cleanBpm > 0`), so the first contacts and early learning of new material are out; plus the item's first `ACQ_SKIP` = 3 takes ever are out; and `u = bpm / cleanBpm ≤ U_AMB = 0.85`. Pieces: u = the take's tempo ÷ the piece's best clean-run tempo | at the technique edge, timing error is technique error. Warm-up takes (owner Q44: 80 % of the last tempo, u ≈ 0.8) are the typical eligible take |
| **O5 notes before timing** | accuracy ≥ 0.8; ≥ 8 matched onsets (≥ 12 notes for velocity); not a void; not `nc`; not `latUncal`; not `notesOnly` (piece judge.ts:91) | note errors and uncalibrated latency must not leak into Time or Touch |
| **O6 not someone else's channel** | excluded: fresh first contacts, the level test, untimed and rubato takes, untimed stages, the improv studio (§6.8) | they belong to Sight-reading, By ear, placement and Improvisation |

### 5.2 The per-take judgement (Time; one function with the verdict)

`timingLimits(drill, nps, {mic, gradeTier})` is **extracted** from analyze.ts:1015–1038 (today inline). It is the one
function both `analyzeTake` and form call. Form never copies a threshold. It returns `{sd, cv}` with today's exact
behaviour:
- the share `tierTiming(gradeTier)` times the written gap `ioiMs`;
- the floor (12 ms MIDI, 28 ms mic) and the 45 ms cap;
- the CV floor;
- the slow-tempo share `SLOW_SD_SHARE` from 1 s gaps.

```
bands B0..B3 = gradeTier 1, 3, 5, 8   (tierTiming's four steps: 12 / 9 / 7 / 5.5 % of the gap)
lim_b(x)     = timingLimits(drill(x), nps(x), {mic: src(x) === 'mic', gradeTier: tb})
sd*(x)       = sqrt(max(0, timingSD(x)² − σ_in²)),  σ_in = 2 ms MIDI, 10 ms mic  [J] (analyze.ts:553–557: ~10 ms frame spread)
tol(x)       = tierOfNps(nps(x), inst)          (tierBounds.ts; pieces: the passage's nps)
evaluable(x, b) = b === 0  ||  (tol(x) ≥ lo(b)  &&  lim_b(x).sd ≤ DISC · lim_{b−1}(x).sd)   // the band discriminates here; DISC = 0.85 [J]
meets(x, b)     = evaluable(x, b) && sd*(x) ≤ lim_b(x).sd
                  && (cvR/cvL graded ? max(cvR, cvL) ≤ lim_b(x).cv : true)
                  && x.drift === null                       // analyze.ts:1422: no rush / drag named
                  && (goal.swing ? swing factor not failed : true)
```

The **difficulty** rule is twofold:
- **Shares of the written gap.** A fast passage gets a short absolute window and a slow one a long window, so hard
  material is not penalised.
- **Density floor `tol ≥ lo(b)`.** A slow, easy take cannot claim a high band.

The discrimination rule makes a band unmeasurable, never failed, where the analyser's floor or cap leaves two bands
less than 15 % apart.

**Reachable bands** (from `tierBounds` and the floors; asserted by `ae-band-reachable`):

| Instrument · input | B0 | B1 (T2–3) | B2 (T4–5) | B3 (T6–8) | Displayed cap |
|---|---|---|---|---|---|
| Piano · MIDI | ✓ | nps 2.35–8.5 | nps 3.6–6.4 | ✗ (T6 needs ≥ 5.0 nps, a gap ≤ 200 ms, where B3 sits at the 12 ms floor, within 15 % of B2) | "measured up to Levels 4–5" |
| Piano · mic | ✓ | nps 2.35–3.6 | ✗ (needs a gap ≥ 366 ms but T4 density ≤ 278 ms) | ✗ | "up to Levels 2–3" |
| Guitar · MIDI | ✓ | nps 2.35–8.5 | nps 2.93–6.4 | nps 3.97–4.95 (narrow) | Levels 6–8 |
| Guitar · mic | ✓ | nps 2.35–3.6 | ✗ | ✗ | Levels 2–3 |
| Bass, drums, voice | one band: the course's own fixed limits (`bassThresholds`, drum limits, `VOICE_TIMING`; tierTiming does not apply to them, analyze.ts:1021) — "steady at the course's limit", mapped to B1 | | | | Levels 2–3 |

Form is therefore a **pulse-precision band, not a Time level**. It speaks to Time's T0–T3 content (steady pulse, full
click). Above that, it can only say "everyday timing is not even steady at Levels 2–3". That is the hold's case (§7.2).

### 5.3 Orthogonality: the acceptance tests

1. **`ae-orthogonal-sim`** (necessary, not sufficient). Use the measurement harness (measure/sim), with independent latent θ_time, θ_tech and θ_touch. Takes come through the real `analyzeTake` fixtures; form comes from the real function.
   - **Pass:** Spearman(form_Time, θ_time) ≥ 0.6.
   - **Pass:** |partial ρ(form_Time, θ_tech given θ_time)| ≤ 0.1.
   - The same two checks for Touch.

   This proves the normalisation (O2–O4 and the gap shares) removes the tempo and technique confound in the generator.
   It cannot prove independence in real learners, whose abilities correlate.
2. **`ae-validity-real`**. Runs on the calibration accounts' traces after AE3 has written 4 weeks of buckets in shadow.
   - **Convergent:** form at band(t) predicts the outcome of Time-family cold takes and Time rounds at t: AUC ≥ 0.65.
   - **Incremental:** adding form to the Technique level improves that prediction by ΔAUC ≥ 0.03.

   If either fails, form is still shown, but the hold stays off for that area and the registry entry carries the
   failing numbers. The threshold is never loosened to pass.

---

## 6. Per area: the form statistic

Every area uses §7.1's window and band rule. Only the per-take judgement differs. Eligibility is §5.1.

### 6.1 Time: piano, guitar, bass (Time & groove), drums (Grooves), voice (display only)

- **Per take:** `meets(x, b)` of §5.2.
- **Bass:** its own limits, with `pocket` and `barDrift` (bassAnalyze) as drift.
- **Drums:** the worst limb's SD against the drum limits (owner Q3 does not change Time).
- **Pieces:** non-rubato pieces only (`!flex`), using the onset statistic the piece judge already computes.
- **Voice:** sung onsets against `VOICE_TIMING`. **Display only until the voice round exists** (`ROUND_PENDING['voice:*']`, promotion.ts:93): there is no round offer to hold.

### 6.2 Touch: piano, MIDI only

The device map is `velMap`, per MIDI device. It needs ≥ `VEL_MAP_MIN` notes (velMap.ts:10, today 200; the constant is
imported, never copied).

| Sub-signal | Takes | Per-take judgement at band b (percentile points on the map) | Bands reachable |
|---|---|---|---|
| evenness | no dynamics marks or accents in the goal, ≥ 12 notes | per-hand SD of velocity percentiles (each hand's first note dropped) ≤ `EVEN_PCT[b]` = 16 / 12 / 9 / 7 **[J]** | B0–B3 (velocity has no timing floor; density floor `tol ≥ lo(b)` still applies) |
| contrast | marked p / f, a hairpin or accents in pieces and marked licks (lens drills are L2 cells, not here) | SPEC-AREA-MEASURE §3.7's clean table at the band's top tier | B0–B3 |
| balance | a declared melody hand (pieces, melody-with-chords) | melody − accompaniment ≥ 8 (B2), ≥ 12 (B3) (§3.7's voicing row) | B2–B3 |
| articulation | marked staccato / legato | `kdr` ≤ 0.6; legato overlap ≥ 0 (§3.7 row 0–1) | B0–B1 |
| pedal | marked pedal (CC64) | §3.7's pedal row | B2 |

A take contributes one judgement per sub-signal present. Form pools the judgements. O2 applies: `control` and
`k-pedal` takes are excluded. `EVEN_PCT` is the only new table. It is calibrated from the calibration accounts' per-note
velocities (TR `nl.v`, already uploaded for them).

### 6.3 Voice Pitch (mic; display only until the voice round exists)

- **Per sung note** held ≥ 150 ms: |median cents error|.
  - Ear sung answers are scored against the singer's own tuning (sungRule.ts:41, `ownTuning: true`), so for them use the interval-relative error, the Ear grade's own correction.
- **Per take:** the share of notes within `PITCH_BAND_CENTS[b]` = 50 / 40 / 30 / 25 ¢ **[J]**, judged at band b; the band needs that share ≥ 0.9.
  - The band cents are tighter than `PASS_CENTS` (60 / 65 ¢, vocal.ts:393). The pass cents do not change with difficulty, so on their own they would measure only density.
- **Exclusions:** AGC takes, octave errors, and the takes of voice Pitch levels (O2).
- **Ear sung answers:** they count only when the voice course is started. An Ear-only learner gets no voice row.

### 6.4 Voice Expression and control

Allow-list in v1. Best-take grading covers it; non-best stability is mostly warm-up noise. Revisit with AE8's data.

### 6.5 Drums dynamics (MIDI kit; owner Q3: Rudiments)

`velCv`, `accentGap` and the ghost-note level come from every groove, fill and coordination take. They go to Rudiments
form (owner Q3, 2026-12-11). The bands are accent gap ≥ 8 / 12 / 16 / 20 velocity-percentile points **[J]**, on a per-pad
velocity map.

### 6.6 Instrument By ear (echo games; owner Q4, changed from the default)

**Owner Q4 (2026-12-11):** an echo game played on the instrument (Riff Echo, Playback; Sing Back is sung, see "Which
course" below) with a **new generated phrase** counts toward the **By ear rank** as a fresh item, the same as a By ear drill item, when **all** of
these hold:

| # | Condition | How it is checked |
|---|---|---|
| E1 | the phrase was never heard before | the key-relative fingerprint (AM §3.4 `seen`, `patternIdOf`) is in no item, game or round record of the course; a phrase heard in another key before is a forfeit, as for drills |
| E2 | the replays stay within the By ear drill's limit | hearings before the take ≤ AM §3.4's table for the phrase's tier (up to 3 at Levels 0–3, 2 from Level 4); no demo, no notation, no "Show me" |
| E3 | the phrase gets a tier from its difficulty, by the By ear drills' tiering | `phraseTier(phrase, inst)` (new, pure, `src/engine/measure/phraseTier.ts`): per feature (length in notes and bars, range, largest interval, chromatic notes, rhythm values and syncopation) the lowest By ear tier whose levels' generator envelope admits it; the phrase's tier is the **maximum** over features. The envelopes are read from the By ear levels' own specs (`k-ear`, `k-phrase`, `g-ear`, `g-phrase`, `b-ear`, `b-phrase`, `d-ear`), never copied. Heard slowed below 0.75× → tier − 1 (AM §3.4) |

**Then** the take writes a fresh attempt exactly as a By ear drill item's first contact: `t0 / c0 / b0` on **its own
item**, one per phrase, whose itemId is drill-format (`<family>:<spec>:<key>:<seed>` of the nearest By ear family) so
that `patternIdOf` and `byEarRoundDrills`' `seen` set read it like any drill phrase, and a phrase heard in a game is
never served again in a round. Its level for `readingRow` is the lowest By ear level of that tier holding the phrase's
kind (`readLevelId`'s rule); `src: 'game'`. Clean is AM §3.4's table at that tier. The weight is AM §1.2's first-contact
weight 1. It is **L2**: O3 then keeps it out of form, so it is counted once.

**Otherwise** (a repeated seed, too many replays, a phrase `phraseTier` cannot place, a game on a route the By ear
table cannot judge): **L1 display only**, as v1 said: "By ear form" on the area row, never a hold.

**Which course.** The By ear area of the instrument the game is played on (keys, guitar, bass; drums for Groove echo).
Voice has **no** By ear area: Sing Back stays everyday form for voice Pitch (display), SPEC-CONTENT-GAPS v2 §9 Q4.

**Not a Path tick.** The owner decision "games never tick a Path step" (zoom-out decisions, 2026-11-30) is unchanged
and does not conflict: a fresh attempt is area evidence read by `readingRow` / `FRESH_PASS` toward the By ear rank. The
Path's step ticks come from the path runner only; a game take writes no path step, no lesson completion and no unit
progress. The game keeps its own XP, rating and game tier; it adds no drill XP. A promotion round is still never opened
before a game (SF §1.5 rule 5): the game feeds readiness, the announced round decides the level.

**Guards (red team round 2):**
- **Generator bias.** A game generator that only makes easy phrases would only add easy-tier attempts; that is honest
  (the tier is the phrase's). `ae-echo-tier-agree` checks `phraseTier` on every By ear drill level's own items: never a
  tier above the level's, and within one tier for ≥ 90 % of items (tier envelopes nest, so an easy item of a high level
  may tier lower; that is honest).
- **Farming.** One fresh attempt per phrase, ever; at most `READ_ROUND_SIZE` (4) game fresh attempts per area per
  session count (more are practice), so a game session cannot pass `FRESH_PASS` alone (it needs ≥ 3 sessions anyway).
- **Mic.** As §9: single-line phrases on the microphone; piano chords on mic are not fresh attempts.

### 6.7 Ear fluency (G3)

- `EarTrial` gains `ms`: the existing `timeMs` of the counted attempt, null for rhythm-read, tempo and lanes.
- **Display:** "Answers in about 2.4 s at Level 3". This is the median over correct, first-try, unaided, quick-answer trials at the tier, per input modality.
- **No gate (owner Q2, 2026-12-11: stored and shown only; decided after 4 weeks of data).** Tap, voice and sung answers carry different input latency, and answers have no per-route latency correction yet.

### 6.8 What stays out (allow-list entries; §10 lists every one)

| Signal | Reason |
|---|---|
| G12 improv timing | no written onsets; laid-back is not an error. Returns with a swing-aware grid statistic (from `soloChorus` downbeats) |
| G13 tempo | content tier ≠ speed (skill-map decision 1); rate figures go through `xfer:` (AE6) |
| G15 | voicings in pieces are reading |
| G16 | dictation feeds Ear Melody |
| G18 | the rate model is per item |
| calibration latency | a device property |
| My song analysis | no skill statistic |
| level-test takes | placement |
| diagnosis fields | already turned into side credit or feedback |
| `glitches`, `slip`, `oneHand`, `octaveShift` | feedback and voiding |
| Encore detect confidences | phrase capture |
| guitar `strumSpread`, `ring`, `palmMuteShare`, `bends`, `vibrato`; bass `slap`, `ghostDb`, fretless `cents` | no Touch area on guitar or bass; revisit with the guitar roadmap |
| game answer ms | game points; Ear fluency's source is the Ear answer |
| voice Expression non-best metrics | §6.4 |

---

## 7. Window, bands, hold and early offer (exact)

### 7.1 Window and form band

**Sessions.** Sessions are derived on read from the course's merged take times (sessionsAdapter.ts `sessionsOf`,
`COLD_GAP_H` = 2). A **qualifying** session follows promotion.ts: ≥ 3 takes or ≥ 5 active minutes. Each bucket (§8) is
mapped to the merged session that contains its start. Two devices in one 2-hour window therefore make one session.

**The window W(area):**
- the buckets of the last `W_SESSIONS` = 10 merged qualifying sessions;
- at most 3 judgements per item per device-session, enforced at write time;
- ≥ 4 distinct items across W, from the union of the buckets' item hashes.

**Returner (forgetting trigger; calendar time is allowed here per sessions-not-days):** when the gap before the latest
qualifying session is ≥ `RETURN_GAP` = 21 days:
- W holds only post-gap sessions;
- neither the hold nor the early offer acts until W has ≥ 2 post-gap qualifying sessions with ≥ 8 judgements;
- the display keeps the pre-gap band, labelled "last measured".

**Form band** F(area): the highest band b such that:
- ≥ `F_MIN` = 8 judgements in W are evaluable at b, in ≥ 2 sessions;
- and ≥ 2/3 of them meet b.

These are SM §5.1's own current-form numbers, with sessions in place of days.

**Display:**

| Case | Copy (en / he) |
|---|---|
| Form known | "Steady time in everyday playing: Levels 2–3 band" / "זמן יציב בנגינה היומיומית: רמות 2–3" |
| Above the reachable cap | adds "· measured up to Levels 4–5" (§5.2) |
| Before 8 judgements | "Measuring steady time: N takes so far" / "מודדים זמן יציב: N נגינות עד עכשיו" |
| Mic Touch | "Not measured with the microphone" (L3) |

It never shows 0.

### 7.2 Hold (planner-only)

**Contradiction at a ready tier t** (ready by L2, `row.round.tier = t`):
- take b* = min(band(t), the reachable cap for the course and input), where band(t) is the band containing t;
- ≥ `H_MIN` = 12 judgements in W are evaluable at b*, in ≥ 3 merged qualifying sessions;
- ≤ 1/3 of them meet b*.

**The rule:**
- progressView sets `row.round.held = true`.
- Only the round planner's automatic offers read it: `eligible()` in roundPlan.ts, which covers the workout round line and the session-start block.
- **Untouched:** `servedTier`, "Check now", `roundCountsNow` and `promote()`. A round the learner starts is served and counts as always (the one-gate oracle `rf-eligible-oracle` is unchanged).
- A round **carried over by Later** (SKILLS-FIX §1.5 rule 2) is not held.

**The bound:**
- `holdFrom(t)` is the start of the first merged session in which the hold at t held.
- It is stored sticky in the area's form row (§8) and merged by taking the earliest.
- After `HOLD_MAX` = 6 qualifying sessions of the area since `holdFrom(t)`, the hold at t never applies again, even if the contradiction comes back.
- The count runs concurrently with any `retryWait`, so the waits overlap and never add up. It resets only when the level passes t.

**Copy** (one line, diagnostic, never "failed"):

| Case | Copy (en / he) |
|---|---|
| With a band | "Level t ready · your everyday timing is steadier at Levels 2–3 · the check comes back soon" / "רמה t מוכנה · בנגינה היומיומית הזמן יציב יותר ברמות 2–3 · הבדיקה תחזור בקרוב" |
| With F = null | "Level t ready · your everyday timing is not steady yet · the check comes back soon" / "רמה t מוכנה · הזמן בנגינה היומיומית עוד לא יציב · הבדיקה תחזור בקרוב" |

"Check now" stays on the row.

**Areas:** Time and Touch on piano, guitar, bass and drums (Grooves) on cold-takes rounds. Not voice (no round), not
By ear or Sight-reading (fresh rounds), not Ear.

### 7.3 Early offer (specified; owner Q1: 4 weeks in shadow, then the numbers to the owner)

**At a tier t ∈ [`EARLY_MIN` = 2, `EARLY_CAP` = 3]** of Time or Touch, when all of the following hold:
- ≥ 2 distinct **drill** passes at ≥ t (transfer records do not count here), so the early round (2 passed at ≥ t + 1
  unpassed at t) can always be composed (`ae-early-servable`);
- the keys rule holds;
- the area condition (band) holds;
- form **confirms**: ≥ 12 judgements evaluable at band(t) in ≥ 3 merged sessions, and ≥ 2/3 of them meet it;
- the L2 breadth is exactly one short.

**Then:**
1. A sticky record `ax:<course>:early:<area>` `{t, at, dev}` is written. Merge takes the earliest `at` per t, and the record is never removed.
2. `PromotionIn` gains `early(t): number | null`. The tier counts as ready from `readyAt(t) = min(L2 readyAt(t), early(t))`.
3. Tries are anchored there. A failed early round keeps its retry wait when the tier later becomes L2-ready, so nothing is forgotten. That is why the input must be sticky, never the sliding form.
4. **The round:** an early tier's cold-takes round is 2 passed exercises at ≥ t plus 1 unpassed exercise at exactly t, with ≥ 2 keys where keyed. `validComposition` and `composeColdRound` (areaRound.ts:72, :107) gain an `early` flag allowing exactly that one unpassed exercise. The round passes by the same `roundPasses` (≥ 2 clean, none `not`).

**Shadow:** AE4b writes the early record with `shadow: true`, logs the round it would have composed, and serves nothing.
After 4 weeks the numbers go to the owner, who decides (owner Q1, 2026-12-11). The data sent:
- how many early-ready tiers there were;
- the eventual L2-ready lag they would have saved, in sessions;
- the pass rate of their next real round.

### 7.4 The gates' statistics

These come from a binomial model plus a session-clustered Monte Carlo: per-session p ± 0.15, n = 12 in 3 sessions,
Appendix B. p is a genuine learner's true per-take meet rate at the band. The mic input noise is removed (σ_in, §5.2), so
a perfect mic player is not near p = 0.5 (`ae-mic-genuine` checks this on the real function).

| True p | P(early confirms) | P(hold) |
|---|---|---|
| 0.3 | 0.02 | 0.70 |
| 0.5 | 0.22 | 0.22 |
| 0.6 | 0.44 | 0.08 |
| 0.7 | 0.70 | 0.02 |
| 0.85 | 0.94 | < 0.001 |

The hold also catches the case it exists for: a learner whose everyday timing is weak (p ≤ 0.3), held 70 %. It catches
a genuine learner (p ≥ 0.7) at most 2 % of the time, and then for at most 6 sessions per tier, ever.

**Pass rule frozen.** `itemPass`, `PASS_SHARE`, `RECORD_MIN`, `ROUND_TAKES` / `ROUND_CLEAN`, `READ_ROUND_*` and
`retryWait` are untouched. The early offer's composition change is a round rule, not an item rule, and it stays off until the owner's decision on the shadow numbers. It shares the round's **one non-passed item** slot with a piece span (SPEC-CONTENT-GAPS v2 §8.5): never both in one round.

---

## 8. Storage

| Store | Change | Size | Privacy |
|---|---|---|---|
| **New synced row `ax:<course>:form:<area>`** via the axis-row carrier (`toneturn_drill_items_put`, cloud/drillSync.ts:145) | `{b: Bucket[], hold: {[t]: at}}`. A bucket is `{d: deviceId, s: deviceSessionStartMs, e: [4], m: [4], h: string[≤ 8]}`: evaluable and meeting counts per band, plus ≤ 8 four-hex item hashes. Newest 12 buckets per device, newest 4 devices. **Merge:** union on `(d, s)`; for one key, the element-wise max of `e` and of `m` (a device's bucket only grows, so max is its newest state); `h` unioned and capped; `hold` earliest per t | ≈ 90 B per bucket → ≤ 4.3 kB per area at the device cap; typically ≈ 1 kB (1–2 devices) | aggregate counts only: no notes, no velocities, no audio, no item ids (4-hex hashes) |
| `ax:<course>:early:<area>` | `{t, at, dev, shadow?}[]`, earliest per t | < 100 B | — |
| `EarTrial.ms` | one number per trial (already in the results table as `timeMs`) | + ≈ 10 B per trial | unchanged |
| Device per-take record | `{at, item, sess, e, m}` in the traces IndexedDB, newest 400, for the write-time per-item cap and the "last takes" display | device only | not synced |
| Calibration accounts | unchanged (TR and TD carry `sd`, `nl.v`, cents): the calibration and validity source (§5.3, §13.3) | — | unchanged |

**Budget.** The DB is 24 MB today; the largest tables are `toneturn_daily_keys` (1.7 MB), `toneturn_calib_traces`
(0.66 MB) and `toneturn_take_details` (0.5 MB). At 1 000 users × 12 started areas × 1–4 kB, form rows add ≈ 12–50 MB,
inside the 500 MB tier.

SM §5.1's per-take `takeLog` (200 × ≈ 120 B per course) is **not built**. The buckets replace its form role, and the SM
cells keep their own data (§12).

---

## 9. Mic vs MIDI reliability per signal

| Signal | MIDI | Mic | Rule |
|---|---|---|---|
| Onset timing (keys, guitar) | ±1–3 ms; floor 12 ms | 25 ms frame clock; floor 28 ms; chord onsets smeared | §5.2's reachable-band table: on piano, mic reaches B1, MIDI B2. A piano mic take counts only its single-line onsets (AREA-MEASURE §2.8). Input noise σ_in removed |
| Bass onset / pocket | reliable | `bassThresholds(band, true)`: SD 28 / CV .06 | one band |
| Sung onset | — | ±25–40 ms (`VOICE_TIMING.sd` 40) | one band; display only |
| Drums per limb | e-kit reliable (owner's setup) | acoustic onsets only (drumAcoustic.ts), no limb identity | mic drums: summed onsets, one band |
| Velocity evenness, contrast, balance | reliable per device after `velMap` (`VEL_MAP_MIN`) | **not measured** (room, AGC, register) | L3 on mic; micTouch's p/f steps stay inside their own drills |
| Articulation | key release, reliable | energy envelope (micTouch held share), medium | MIDI form only |
| Pedal | CC64 | no | MIDI only |
| Sung pitch | — | YIN ±5–10 ¢ on steady vowels; octave flips flagged | AGC and octave-error takes excluded |
| Ear response time | — | tap ≈ 50–100 ms input latency; voice and sung answers add detection latency (≈ 200–400 ms) | per-modality medians; display only |
| Echo game by ear | reliable | per profile (guitar and bass good, piano chords weak) | single-line phrases on mic; display only |

---

## 10. Transparency: the signal registry, SKILLS-REFERENCE, and the sweep

**One registry**, `src/engine/ambient/signals.ts` (new, pure data). Each entry has:
- `{id, computedIn: 'file:symbol', modules, inputs, natural: AreaId[]}`;
- **plus one of:** `{feeds: {course, area, layer: 'L1' | 'L2', display?: true}}` or `{allow: reason}`.

The registry is the single source for:
- form's per-area signal lists;
- the SKILLS-REFERENCE lines;
- the writer test;
- the sweep.

**SKILLS-REFERENCE.md (generated).** Each area section gains:

```
- **Measured in every take (ambient, L1):** onset timing — drills of other areas, licks, pieces, games · …  (N signals;
  measured up to Levels 4–5 on MIDI, 2–3 on the microphone)
- **Measured in announced takes (L2):** Time families · (later) time cells · …                             (M signals)
- **Overlap within a take:** none — a take that writes a pass, check, transfer or fresh entry counts only there;
  every other eligible take counts once, as form, for each signal's one owner area
- **Not measured (L3):** Touch on the microphone · …
```

The summary table gains a column, "Signals L1 / L2 / allow-listed". tests/skillsReference.test.ts reads the registry,
so the reference can't go stale.

**The principle sweep `ae-every-signal-has-a-home`** (tests/ambientSignals.test.ts):
1. Run the real producers on a fixture take of every module and input path:
   - `analyzeTake` across MIDI and mic keys, guitar, bass and drums;
   - `analyzeTouch`;
   - the piece judge and rubato;
   - the vocal graders and `voiceTime`;
   - the Ear `QuestionRecord`;
   - every graded game's result;
   - improvRules and improvPhrasing.
2. Collect every non-null key path of the results, recursively, with arrays collapsed.
3. **Fail** when a path has no registry entry, so a new metric must be given a home or a reason.
4. **Fail** when a `feeds` L1 entry is not read by its area's form: a take with only that signal bad must lower its judgement.
5. **Fail** when a signal has two L1 owners in a course (O1).
6. **Fail** when an `allow` reason is under 20 characters.

**`ae-writers-all-modules`** is generated from the registry's `modules`. Every module credited with an L1 signal has a
fixture take through its real sink, and that take adds exactly one judgement per signal to the owner's bucket. Every
excluded path (O3–O6) adds none.

The sinks:

| Sink | Modules |
|---|---|
| App.tsx `take()` | By key, By topic, workout cells, path, licks, Encore, teacher lists, and the `drillFrom` sources `assign`, `diary`, `depth`, `taste`, `styletaste`, `chart`, `check` |
| The piece coach's take sink (Pieces.tsx) | piece coach |
| The vocal runners (Vocal.tsx, VoiceTimed.tsx) | voice |
| The Ear controller | sung answers, `ms` |
| The instrument games | instGames, riffEcho, drumGames, grooveOff, the beginnerRun Sing Back |

---

## 11. Build chunks (piano first, then Ear, voice, guitar, drums, bass)

Each chunk has its acceptance tests; there is a full suite, and CI must be green (definition of done). Estimates are in
agent-hours.

| Chunk | Content | Acceptance tests | Est. |
|---|---|---|---|
| **AE1 registry + sweep** | `ambient/signals.ts` with every Appendix A metric (feeds or allow); tests/ambientSignals.test.ts | `ae-every-signal-has-a-home`; deleting an entry makes it red | 3 |
| **AE2 form engine (pure)** | extract `timingLimits` from analyze.ts (analyze's goldens byte-identical); `ambient/form.ts`: `judge(area, take)`, `formBand(row, sessions, now)`, `contradiction(row, t)`, `earlyConfirms(row, t)`; constants `U_AMB`, `ACQ_SKIP`, `DISC`, `W_SESSIONS`, `F_MIN`, `H_MIN`, `HOLD_MAX`, `RETURN_GAP`, `EARLY_MIN` / `EARLY_CAP`, `EVEN_PCT`, `PITCH_BAND_CENTS`, `σ_in` exported, and tests reference them | `ae-band-reachable` (the §5.2 table from `tierBounds` + floors); `ae-mic-genuine` (a perfect mic player, σ = σ_in: hold ≤ 2 %); `ae-sessions` (two devices' buckets in one 2 h window = one session); `ae-returner`; `ae-orthogonal-sim`; the Appendix B sim ported onto `formBand` | 6 |
| **AE3 writers + row + merge** | the sinks of §10; per-item write cap; buckets; merge (union, element-wise max, device cap); O1–O6 filters | `ae-writers-all-modules`; `ae-merge` (order-free, idempotent, re-sync never doubles); `ae-no-l2-overlap` (a take writing passLog / cold / checks / xfer / fresh adds no judgement) | 6 |
| **AE4a form display + hold, shadow then live** | form lines on the area row and the teacher view; `row.round.held` read only by roundPlan `eligible()`; `holdFrom`. Ships **shadow** (logs would-be holds, changes nothing) until `ae-validity-real` passes on 4 weeks of data, then live per area | `ae-hold` (holds the workout round line; "Check now" serves; a carried round is not held; releases after 6 sessions and never re-holds at t); `rf-eligible-oracle` unchanged; `ae-no-promote` (form with 0 L2 passes never makes ready, never a level); `ae-frozen` (`itemPass` golden unchanged); he + en screenshots at 390 and 320 px of every form line and hold line (longest areas: "Expression & control", "Harmony & voicings") | 6 |
| **AE4b early offer, shadow** | `ax:…:early` record; `PromotionIn.early`; `validComposition` / `composeColdRound` `early` flag (code behind a switch, off); the would-be log; the one non-passed slot shared with a span (SPEC-CONTENT-GAPS v2 §8.5) | `ae-early-sticky` (a later L2-ready keeps the early anchor and its retry wait); `ae-early-floor` (1 drill pass + 2 transfers never qualifies); `ae-early-servable` (every early-ready tier composes a round); off: byte-identical rounds | 5 |
| **AE5 piano Touch** | §6.2 from `analyzeTouch` + `velMap`; MIDI only; `EVEN_PCT` fit | `ae-touch-mic` (mic: not measured); `ae-touch-own-family` (control takes excluded); calibration script prints the fit | 4 |
| **AE6 transfer from licks and heads** | passageFigures rate figures on lick, Encore and head takes → `xfer:` (existing path, `XFER_WEIGHT`) | `ae-xfer-licks` (one record; never alone at a tier) | 3 |
| **AE7 Ear fluency (store + show)** | `EarTrial.ms` writer and merge; per-tier median line | `ae-ear-ms` (round-trip through merge; hidden under 8 trials) | 2 |
| **AE8 guitar, drums, bass, voice** | §6.1 rows; §6.3 voice Pitch (display); §6.5 Rudiments (Q3); §6.6's L1 display path | the same ae-* assertions per course profile (one engine); `ae-ear-no-voice-row` | 6 |
| **AE9 echo games as By ear fresh items** | `phraseTier` (§6.6 E3); the game sinks write fresh attempts under E1–E3; game generators' supply counted in `supplyOf` (SPEC-CONTENT-GAPS v2 §6.2) | `ae-echo-fresh` (a new tiered phrase within the replay limit writes one `ear:` fresh attempt; a repeat, an extra replay or an untiered phrase writes none); `ae-echo-tier-agree` (≥ 90 % agreement on the drills' own items, never above); `ae-echo-no-path` (no path step, lesson or unit change from any game take); `ae-echo-cap` (≤ 4 counted per area per session) | 4 |

The total is ≈ 45 agent-hours (my estimates run long; treat this as an order of magnitude). Order: AE1 → AE2 → AE3 →
AE4a (shadow) → AE5 → AE7 → AE9 → AE8 → AE6 → AE4b.

---

## 12. Amendments to other specs (applied when this spec is accepted)

| Spec | Section | Change |
|---|---|---|
| SPEC-SKILL-MAP v7 | §3.0, Time row | "every timed take for the every-take form" → this spec's form (L1); time cells stay L2 |
| SPEC-SKILL-MAP v7 | §5.1 | the per-course `takeLog` is not built. **When the cells are built**, they need their own data: the click and lens `passLog` entries gain `sd`, `cv`, `tol`, `driftOk`; and since `passLog` holds only takes at ≥ 0.95 of the target, the cells either accept that or keep a minimal cell log. Their own chunk, with sims, decides which. "≥ 3 takes on ≥ 2 days" → "≥ 3 takes in ≥ 2 sessions" (sessions-not-days). "Current form" → §7.1's form band |
| SPEC-SKILL-MAP v7 | §5.2 | adds Touch form (§6.2); lens cells unchanged (L2, not built here) |
| SPEC-AREA-MEASURE v1.3 | §2.1 | adds a row "Ambient form (L1): holds the automatic offer, never a record" |
| SPEC-AREA-MEASURE v1.3 | §2.4 | the round is offered, never forced; it adds "and not automatically while held (§7.2), 'Check now' always" |
| SPEC-AREA-MEASURE v1.3 | §3.6, §3.7 | as for SM §5.1 |
| SPEC-SKILLS-FIX v2 | §1.3 composition | the `early` flag (off until the owner decides on the shadow numbers); it shares the one non-passed slot with a span (SPEC-CONTENT-GAPS v2 §8.5) |
| SPEC-AREA-MEASURE v1.3 | §3.4 | By ear fresh attempts may come from echo games under §6.6 E1–E3 (`src: 'game'`) |
| SPEC-VARIATIONS v1 | §4 | a variant take that writes a cell is L2 and never form (O3) |
| SPEC-CONTENT-GAPS v2 | §7, §8 | piece-derived L2 (spans and passages as round and fresh items); the piece take's L1 (form) stays here (§6.1, §6.2) |
| SPEC-SKILLS-FIX v2 | §1.5 / K7 | the planner's automatic offer reads `held`; Later-carried rounds are exempt |
| tests/skillsReference.test.ts | generator | §10's lines and summary column |
| Sessions sweep (`am-sessions`) | — | point it at two places that predate the 2 h rule: rateEvents.ts:9 ("different days ≥ 8 h apart") and earLevel.ts:141 (`cold` = first 5 per 8 hours). Not changed here |

---

## 13. Completeness gate (spec-check, answered)

### 13.0 Resolution gate

`churn.py 7` reports `RECORD_MIN` and `RECORD_SHARE` re-tuned twice this week (41 of 674 commits re-ran sims). This
spec changes **no** pass-rule constant.

| Gate item | Answer |
|---|---|
| Learner-facing delta of the hold | ≤ 6 sessions per tier, for an estimated ≤ 2 % of genuine learners; it spares a likely-failing round for the ≈ 70 % of weak-timing learners it holds |
| Delta of the early offer | ≈ 2–3 sessions per tier at T2–T3 only |
| Cost | ≈ 45 agent-hours |
| Safety net | the round and spaced review |
| Evidence | intuition and a binomial sim |

**Conclusion, by the gate's letter:** neither gate should go live on intuition. So both ship in **shadow** (AE4a, AE4b)
and go live only on data:
- the hold, per area, after `ae-validity-real`;
- the early offer, after the owner's Q1 on the shadow numbers.

What delivers the owner's principle at once ("no measured signal discarded") does not depend on the gate:
- the registry and sweep;
- the writers;
- the form display.

### 13.1 Checklist

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit, clean | L1 unit = one take's band judgement (§5.2, §6); never "clean" for rank |
| 2 | Pass rule, sessions | unchanged and frozen; W counts merged qualifying sessions; calendar time only in `RETURN_GAP` (forgetting) |
| 3 | Memory vs skill | timing and touch are not memorisable; echo games exclude repeated seeds; ≤ 3 per item per session and ≥ 4 items |
| 4 | One engine | the hold is a planner-only flag (stated, not hidden); the early offer is an explicit sticky `PromotionIn` input; no other path; `ae-no-promote`, `rf-eligible-oracle` |
| 5 | Ready → round → level | §7.2 and §7.3; the hold writes no round record, so it has no retry wait |
| 6 | Challenge rises while rank lags | form never touches tempo or the practice loop |
| 7 | Courses | piano, guitar, bass and drums (Time, Touch on piano, drums dynamics → Rudiments); voice (display); Ear (fluency, display); By ear on keys, guitar, bass, drums from echo games (§6.6) |
| 8 | Modules | table below |
| 9 | Inputs | §5.2 reachable bands, §9; L3 and "measured up to" lines |
| 10 | Beginner day 1 | "Measuring steady time: N takes so far"; O4 keeps new material out, so form starts after the first clean items; never 0 |
| 11 | Returner | `RETURN_GAP` rule (§7.1) |
| 12 | Strong placed player | the hold can apply at T6 when everyday timing fails even the reachable band; bounded |
| 13 | Teacher view | the form line, read-only |
| 14 | Offline / reload / device switch | device-keyed append-only buckets; union merge; per-take record in IndexedDB |
| 15 | Gaming | slow easy takes are capped by `tol ≥ lo(b)`; repetition caps; form never promotes |
| 16 | Wrongly held back | bounded once per tier; "Check now" stays; mic noise removed; unmeasurable bands are never "failed"; shadow until validated |
| 17 | Constants | all new numbers are **[J]** with a calibration plan (§13.3); the bands are `tierTiming` / `timingLimits`, not copies |
| 18–19a | Display | AE4a screenshot list |
| 20 | No two layers | SM's `takeLog` and "Current form" are replaced (§12); grep `takeLog[course]`, `log:take`, `Current form` in docs |
| 21 | Amendments | §12 |
| 22 | Owner principles | pass-rule-freeze, sessions-not-days, unified-engines, no-two-layers, principle-sweep-tests, diagnostic-feedback (hold copy), no-discouraging-zeros, challenge-rises-without-rank |

**Module × area (L1; "disp" = display only):**

| Module | Time | Touch | Voice Pitch / Time | By ear | Notes |
|---|---|---|---|---|---|
| By key, By topic, workout cells, path, teacher lists, `drillFrom` sources | ✓ (other areas' families) | ✓ MIDI | disp (voice items) | — | O2–O6 |
| Licks, Encore runs | ✓ | ✓ MIDI | disp (sung licks) | — | Technique via `xfer:` (L2, AE6) |
| Piece coach | ✓ non-rubato | ✓ MIDI | — | — | runs that wrote `xfer:` or a first read are excluded (O3) |
| Level test, rounds, fresh first contacts | — | — | — | — | L2 or placement |
| Games | drum games, Groove Off ✓ | — | Sing Back disp | echo games: L2 fresh attempt under §6.6 E1–E3, else disp | never a Path tick |
| Ear quizzes, exam | — | — | sung answers disp (voice started) | — | Ear fluency disp |
| Improv studio, calibration, My song | allow-list | allow-list | — | — | — |

### 13.2 Adversarial simulations

The functions are not built. The real-function sims are AE2's acceptance tests: `ae-orthogonal-sim`, `ae-mic-genuine`,
`ae-returner`, and the Appendix B sim on `formBand`. The statistics were pre-checked with the scratch Monte Carlo (§7.4).

| Learner | Result |
|---|---|
| Memoriser | n/a for timing and touch; echo seeds are excluded |
| Lucky-sloppy, p = 0.3 | early 0.02 (gate ≤ 0.4 ✓) |
| Lucky-sloppy, p = 0.5 | early 0.22 |
| Genuine, p = 0.85 | early 0.94; hold < 0.001 ✓ |
| Borderline, p = 0.6 | hold 0.08, bounded |
| Returner | post-gap-only window |

### 13.3 Calibration plan

| Constant | Source |
|---|---|
| `EVEN_PCT` | the calibration accounts' `nl.v` |
| `PITCH_BAND_CENTS` | take_details cents |
| σ_in | perfect-take fixtures plus mic recordings of a MIDI-played piano (the e-kit and keyboard setup) |
| `U_AMB` | the knee of SD-share against u in `toneturn_calib_traces` |
| The hold's validity and rate | AE4a shadow, 4 weeks |

Fit once. After that, tune only from the shadow and live hold data (pass-rule-freeze discipline).

### 13.4 Red team (round 1 of ≤ 2; fresh context; findings checked against the code)

20 findings: 3 blockers, 12 majors, 5 minors. All are applied:

| # | Sev | Finding | Fix (section) |
|---|---|---|---|
| 1 | blocker | early round can't be composed: `validComposition` needs 3 passed exercises (areaRound.ts:72) | 2 passed + 1 unpassed `early` flag; shadow; Q1 (§7.3) |
| 2 | blocker | early ready via sliding form is a second path that re-anchors tries | sticky `early` record + `PromotionIn.early`, stated honestly (§0.2, §7.3) |
| 3 | blocker | a hold inside `roundCountsNow` blocks "Check now" and breaks the oracle | planner-only `held` in roundPlan `eligible()` (§7.2) |
| 4 | major | hold unbounded (no stored start, flicker restarts) | sticky `holdFrom`, once per tier (§7.2, §8) |
| 5 | major | B3 never reachable on piano MIDI, B2 on mic; §9's example wrong | reachable-band table, "measured up to", `ae-band-reachable` (§5.2) |
| 6 | major | bands (speed / player tier) vs Time content tiers mixed; `tol` undefined off drills | form = pulse-precision band, not a Time level; `tol` from `tierOfNps` per instrument; one-band courses (§5.2, §6.1) |
| 7 | major | limits misread (share × ioi, 45 cap, mic 28, CV floor) | `timingLimits` extracted, one function (§5.2) |
| 8 | major | mic noise makes a perfect player look like p ≈ 0.5 | σ_in removal + `ae-mic-genuine` (§5.2) |
| 9 | major | new material's learning takes enter form; cold exclusion drops first takes | `cleanBpm > 0`, `ACQ_SKIP`, cost stated (§5.1 O3, O4) |
| 10 | major | a piece take could be `xfer:` (Touch L2) and Touch form | O3 excludes transfer and fresh writers; piece u defined (§5.1) |
| 11 | major | window not computable from synced buckets; device sessions ≠ merged sessions; merge undefined | re-bucket on read, write-time cap, item hashes, element-wise max, 4-device cap (§7.1, §8) |
| 12 | major | cells need `sd` / `cv` / `tol`, which `passLog` lacks; days rule | cells out of AE3; their own chunk; sessions amendment (§12) |
| 13 | major | voice has no round; pass cents don't scale | voice display only; `PITCH_BAND_CENTS` (§6.3) |
| 14 | major | returner decided on stale form | `RETURN_GAP` post-gap window (§7.1) |
| 15 | major | writer list misses modules | full sink list; generated writer test (§10) |
| 16 | minor | early at T0–1 trivial; 1 drill + 2 transfers qualifies | `EARLY_MIN` = 2; drill passes only (§7.3) |
| 17 | minor | Touch didn't exclude its own families | O2 for every area (§5.1) |
| 18 | minor | `VEL_MAP_MIN` is 200; `latUncal` / `notesOnly`; `driftOk` undefined; null-F copy | constants imported; O5; drift from analyze; null copy (§5–§7) |
| 19 | minor | the sim orthogonality test is tautological | sim kept as necessary; `ae-validity-real` on calibration data (§5.3) |
| 20 | minor | Later interaction unspecified | carried rounds not held (§7.2) |

### 13.5 Red team (round 2 of ≤ 2; fresh context; v2 changes; 2026-12-11)

One fresh-context agent reviewed this spec's v2 changes together with SPEC-CONTENT-GAPS v2 and SPEC-VARIATIONS v1,
checking claims against the code. Findings on this spec, all applied:

| # | Sev | Finding | Fix |
|---|---|---|---|
| 16 | major | the game's fresh attempt written on a shared `ear:<levelId>` item: a second phrase on it would not count, and `byEarRoundDrills`' `seen` set (`patternIdOf`) could not see game phrases, so a round could serve a phrase already heard | one item per phrase, drill-format itemId read by `patternIdOf` (§6.6) |
| 17 | major | early-ready from passes at t and t−1 cannot compose the 2-passed-at-≥ t round | ≥ 2 drill passes at ≥ t; `ae-early-servable` (§7.3, AE4b) |
| 21 | minor | exact-tier agreement ≥ 90 % fails by design (nested envelopes) | never above, ≥ 90 % within one tier (§6.6) |
| 23 | minor | §13.0 said 41 h, §11 sums to 45 h | 45 h |
| 24 | minor | Sing Back listed as counting, then excluded | listed apart (§6.6) |

The early offer's unpassed exercise and a piece span share one non-passed slot per round (SPEC-CONTENT-GAPS v2 §8.5).
0 blockers. Shadow-first stays for AE4a / AE4b.

---

## 14. Owner questions

**All four answered by the owner on 2026-12-11** and folded in:

| Q | Answer | Where |
|---|---|---|
| Q1 early check | 4 weeks in shadow, then the numbers go to the owner | §7.3 |
| Q2 Ear answer speed | stored and shown only; decided after 4 weeks | §6.7 |
| Q3 drum dynamics | accents and ghost notes count toward Rudiments | §6.5 |
| Q4 echo games | **changed from the default:** a new, tiered, never-heard phrase within the replay limit counts toward the By ear rank as a fresh item; otherwise everyday form only | §6.6 |

No open questions in this spec (SPEC-CONTENT-GAPS v2 §9 holds the round's open ones).

---

## Appendix A. Full inventory (metric → computed → kept → feeds)

Abbreviations:

| Code | Meaning |
|---|---|
| IS | `ItemState`, synced via `toneturn_drill_items` |
| TR | the take trace (device; calibration accounts → `toneturn_calib_traces`) |
| TD | take detail (calibration accounts → `toneturn_take_details`) |
| PM | the player model (device) |
| REC | recordings |
| RL | the piece log (`toneturn_piece_state`) |
| — | not kept |

"Feeds" means beyond the take's own verdict and feedback; **verdict** = only via clean / almost / not of its own item.
§3's disposition column gives each metric's future home.

### A.1 Keys over MIDI (`analyzeTake`, drills/analyze.ts)

| Metric | Line | Kept | Feeds |
|---|---|---|---|
| accuracy, wrong, missing | 739, 722, 740 | IS `ewma.acc`; TD; REC | verdict; missGrade; rating events |
| per-note ok / pitch | 1040 | TR `nl.p`; PM | piece `barErrors` |
| extras | 724 | TD `ex` | piece recovery |
| per-note onset dev | 741 | TR `nl.d`; PM `tMean` / `tVar` | — |
| timingMean | 743 | TD `mean` | — |
| timingSD | 754 | IS `ewma.sd`; TD | verdict; `easyTake`; tempo step |
| worstOnset | 756 | — | verdict |
| cvR / cvL | 795–801 | IS `ewma.cv`, `history[].cv` | verdict; drillScore; badge `evenCvTarget` |
| IOI ratio / hesitations | 771–787 | TD `hes` | verdict; missGrade |
| glitches | 790 | — | feedback |
| handsMean / handsAbs | 805–818 | IS `ewma.hands`; TD | verdict |
| chordSpread | 821–832 | TD | verdict |
| velMean | 843 | — | — |
| velSD | 846 | IS `ewma.vsd` (graded only) | verdict |
| per-note velocity | perNote | TR `nl.v`; PM; REC | `drillCal` range |
| bandHit | 848–852 | — | verdict |
| crescendo slope / r² | 853–879 | — | verdict |
| accentGap | 880–884 | — | verdict |
| kot / kdr | 889–918 | TR `nl.o` (raw overlap) | verdict |
| early releases | 921–931 | TD `rel` | verdict |
| handArt | 932–952 | — | verdict |
| chordToneOnBeats | 955–981 | — | verdict (Harris) |
| voice-leading distance | 984–1002 | — | verdict |
| nps / bpm | 1005 / 1509 | IS `cleanBpm`, `history`, `passLog`, `ceil` | **tempo ladder; item pass → area** |
| sdLim / worst / timingFail | 1038 / 1542 / 1389 | — | missGrade |
| drift (rush / drag) | 1422 | — | `noTempoPenalty`; coach line |
| octaveShift / octave / slip / oneHand | 1433–1486 | TD (part) | feedback, voiding |
| graces | grace.ts:22/73 | — | verdict |
| sections, improv, landings, phraseOrg, playRest, improvLine | 1266–1300, 1551–1552 | PM `phrasing`; lick book | — |
| switch | 1348 | — | verdict |
| pedal (CC64) | 1502 | — | verdict |
| unmeasured (mic) | 1380 | — | blocks the verdict |

**Touch report** (touch.ts `analyzeTouch` 1048, none kept except `control` → IS `ewma.ctl` and lines / tags → PM):
- shape and hands corr / diff 219;
- zones / levels 278 / 373;
- hairpins 341;
- fingers 406;
- lengths 473;
- staccato / slur 522;
- drift 1116;
- swing 590 / 1135;
- chords 663;
- accents 726;
- trill 783;
- leaps 832;
- subito 863;
- una corda 896;
- model 929;
- melody over accompaniment 993;
- pedal `perChange`.

### A.2 Keys over the microphone

| Metric | Where | Kept |
|---|---|---|
| loudness steps, held share | micTouch.ts 122 / 179 / 208 / 238 | — |
| dynamics, accents, voicing, balance, pedal | — | **not measured** by design |
| cents | — | **not measured** |

### A.3 Guitar and bass (guitarAnalyze.ts, bassAnalyze.ts)

**Guitar `GuitarExtras` (502).** Kept only in the opt-in GC log, or not at all:

| Metric | Line |
|---|---|
| strumSpread | 850 |
| bends | 878 |
| vibrato | 880 |
| legatoRatio | 884 |
| palmMuteShare | 889 |
| recognized | 925 |
| ring | 948 |
| changesPerMin / changeGapMs | 961 / 965 |
| completeness | 688 |
| strings | 1319 |

**Bass `BassMeasures` (544).** None kept:

| Metric | Line |
|---|---|
| asym | 1039 |
| loudSd | 1050 |
| crossing | 1054 |
| kick lock | 1071 |
| lengths | 1089 |
| ghostDb / ghostClass | 1094 / 1120 |
| meanMs / pocket | 1019 / 1006 |
| shiftGap | 1140 |
| drift / barDrift | 1144 / 1151 |
| landings | 1161 |
| swing | 1174 |
| subBias | 1184 |
| swingWalk | 1201 |
| doubleStops | 1221 |
| ringThrough | 1235 |
| release | 1248 |
| overlap | 1263 |
| cents (fretless / upright) | 1280 |
| zone | 1289 |
| slap | 1305 |

Core TakeMetrics follow A.1 (IS).

### A.4 Drums (drumAnalyze.ts `DrumMetrics` 565)

None of these are kept; only hitRate → acc, timingSD and cv reach IS.

| Metric | Line |
|---|---|
| limbs (mean, SD, hits) | 193 |
| voices | 200 |
| hitRate | 189 |
| wrongVoice, extra | — |
| velCv | 234 |
| balance | 237 |
| levels | 239 |
| accentGap | 242 |
| tapCv | 243 |
| accentPos | 247 |
| ghost | 250 |
| doubles | 261 |
| hatOpen / hatClosed | 267–268 |
| fill landing | 270 |
| gapMean | 277 |
| flam | 281–300 |
| swing | 304 |
| coincide | 325 |
| polyErr | 340 |
| modErr | 375 |
| swell | 389 |
| pocket | 403 |
| endure | 419 |
| alt | 436 |
| impro | 441 |
| buzz | 449 |
| song | 479 |
| unsure | 175 |
| choke, splash | drumChoke.ts, drumSplash.ts |

### A.5 Diagnosis, special graders, piece coach, other drill modules

**Diagnosis** (diagnose/index.ts:20; rhythm.ts:85, octave.ts:92/130, fast.ts:183):

| Metric | Kept | Feeds |
|---|---|---|
| case | TD | — |
| cls, conf, dI, dC, e, to | TR `wv` | — |
| (side credit) | `sideLog` | the side credit |

**Special graders** (harmony, free comping, ct-free, prog): their extras are not kept; verdict, acc and bpm go to IS.

**Piece coach:**

| Metric | Where | Kept |
|---|---|---|
| acc, timingOk, stopped, errorBar, barErrors | judge.ts:83 | RL `acc`, `bar`, `be`; TD |
| margin, timeSev, issue | judge.ts:83 | coach state only |
| jitter, hesitations, meanBpm, reachedBpm | rubato.ts:28 | RL `u`; jitter — |
| stops, restarts | continuity.ts:28 | RL |
| recovery slips, quick, meanBeats | recovery.ts:49 | RL `rec` |
| wait mode wrong keys, waits | waitTake.ts | TD |
| summary acc, wrongBars, stopBars | summary.ts | `StoredPiece.sessions` |

**Other drill modules:**

| Module | Metrics | Kept |
|---|---|---|
| Licks, Encore runs, key licks | the A.1 path | IS |
| Encore detect (bpm, t0, swing, meter, key, confidences) | detect.ts:49–408 | not a skill metric |
| Level test | verdict, bpm | IS `test`, `ax:` starts |
| My song | analysis only | recordings |
| Latency (ms, sd, n) | latency.ts:18 | device settings |

### A.6 Ear, sung answers, voice, games, improv (src/game and src/engine)

**Ear:**

| Metric | Where | Kept | Feeds |
|---|---|---|---|
| timeMs | controller.ts:1329 / 1423 / 968–989 / 1155 | results `items[].timeMs` | rating speed term, XP bonus, pace, stats; **not Ear level** |
| pace ratio | fluency.ts:132–160 | localStorage | — |
| accuracy | scoring.ts:55 | folded into score | Ear trial `s` |
| attempt / guess correction | scoring.ts:105 | folded into score | — |
| replays, modality / via | — | **dropped** | — |
| hinted | — | `EarTrial.aided` | — |
| confusion pair | — | device | — |
| exam section share | — | derived | — |
| tournament / room / daily / duel times | — | server RPCs | — |

**Rhythm reading in Ear:**

| Metric | Where | Kept |
|---|---|---|
| per-tap offsets | rhythm.ts:331 | groove fingerprint (device) |
| precision | :338 | `<id>:timing` item |
| pattern share | :336 | dropped |
| held share | :347 | dropped |
| delay note | — | dropped |

**Sung answers:**

| Metric | Where | Kept |
|---|---|---|
| cents, octave, voiced time | sing.ts:23 / 48 | folded into score; TD per note on calibration accounts only |
| per-window cents, onset, re-attack | sungWindows.ts:28–102 | TD (calibration accounts) |
| onsets in time, mean offset | singPulse.ts:51–63 | TD only |
| own tuning offset | controller.ts:1135 | TD only |
| melodic memory score | progress.ts:970 | results |

**Voice trainer.** `MetricKey`, vocal.ts:578–641:
- settle, intonation, stability, drift, scoop, duration;
- vibrato rate / extent / regularity / jitter / shimmer / consistency;
- cue timing, glide smoothness / landing, hit %, transition, overshoot, legato, timing, dynamics dB, ornament, brightness.

They are kept for the **best take per item only**: `VocalTake.m` and results `items[].m`. They feed voice passes and the
class averages.

| Other voice metric | Where | Kept |
|---|---|---|
| per-note dB, held share | voiceDetail.ts:29 | TD |
| timed voice offsets, mean, SD | voiceTime.ts:126–161 | `feelMs` / `feelSd` (TD); grade → `m` |
| swing | voiceTime.ts:195 | `m` |
| song drift, steadiness, phrase falls | voiceGrade.ts:241–651 | `m` |
| scat in-scale, tensions, guide tones | voiceGrade.ts:703–742 | `m` |
| range | — | `vocal.rangeMap` |
| live wobble / vibrato | vocalLive.ts | — |
| AGC flag | — | kept |
| Sing Interval cents | — | dropped |
| Pitch Memory cents | — | `progress.pitchMemory` |

**Games.** Each records right / wrong / accuracy / best → rating `g:` events, game tier, XP and best submit:

| Game | Per-answer or per-take metrics | Fate |
|---|---|---|
| Rush | ms | dropped |
| Mirror, Hold the Note, Third Jump, Which Pair | ms | dropped; `gameKeys` |
| Transcribe Race | note accuracy, rhythm, tempo, ms, replays | accuracy and mean rhythm kept |
| Melody Puzzle | per-slot, checks, replays, elapsed | score kept |
| Playback, Voicing Sprint, Walk Changes, Change Race | per-note marks, rhythm share, inTime, ruleKept, meanOffsetMs | — |
| Riff Echo | marks, meanOffsetMs | — |
| Drum games, Groove Off | full DrumMetrics; DrillTake → recordings | partly |
| Rudiment Rush | sticking share | dropped; topBpm kept |
| Run Catcher | cents | dropped |
| BH In Time | offsets, chord-tone beat share | dropped |
| Sing Back, Root Catch, Rebound | offsets, evenness | lap acc / bpm |
| Peak Hunter | octave error | kept |
| Memory games | precision → `g:timing` | kept |

**Improv:**

| Metric | Where | Kept |
|---|---|---|
| rule compliance, breaks / bar, score | improvRules.ts:349–373 | score only |
| debrief | improvCoach.ts:30 | — |
| phrasing: phrases, length, space, density, arcs | improvPhrasing.ts:58 | — |
| motif score | :133 | folded |
| inSet, colour, strong chord-tone share | rotationSheet.ts:274 | `inSet` snapshot; `rotationStats` |
| phraseOrg band | phraseOrg.ts:25 | PM |
| solo-chorus checks | soloChorus.ts:206 | — |

**Calibration** (latency.ts:18; guitarCalib.ts:18–72; encore/calibration.ts:32 / 103, not called): device-local.

## Appendix B. The gate sim (scratch, to port into AE2 on the real `formBand`)

```python
# binomial: P(share >= 2/3) and P(share <= 1/3) for n in (8,12,16,24,40), p in (0.2..0.85);
# clustered: 3 sessions, per-session p ~ p + N(0, 0.15) clipped to [0.02, 0.98], 20 000 trials.
# Results: §7 table (n = 12, 3 sessions). n = 8 in 2 sessions: early 0.03 / 0.18 / 0.55 / 0.84 at p = .3 / .5 / .7 / .85.
```
