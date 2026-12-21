# SPEC — the playing level test (v2.14, 2026-12-16; first built 0.80, owner 2026-11-13)

Doc status: canonical — v2.14 files the Solo piano section by the four Solo sub-areas and moves the Reharm strand into it (SPEC-SOLO-PIANO v0.6 §10); v2.13 notes which built Comping sections are Solo piano by SPEC-SOLO-PIANO v0.4; instrument and voice level-test rules: search, start point, drillStart and placedTier, re-tests, Placed steps, the durable ✓ (2026-12-01)

**Amended 2026-12-21 (no version change; owner decisions in SPEC-LEVEL-TEST-ADAPTIVE v0.5):** the order of the opening units (Reading, two technique units, then By-ear) and the bare-name probe (only for a learned item, else the staff with Show notes) replace the Reading-and-By-ear-first opening and the neutral name of the 2026-12-17 decisions wherever this spec's piano probe order or probe display says otherwise.

**Status.** v2.12: owner decision 2026-12-01 (no review round needed): a level test's row keeps the streak (§7). v2.11: review round 11 (docs/REVIEW-LEVEL-TEST-round11.md) was **CLEAN**; v2.11 is its minor-note pass
(m1–m5), with no structural change; §4.2.0 of SPEC-TEACHER-VIEW v32.3 (`6c57558e`, unchanged from v32.2) is
adopted exactly (TV is canonical for the id grammar); v2.8 is the round-8 text. **This spec is the
canonical home of the instrument and voice level-test rules** (piano, guitar, bass, drums, voice): the search, the
start point, the result (`drillStart` and `placedTier`, which is the test placement for every course, also replacing SM
§8.4's "Placement per axis"), re-tests, the path's "Placed" status, the durable ✓ and the migration. **The Ear level
test (Find my level) is canonical in SPEC-PLACEMENT §9.** The shared data layer stays where it is and is only pointed
to: SPEC-TEACHER-VIEW §4.2 (the `test` kind, test ids, `onTestEnd`, `testsDone`), SPEC-BADGES §10 A-PM-3 steps 1–4b
(test-flagged takes) and D18 (the 20 XP `test-xp` row). Spec only: no code changed, nothing committed.

**What syncs, and how.** Three things leave a device: result rows (`toneturn_lesson_results`, `syncProgress`,
cloud.ts:128–152), the settings blob (`pushSettings`, cloud.ts:162, merged on pull by `mergeCloudSettings`,
storage/progress.ts:550), and SM §4.8's reserved `ax:` rows in the drill-item table (each with a stale-write guard). A plain `Progress` field never
reaches another device; it is either derived from rows (`'rebuilt'`) or lives in an `ax:` row. Every synced field below
names its carrier.

Read with: docs/ANALYSIS-LEVEL-TEST-2026-11-30.md (gaps G1–G5), SPEC-PROGRESS-MODEL (PM) §2.2, §2.8, §3A.8, §5.1–5.3,
§6.15–6.16, §10.1; SPEC-HOLISTIC-2 (H2) §1.2–1.3, §1.7a; SPEC-SKILL-MAP (SM) §2, §3, §3.6 (`LEVEL_HOME`), §4.1, §4.3,
§4.8, §8.4; SPEC-DAILY-ALLOCATION (DA) §3.2, §3.6, §5.3. The PM pointer lines are in docs/RELAY-LEVEL-TEST-TO-PM.md.

### Changelog

| Version | Change |
|---|---|
| v1 (0.80–0.146.3) | Sections, one take per step, a miss moves on, every family gets a start; coverage of every family (2026-11-19); every step reachable (0.146.3). |
| v2 (`a120b06c`) | Owner decisions of 2026-11-30: start below what the app knows; `placedTier` per area (G1); re-tests (G4); "Placed" steps (G3); test-only takes, one `test` row, one `test-xp` row (G5); migration; guard tests. |
| v2.1 (`79191163`) | Round 1: per-step verdict log; start and result on tiers; §4 canonical for test placement (A-SM-2); measured per step; `StrandState.start`; durable windows; first steps placed; voice take counter. |
| v2.2 (`b5be8b86`) | Round 2: snap down only; "almost" only at an edge; checks own area; ≥ 2 steps to lower; `LEVEL_HOME`; Ear ✓ path; `everTicked`; voice `runs`; `drillStartAt`; card written when answered; one-screen summary. |
| v2.3 (`e877dcb6`) | Round 3: synced carriers; `ax:` ticked rows; Ear marks from rows; last-writer-wins `drillStart`; 0 only from the easiest step; check runs; priors replaced; one step order; rebuilds keep ✓; `into` rule; `base` merge. |
| **v2.4 (2026-11-30)** | Round 4. **M2–M4 (with SPEC-PLACEMENT M1):** an own answer counts only on the step's own questions; the quick-check ✓ is its own branch before the rating rules; a placed step stays placed until the normal rules give near, closed or ✓, and a miss never makes it worse (§6.2). **M5:** a step's mark time is when it was first placed, kept in `ax:all:marks` rows; a re-test never re-stamps it; legacy marks take the migration time (§6.1). **M6:** a nothing-proven result removes a prior (`gone`); `t: number \| null` (§4.4). **M7:** `gone` has the test class (§4.5). **M8:** `drillStartAt` stamped only for families measured or changed; the write pulls settings first, and an offline write replays as an outcome (§5.2). **Minors:** 0 only at the area's first tier (m1); skipped runs never measured for `mergeStarts` (m3); `newlyTicked` and pending ticks written before a result (m4); projected units (m5); `into` seeded (m6); fixed shards, day numbers and a size guard (m7); one ✓ set keyed by step id across courses (m8); shorter copy (m9); timed own takes (m10); wording, line refs, a deterministic tie-break (m11). `Doc status:` line added (SPECS-INDEX). |
| **v2.5 (2026-11-30)** | Round 5. **M1:** `drillStart` / `drillStartAt` move to the synced `ax:all:starts` row as per-family outcomes (`max` / `set`), folded in time order; the settings-blob path and `drillStartPending` are dropped; the offline trace folds to 6 (§5.2). **M2:** the step-session carrier `step-<mode>-<stepId>-<ts36>` (A-LT-TV-3), and App.tsx:2017 opens a quick check for placed steps (§6.2). **M3:** only `pquick` sessions (opened while placed) count; a failed check may be retried; first-try answers; decided from synced rows (§6.2, SPEC-PLACEMENT §9.5). **M4:** one ✓ carrier, `ax:all:ticked:8:<k>`, in both specs. **Minors:** `areaFirstTier` defined (m1); changelog fixed (m2); FNV-1a 32-bit shard hash with the modulus in the key, readers union every modulus (m3); a skipped section never removes a prior (m11); mark days read by no rule. |
| **v2.6 (2026-11-30)** | Round 6 and TV v32. **M1:** every start read goes through one helper, `drillStartOf(p)`, at every site the review lists; "no start yet" = an empty result; a grep guard (§5.2). **M2:** the `pquick` pass counts only the 3 question items, never the `:timing` / `:mem` sub-items (§6.2). **M3:** the own-answer rule applies only to ending a Placed state and to the `pquick` pass; the rating rules keep reading sub-skill evidence (§6.2, SPEC-PLACEMENT §9.5). **TV v32:** `'teacher'` is a prior source (§3.1, §4.5). **Minors:** evidence with no counted step never lowers a prior (m1); `areaFirstTier` examples replaced by computed values (m2); `ax:all:starts` compaction keeps one `set` plus a falling run of `max` ops, size-guarded (m3); "Use the test's" writes `set` only when lower (m4); App.tsx:2017 order and a fresh `pquick` session (m5); carrier scope, wording, TV claims and arithmetic (m6). |
| **v2.7 (2026-11-30)** | Round 7. **M1:** TV v32.1 §4.2.0's colon-free carrier `step-<mode>-<stepEnc>-<ts36>` (`.` for `:`) and its scope (path-step sessions opened through `openGenerated`: topic, `lesson:` and check steps), adopted exactly; the false "no parser splits on `:`" claim removed (`sessionOf`, path.ts:985) (§6.2, A-LT-TV-3). **M2:** the `pquick` lesson is built already fitted to the learner's range and topped up to 3 questions from the same step; with fewer than 3 fitting it passes at ≥ 2 questions all first-try right; with fewer than 2, no quick check (§6.2). **Minors:** helper signatures keep `courseStart` and Drills / CoachTilt get a `starts` prop; a text guard (m1); a finished test counts as tested for the coach probe (m2); slot-key parsers and one resume rule (m3); starts rows sharded per instrument with tuple ops, worst case computed (m4); a teacher start is ignored where any measured or `gone` record exists (m5); sub-area first tiers computed, no arpeggios examples (m6); a "To TV" list (m8). |
| **v2.8 (2026-11-30)** | Round 8 and TV v32.2. **M1:** unit-scoped step ids (`check:u<n>`, `review:…`, practice ids with `~u<n>p<k>`) are course-qualified in the ✓ and marks sets (`<course>/<stepId>`); catalogue ids stay course-free (§6.3). **TV v32.2 §4.2.0 adopted again:** `stepOf` class `[a-z0-9.~-]`, scope the `stepSession` open only (topic steps and their practice steps); check and lesson steps keep their own ids (§6.2). **Minors:** App.tsx:2017 uses `quickCheckLesson`, and its "Quick check" / "Practise" label is decided at render with a deterministic seed (m2, m3); unique question ids after top-ups (m4); "fits" = `fitQuestion(q, range) !== null`, none → null (m5); one save key per mode (m7); a token-boundary guard on code only (m8); `tested` passed into Drills, unplaced families start at level 1 after a test (m9); the starts-row bound uses each family's top level (piano 48), `inst` = `piano | guitar | bass | drums | voice`, real worst cases (m10); piano arpeggios' first tier T3 is gated (m11); "To TV" items 6–7 (m13). |
| **v2.9 (2026-11-30)** | Round 9. **M1:** unit scope is structural: any step id with a `u<n>` segment is unit-scoped (`check:`, `review:`, `game:u<n>:`, `~u<n>p<k>`, any future form); every prefix listed; guard `lt-unit-scoped-ids` over every id `buildPath` emits for every course (§6.3). **Minors:** `newlyTicked(course, …)` and a first-start seed over every course in `pathFactsBy` (m1); the quick-check seed is the step id plus the step's own `pquick` count, no day (m2); no `voiceRange` → only non-sung questions (m3); checkpoint keys outside the legacy-save rule (m4); `tested` from Drills' own course (m5); "To TV" reconciled with TV v32.3, ts36 counted as 8 characters as TV does (m7). |
| **v2.10 (2026-11-30)** | Round 10. **M1:** save keys are built from the tick key (`pathstep:keys/check:u3`, `pathstep:keys/topic:…~u5p1:step`); both slot-key parsers and `continueSession` read the course prefix; legacy unprefixed checkpoint and practice saves are dropped (§6.2). **Minors:** the guard checks each id against its source (catalogue / moments vs unit generator) in both directions, and the walk emits `review:` ids (m1); `pquickCount` is a rebuilt, never-decreasing count over all synced rows (m2); a post-render effect writes newly shown ✓ for the rendered view, and the session-end write builds every course's view (m3). |
| **v2.11 (2026-11-30)** | Round 11 (CLEAN) minor pass: unprefixed unit-scoped saves are skipped by a standing filter in `readAll` (resume.ts), before any boot resume, and §12 lists it (m1); the session-end write covers the active course only, the post-render effect and the first-start seed cover the others (m2); the effect is fully specified (dependencies, in-flight guard, unchanged `progress` when nothing is new, the view memo keyed on the ticked rows) (m3); non-active views are built with the live active facts and `withLadderFacts` once (m4); `pquickCount[step.id] ?? 0`, "To TV" item 8, the guard's timeout and the home card's course name (m5). |
| **v2.12 (2026-12-01)** | Owner 2026-12-01: a test's `test` row (instrument or voice) makes a streak day (TV v32.5 §4.2 step 0b); its takes still give no practice day, session, measured minutes, Momentum, quest or badge counter (§2 rule 5, §7). |

## 1. What a level test is (sources)

- **Adaptive tests (CAT / multistage):** every test has two key rules, the *item selection rule* and the *stopping
  rule*. A short routing stage sorts the player, then items near the player's level follow. The accuracy comes from
  the number of well-chosen items, not from repeating one.
  ([Braeken & Paap](https://pmc.ncbi.nlm.nih.gov/articles/PMC7495795), [dexterMST](https://mirror.uned.ac.cr/cran/web/packages/dexterMST/vignettes/multistage_fundamentals.html))
- **Starting a little easier than the estimate.** Linacre's adaptive-test algorithm starts about 0.5 logits easier
  than the current estimate (rasch.org RMT 6:4), and over-placement costs more than under-placement here: the
  correction N1L takes weeks (H2 §1.3), while an under-placed learner climbs out in days. Hence §3, and hence every
  doubtful case below resolves low or to "no record".
- **University piano placement:** scales and arpeggios in several keys, a chord progression (I–IV–I–V7–I),
  harmonisation and transposition, and sight-reading. Sight-reading is set *about two levels below* the level placed into.
  ([UW](https://music.washington.edu/placement-audition-faqs), [Wisconsin](https://kb.wisc.edu/mwsomkb/159630), [NAU](https://legacy.nau.edu/wp-content/uploads/sites/109/2018/08/Group-Piano-Placement-Exam-Requirements.pdf))
- **Apps** (Simply Piano, flowkey, Yousician) mostly ask the player to pick a level. That isn't measured, so it's no model here.

## 2. Rules (all instruments and voice)

Owner, 2026-11-13: "It only tested me on C, at a changing tempo, and instead of letting me make a mistake and move on to
the next exercise or another scale to learn my level, it stayed and insisted on maximum success in C. That isn't how a
level test should work."

1. **Breadth first.** The test is made of sections, one per skill the course teaches. Each section is a ladder of real
   levels in rising difficulty, and the keys change from step to step.
2. **One take per step, at the level's own tempo.** Tempo isn't the search dimension: content difficulty is.
3. **A miss moves on.** A clean take jumps up (`nextStep`). After a miss the search bisects between the hardest clean
   step and the easiest missed one, and the section ends once they meet. "Almost" earns one more take at that step,
   never more. A section has at most `strandTakes(n, start)` takes (§3.3; usually 2–3). "Too hard — next" counts as a
   miss (a take with verdict `not`).
4. **Two results, kept apart** (*promotion, not full bars*):
   - **`drillStart`** per family: where that family's practice starts (the level after the hardest step beaten; a step
     played "almost" twice places one level below it). A family not proved gets no start; after a finished test
     (`testsDone[courseOfInstrument(ds.instrument)]`) it begins at its first level, the self-report never lifts it above level 1, and the coach's
     placement probe does not run for it (§5.2, rounds 7–8 m2 / m9).
   - **`placedTier`** per area (Level 0–8): where the area's practice enters (§4). It is never a level reached: the
     area's shown level, rank and the path's ✓ come only from practice (PM §2.2, H2 §1.3).
5. **Takes are test takes, not practice** (replaces v1's "every take counts … XP and item ladders"; G5). They write only
   test-flagged data (§7): no ladder field, no per-take XP, no practice day, session, minutes, Momentum, quest
   or badge. The test pays one fixed 20 XP when it is finished (D18), and its row keeps the streak (owner 2026-12-01).
6. **Timing cue** on every take: count-in, click and the now-column, as in all timed drills.
7. **Repeat starts at once.** A retry or "almost" take starts its count-in without a second Play press.
8. **The brief before each task** (owner 2026-11-24): a new section or kind of step opens with a short brief, and its
   count-in waits for Ready (`useBriefGate`, taskBrief.ts). Unchanged.
9. **Only what was measured counts.** A step without a take, a step this setup cannot measure (§4.1) and an area no
   step measured never place anything and never lower anything. A miss is evidence only of "not this step". A re-test
   lowers a test-placed area only from ≥ 2 measured section steps in it (§4.4).
10. **Any ✓ once shown stays** (§6.3), on every device and in every path that holds the step. A test or re-test never
    removes one.

## 3. Where a section starts (owner decision 1)

### 3.1 What the app knows

```ts
// The area of a level: SM §3.6's LEVEL_HOME first, then the level's family. drillStart keys stay raw families.
export const areaOfLevel = (levelId: string): AxisId => axisOfFamily(LEVEL_HOME[levelId] ?? familyOfLevel(levelId));
// The area of a step of a section: a voice section is one family.
export const areaOfRung = (x: Strand | VoiceStrand, i: number): AxisId =>
  isVoiceStrand(x) ? axisOfFamily(x.family) : areaOfLevel(x.rungs[i].level);

// A placed record is MEASURED when a level test (or N1L on a test result) produced it:
export const isMeasured = (r?: PlacedRec): r is LiveRec => !!r && !('gone' in r) && (r.src === 'test' || r.src === 'n1l');
// A PRIOR record: the migration's seed, the self-report, or a teacher-set start (TV v32 §4.2.2).
// TV v32 (M8): a teacher-set placed start is a prior too.
export const isPrior = (r?: PlacedRec): r is LiveRec => !!r && !('gone' in r) && (r.src === 'migrated' || r.src === 'self' || r.src === 'teacher');

function knownTierOf(x: Strand | VoiceStrand, facts: KnownFacts): number | null {
  const perArea = new Map<AxisId, number>();
  const put = (a: AxisId, t: number | null | undefined) => { if (typeof t === 'number' && isRankedAxis(a)) perArea.set(a, Math.max(perArea.get(a) ?? -1, t)); };
  const areas = new Set(x.rungs.map((_, i) => areaOfRung(x, i)));
  for (const a of areas) {
    put(a, facts.level[a]);                                                       // shown level, only when non-null
    if (isMeasured(facts.placed[a])) put(a, facts.placed[a].t);
    for (const f of familiesOf(x)) put(a, startTierOf(f, facts.drillStart[f], a)); // a start counts only for the areas it proves
  }
  if (perArea.size) return Math.min(...perArea.values());     // a mixed section starts by its weakest known area
  // No measured fact: priors, weakest area first.
  const priors = [...areas].map((a) => (isPrior(facts.placed[a]) ? facts.placed[a].t : null)).filter((t): t is number => t !== null);
  if (priors.length) return Math.min(...priors);
  return facts.report === 'well' ? SELF_REPORT_WELL_TIER : null;  // 'new', 'bit' or no report: v1's default start
}
export const SELF_REPORT_WELL_TIER = 2;

// The hardest tier a saved start proves in one area: the max contentTierOf over the levels the start marks done
// (testedLevelIds) whose area is `area`, each at its lowest spec index.
function startTierOf(f: FamilyId, start: number | undefined, area: AxisId): number | null {
  if (!start || start <= 1) return null;
  const ids = [...testedLevelIds(familyById(f).levels, start, techDifficulty)].filter((id) => areaOfLevel(id) === area);
  return ids.length ? Math.max(...ids.map((id) => contentTierOf(id, 0))) : null;
}
```

- `contentTierOf(level, spec)` is SM §4.1 (one function; a level without a tier fails SM-MAP-3). A family start reads
  each proven level at its **lowest** spec index.
- **A mixed section** (piano `comp`: Comping, Solo piano, Harmony) starts by its **weakest** known area.
- **Voice:** `familiesOf(x)` is `[x.family]`; `startTierOf` uses the vocal tiers of the places below
  `voiceStartNow(f, saved)` (voiceFamilies.ts:586). Vocal tiers are SM §4.1's voice entries (cap T7).
- **Priors** (`migrated`, `self`, `teacher`, the "well" self-report) are used only when no measured fact exists.
- `facts.drillStart` is `drillStartOf(p)` (§5.2).

### 3.2 The start step (defined on tiers)

Sections are **not** in tier order on HEAD (13 of 35; review round 1 B2), so nothing below assumes it.

```ts
function sectionStart(tiers: number[], known: number | null): number {
  const n = tiers.length;
  if (known === null) return n >= 4 ? 1 : 0;                         // v1's default, unchanged
  // The hardest step whose tier is at most known − 1 (ties: the lowest index);
  // when none is, the easiest step (the lowest tier; ties: the lowest index).
  let best = -1;
  tiers.forEach((t, i) => { if (t <= known - 1 && (best < 0 || t > tiers[best])) best = i; });
  if (best >= 0) return best;
  return tiers.indexOf(Math.min(...tiers));
}
```

- `tiers[i]` = `rungTier(x, i)` = `contentTierOf(r.level, r.spec)` (instrument) or the vocal level's tier (voice), for
  the rungs this setup shows.
- `SectionLevelTest` passes it as the `prior` of `startState(n, prior)` (levelTest.ts:712), at the first section
  (`useState` init, Drills.tsx:3268) and at every next section (`finishStrand`, Drills.tsx:3333). VoiceLevelTest passes
  it through `voiceStartState(strand, prior)` (voiceLevelTest.ts:87 gains the argument).
- **The facts are read once, at Start** (a snapshot), so a test never moves its own start points.
- The climb and the bisection still move by step index (v1); the result is read by tier (§4.2). Sorting sections by
  tier is §15 Q3.

### 3.3 The state and the take budget with a prior

```ts
export interface StrandState {
  at: number; lo: number; hi: number; edge: number | null; takes: number; retried: number[]; last: Verdict | null;
  /** The step the section started at (the budget depends on it). */
  start: number;
  /** Every take of the section, in order (per-step verdicts). */
  log: { i: number; v: Verdict }[];
}
export function startState(n: number, prior?: number): StrandState {
  const at = Math.max(0, Math.min(n - 1, prior ?? (n >= 4 ? 1 : 0)));
  return { at, lo: -1, hi: n, edge: null, takes: 0, retried: [], last: null, start: at, log: [] };
}
// recordTake appends { i: s.at, v } to log; everything else as v1.
export const strandTakes = (n: number, start = n >= 4 ? 1 : 0): number =>
  n >= 10 || (n === 9 && (start === 0 || start === n - 1)) ? STRAND_TAKES + 1 : STRAND_TAKES;
// nextStep reads `left = strandTakes(n, s.start) - s.takes` (levelTest.ts:729).
```

- Checked by enumeration in rounds 1–4 (every verdict path, n = 2…16, every start 0…n − 1): every step is offered,
  every result is reachable, at most 5 takes.
- **Old saves:** a voice save without `start` reads v1's default for its section; see §7 for the save's other rules.

## 4. The result: `drillStart` and `placedTier` (owner decision 2; G1; canonical for test placement)

### 4.1 Setup, runs and measured steps

```ts
// Captured once at Start: the instrument's input as Drills.tsx:3238 reads it.
export interface Setup { byMic: boolean }            // inputSource(inputKindOf(inst)).src !== 'midi'
// Drums by microphone set byMic too; drums have no MIDI-only axis, so it changes nothing there.

// One entry per finished section, and one per channel check.
export type Run =
  | { kind: 'section'; x: Strand | VoiceStrand; s: StrandState; skipped?: true }
  | { kind: 'check'; area: AxisId; level: string; spec: number; verdict: Verdict };

// A section step is measured when it had at least one take and this setup can measure its own level.
function measuredStep(x: Strand | VoiceStrand, s: StrandState, i: number, setup: Setup): boolean {
  if (!s.log.some((e) => e.i === i)) return false;
  const area = areaOfRung(x, i);
  if (!isRankedAxis(area)) return false;                                        // Repertoire, coverage
  if (setup.byMic && MIDI_ONLY_AXES.includes(area)) return false;               // Touch is MIDI-only (SM §2.1)
  if (!isVoiceStrand(x) && setup.byMic && MIC_BLIND_FAMILIES.includes(familyOfLevel(x.rungs[i].level))) return false;   // pedal
  return true;
}
export const MIDI_ONLY_AXES: AxisId[] = ['touch'];
```

- A rung always measures **its own level**, in the area `areaOfRung` gives (so `voicings-11` and `voicings-14` count
  for Comping and `d-first-7` for Sight-reading, SM §3.6). `Rung.places` entries for other families (drums `d-count`
  from `d-read-*`, `d-form` from `d-song-*`, the piano first steps from the hands steps, voice `withRelatedStarts` and
  `firstStepsStart`) set those families' `drillStart` only; they never enter `placedTier`.
- **Channel checks** (Drills.tsx:3274–3286, run at :3418–3427) are `{ kind: 'check' }` runs: `area` = the area of the
  generated drill's own level (By ear, Sight-reading), `level` / `spec` = that drill's level and spec index, as
  `earCheckDrill` (channelPlan.ts:304–310) and `sightCheckDrill` produce them.
- A **skipped** voice section ("Skip this section", VoiceLevelTest.tsx:236, after some takes) is a section run with
  `skipped: true`. Its log keeps the measured takes: a clean step or an "almost" edge may raise `placedTier`, but it
  never gives 0, never counts toward the ≥ 2-step lowering rule, and **its families are never "measured" for
  `mergeStarts`** (round 4 m3), so a skip never lowers a start.

### 4.2 The values (sections and checks apart)

```ts
type Evidence = { t: number | null; steps: number; missedEasiest: boolean; easiest: number };
// t: the hardest tier proven (null: nothing proven); steps: measured steps that can count toward lowering;
// easiest: the lowest tier among the area's measured steps here; missedEasiest: every measured step at that tier was a `not`.

function sectionEvidence(run: Extract<Run, { kind: 'section' }>, area: AxisId, setup: Setup): Evidence | null {
  const { x, s } = run;
  const steps = x.rungs.map((_, i) => i).filter((i) => areaOfRung(x, i) === area && measuredStep(x, s, i, setup));
  if (!steps.length) return null;
  const verdicts = (i: number) => s.log.filter((e) => e.i === i).map((e) => e.v);
  let t: number | null = null;
  for (const i of steps) {
    if (verdicts(i).includes('clean')) t = Math.max(t ?? 0, rungTier(x, i));          // any clean take
    else if (s.edge === i) t = Math.max(t ?? 0, rungTier(x, i) - 1);                   // an "almost" edge, as strandPlaces
  }
  const easiest = Math.min(...steps.map((i) => rungTier(x, i)));
  // Only `not` is a miss: a step with an "almost" and no clean is no evidence either way.
  const missedEasiest = steps.filter((i) => rungTier(x, i) === easiest).every((i) => verdicts(i).includes('not') && !verdicts(i).includes('almost') && !verdicts(i).includes('clean'));
  return { t, steps: run.skipped ? 0 : steps.length, missedEasiest: !run.skipped && missedEasiest, easiest };
}

// A check proves its level when clean, and nothing otherwise; it never counts as a step.
const checkTier = (run: Extract<Run, { kind: 'check' }>): number | null => (run.verdict === 'clean' ? contentTierOf(run.level, run.spec) : null);
```

- **"Almost"**: a step credits tier − 1 only when it is the section's `edge` (played "almost" twice), exactly the takes
  for which `strandPlaces` (levelTest.ts:751–760) moves `drillStart` one level below. `[almost, not]` and a lone
  trailing "almost" prove nothing at that step and are not misses.
- Every clean step counts by its own tier: a clean T8 at step 4 and a clean T6 at step 6 prove T8. A section over two
  areas proves each from its own steps.
- `easiest` is computed over **measured** steps only: an unmeasurable easiest step is simply not there.

### 4.3 Per area: the median, and when it is 0

```ts
export function areaResult(course: CourseId, area: AxisId, runs: Run[], setup: Setup): { t: number | null; steps: number } | null {
  const ev = runs.filter((r) => r.kind === 'section').map((r) => sectionEvidence(r, area, setup)).filter((e): e is Evidence => e !== null);
  const checks = runs.filter((r) => r.kind === 'check' && r.area === area).map(checkTier).filter((t): t is number => t !== null);
  const steps = ev.reduce((n, e) => n + e.steps, 0);                  // checks never add steps
  const proven = ev.map((e) => e.t).filter((t): t is number => t !== null);
  if (proven.length) {
    proven.sort((a, b) => a - b);
    const med = proven[Math.floor((proven.length - 1) / 2)];          // lower median over sections that proved something
    return { t: Math.max(med, ...checks), steps };                   // a clean check raises by max
  }
  if (checks.length) return { t: Math.max(...checks), steps };        // a clean check alone
  if (!ev.length) return null;                                        // NOT_TESTED
  if (ev.every((e) => e.steps === 0 && !e.missedEasiest)) return null; // only skipped runs, nothing proven: a skip never lowers or removes (round 5 m11)
  // Nothing proven anywhere: 0 only when the area's easiest measured step, across all sections, was missed AND that
  // step sits at the area's first content tier (round 4 m1); a miss of a harder step says only "not that step".
  const easiest = Math.min(...ev.map((e) => e.easiest));
  const atEasiest = ev.filter((e) => e.easiest === easiest);
  return atEasiest.every((e) => e.missedEasiest) && easiest <= areaFirstTier(course, area) ? { t: 0, steps } : { t: null, steps };
}

// The area's first content tier (round 5 m1; distinct from league.ts:53 `firstTier(rating)`): the lowest contentTierOf
// over every level of the course's path whose areaOfLevel is `area`, over all styles and setups (H2 §1.7a's "first
// non-empty tier"). Computed, never hand-listed: fixture `lt-area-first-tier` prints and pins the value per course and
// axis (round 6 m2). Technique sub-areas are not axes; `subAreaFirstTier(course, sub)` is computed the same way and
// pinned in the same fixture, and gates `into` (§4.4).
export function areaFirstTier(course: CourseId, area: AxisId): number;
```

- **`t: null` with steps** means "measured, nothing proven, no tier to place": §4.4 writes nothing on a first test and
  removes a prior, or (from ≥ 2 steps) a measured record. An area measured only above its first tier and all missed
  is such a case: it places nothing.
- **A section that proved nothing for an area does not enter the median.** A lone miss of a harder step (piano
  `comp`'s `voicings-6` for a T5 chord player) counts nothing; the chords section's T5 is the area's value.
- **Channel checks** raise by max and never add a step, so a missed check changes nothing and a check never helps a
  re-test reach the ≥ 2 steps it needs to lower. A clean check with no section value stands alone (`steps` 0: it may
  place a first test, never lower).
- **Areas:** the course's ranked axes only (SM §2; Repertoire and coverage rungs place nothing).
- **The median over sections** is the owner-approved test rule (decision 2). SM §8.4's "≥ 2 distinct proven exercises"
  rule is replaced for test placement (A-LT-SM-2).
- **`NOT_TESTED` (null):** the area keeps whatever it had. Examples: Touch by microphone; an add-on area whose steps the
  setup hides; a voice section skipped before any take; voice Improvisation when no `ONE_TAKE_SCAT` item fits the range
  (`voiceStrands` drops a section with fewer than 2 usable rungs, voiceLevelTest.ts:69).
- **Technique** (a composite area, PM §2.2) takes the median over all its sections; see §4.4 for its sub-areas.
- **Voice:** each section is one family; the tier is the vocal level's content tier (H2 §1.2). Top T7.

### 4.4 From the result to the record

```ts
function placedRecord(course: CourseId, area: AxisId, r: { t: number | null; steps: number } | null, prev: PlacedRec | undefined, at: string): PlacedRec | 'keep' {
  if (r === null) return 'keep';                                                    // not measured
  const base = prev ? prev.at : undefined;
  const t = r.t === null ? null : snapDown(course, area, r.t);                      // nearest non-empty tier at or below; null if none
  // Lowering a MEASURED record: t below it, or no tier at all.
  const lowering = isMeasured(prev) && (t === null || t < prev.t);
  if (lowering && r.steps < 2) return 'keep';                                       // a re-test lowers only from ≥ 2 measured section steps
  if (r.steps === 0 && isPrior(prev) && (t === null || t < prev.t)) return 'keep'; // skipped sections and checks never lower a prior (round 6 m1)
  if (t === null) {
    // Nothing to place. A prior is always removed (round 4 M6); a measured record only when lowering is allowed.
    return isPrior(prev) || lowering ? { gone: true, src: 'test', at, base } : 'keep';
  }
  return { t, src: 'test', at, base, into: intoAfter(area, prev, r) };
}
```

- **A prior is always replaced** by a measured result, lower, higher or by `gone`, from any number of **counted**
  steps (`migrated`, `self`, `teacher`). Evidence with no counted step (only skipped sections and channel checks) may
  raise a prior but never lowers or removes it (round 6 m1). A `migrated` seed in an area whose `areaFirstTier` is
  above 0, whose first real test misses every step of it, becomes `gone`: the area is unplaced and stays closed
  (H2 §1.7a).
- **Snap only down.** `snapDown` returns the nearest non-empty tier at or below the value, or null when the area has no
  content at or below it (below `areaFirstTier`). A result of 0 in an area whose `areaFirstTier` is above 0 (the computed
  list, `lt-area-first-tier`) writes **no record** on a first test.
- **Level 0** (first content tier 0, nothing proven, a step at that tier missed) is a real record `t: 0`, "Placed:
  First steps".
- **Ear** passes its below-every-anchor case as `t: null` (SPEC-PLACEMENT §9.1); `lowering` is then decided by
  `isMeasured(prev)` alone.
- **Technique sub-areas (`into`).** For H2 §1.7a a sub-area counts as "placed into" when a measured step of it proved
  a tier ≥ its computed `subAreaFirstTier`. A sub-area can be gated (H2 §1.7a) only when its first tier is above the
  Technique axis's `areaFirstTier`; `into` is computed for every Technique sub-area, and `lt-area-first-tier` prints
  which are above. **Piano arpeggios start at T3 and are gated** (H2:364, from the ladder rungs; round 8 m11). `intoAfter(area, prev, r)` = `prev.into` ∪ the sub-areas
  proved now, minus a sub-area only when this run measured ≥ 2 section steps of that sub-area and proved none at its
  first tier. A `gone` record has no `into`.

### 4.5 The record and its merge

```ts
// ax:<course>:store, SM §4.8 (A-LT-SM-1 replaces { epoch, values } with this per-area record):
type LiveRec = { t: number; src: 'test' | 'n1l' | 'migrated' | 'self' | 'teacher'; at: string; base?: string; into?: string[] };
type GoneRec = { gone: true; src: 'test'; at: string; base?: string };
type PlacedRec = LiveRec | GoneRec;
// base: the `at` of the record this one was computed from.

// A gone record is a test result: the test class (round 4 M7). test = gone > n1l > migrated = self = teacher (priors;
// among priors the later `at` wins, TV v32 §4.2.2).
const CLASS = (r: PlacedRec) => ('gone' in r || r.src === 'test' ? 3 : r.src === 'n1l' ? 2 : 1);
export function mergePlaced(a: PlacedRec, b: PlacedRec): PlacedRec {
  // The one exception: an n1l record newer than the exact record it corrects (base === that record's at) wins over it.
  const corrects = (x: PlacedRec, y: PlacedRec) => !('gone' in x) && x.src === 'n1l' && x.base === y.at && x.at > y.at;
  if (corrects(a, b)) return a;
  if (corrects(b, a)) return b;
  if (CLASS(a) !== CLASS(b)) return CLASS(a) > CLASS(b) ? a : b;
  if (a.at !== b.at) return a.at > b.at ? a : b;                                     // same class: the later `at`
  return tieBreak(a, b);                                                             // equal times: gone first, then the lower t (deterministic)
}
```

- **A teacher-set start** (TV v32, `src: 'teacher'`) is a prior: it never replaces a measured record, and the first
  measured test replaces it (§4.4). **It is ignored wherever a `test`, `n1l` or `gone` record exists** (round 7 m5): all
  three beat it by class, so a teacher cannot reopen an area a test removed. The teacher's view shows such a start as
  "Replaced by a test" / "הוחלף במבחן" (relay to TV, §14).
- **Tests and removals merge by time among themselves**, so a newer `gone` beats an older test and a stale N1L (trace:
  `test{T5, T0}`; B's `n1l{T4, T2, base T0}`; A's `gone{T3, base T0}` → `gone`). A newer test beats an N1L computed
  from an older record, and every class beats a prior.
- `tieBreak` makes the merge commutative: at equal `at`, a `gone` wins, then the lower `t`.
- Written at Done on the summary of a complete test with ≥ 1 take, for the tested areas only; every other area keeps
  its record and its `src`. Self-report writes `src: 'self'` (H2 §1.3). N1L writes `src: 'n1l'` with `base` = the
  corrected record's `at` (A-LT-H2-1).
- **A change of `placedTier` is never a level-up** (PM §2.8) and never awards a badge.
- It sets entry only (H2 §1.3) and DA's placed current unit (lag 0 until the first measured take; test takes are never
  measured takes, DA §3.2). A test write restarts the area's N1L and tempo-correction counts (A-LT-H2-1).

### 4.6 The summary screen (one phone screen; short copy)

- **Header:** PM §6.15's "Your starting levels are set" / "רמות ההתחלה שלכם נקבעו" (replaces Drills.tsx:3211, :3224
  and VoiceLevelTest.tsx's "Your voice path starts here").
- **Main list, the Level scale only,** one line per tested area, showing the record **after** the write:
  - written: "<AxisName> · Placed: Level N" (`placedLabel`, PM §6.16); Level 0 "Placed: First steps" / "שיבוץ: צעדים
    ראשונים";
  - kept (a lower result from one step): "<AxisName> · Placed: Level N · kept" / "<AxisName> · שיבוץ: רמה N · נשמר"; the
    reason ("This test measured too little to change it." / "המבחן מדד מעט מדי כדי לשנות.") is in the Details sheet;
  - unplaced in an area that opens only through placement (H2 §1.7a): "<AxisName> · Not placed yet" / "<AxisName> · עוד
    לא שובץ"; Details: "Opens when a test places you." / "ייפתח כשמבחן ישבץ אתכם.".
- **At most one confirm row** (§5.2): the area with the most lowered families; others behind "More (k)" / "עוד (k)", a
  sheet.
- **The family starts fold** behind "Details" / "פרטים" (a sheet): "{family} · Stage {n}" / "{family} · שלב {n}"
  (`stageLabel`; the voice summary's "level {n}", VoiceLevelTest.tsx:27, becomes "Stage {n}"), with the "inferred" mark.
- Done stays one button at the bottom.

### 4.7 What Done hands over

```ts
export interface LevelTestResult {
  starts: Starts;                         // testStart() / the voice starts
  runs: Run[];                            // every finished section and every channel check (§4.1)
  setup: Setup;
  lowerAreas: AxisId[];                   // the learner's "Use the test's" choices (§5.2)
  takes: number; clean: number;
}
// finishStrand pushes { kind: 'section', x: strand, s } (Drills.tsx:3321; VoiceLevelTest finishStrand, with skipped on a
// skip); checkDone pushes { kind: 'check', … }. onDone(result: LevelTestResult | null) replaces onDone(start)
// (Drills.tsx:3272, :702) and onDone(starts) (VoiceLevelTest.tsx:99, :218).
```

## 5. Re-tests (owner decisions 4 and 5; G4)

### 5.1 What a re-test may change

| Value | A higher result | A lower result |
|---|---|---|
| `placedTier` (per tested area) | raised | lowered from ≥ 2 measured section steps (a prior: always replaced, §4.4) |
| `into` (Technique sub-areas) | added to | a sub-area removed only from ≥ 2 measured steps of it (§4.4) |
| `drillStart` (per measured family) | raised | **kept** unless the learner confirms (§5.2) |
| `drillStart` (a family no step of this run measured) | raised by inferred places, never lowered | never lowered |
| a step's mark time (§6.1) | never re-stamped | never re-stamped |
| shown level, `rankHW`, `stageAFrozen`, Stage A records, closed steps, ✓ (§6.3), seals | never touched | never touched |

- A lowered `placedTier` lowers entry and counts as a `placedTier` drop for H2's exemptions (A-LT-H2-1). Items already
  in the rotation stay, and manual choice is never limited.
- **Accepted divergence:** when the learner keeps a higher start, the family's ladder starts high (and its "Placed"
  steps, derived from `drillStart`, stay) while the area's entry follows the lowered `placedTier`.

### 5.2 Keeping the higher start, and its sync (round 5 M1: an `ax:` row of outcomes)

**Carrier: the starts rows `ax:<inst>:starts:4:<k>`** (round 7 m4; SM §4.8's reserved drill-item rows, each with its
stale-write guard: a push built on an unseen row version is refused, pulled, merged and pushed again). `inst` = the
family's instrument as the code names it, `piano | guitar | bass | drums | voice` (plan.ts:22; round 8 m10); `k` = `fnv1a32(familyId) mod 4` (the hash of §6.3); the
modulus is in the key, and readers union every `ax:*:starts:*` row they find. `drillStart` and `drillStartAt` leave the settings
blob; the blind whole-blob settings push (App.tsx:974, :1050, :1109) no longer touches them.

```ts
// A starts row — per family, a legacy base and the test OUTCOMES (not the computed value), stored compactly:
// op = [next, mode, at36]: mode 0 = 'max', 1 = 'set'; at36 = Unix seconds in base 36 (6 characters).
type StartOp = { next: number; mode: 'max' | 'set'; at: string };     // in memory; 'set' = an accepted lower
type StartsRow = Partial<Record<FamilyId, { base?: number; ops: StartOp[] }>>;
// Merge (order-free, idempotent): base = max of both sides; ops = union by (at, mode, next).
// Compaction (deterministic, safe; round 6 m3), per family: (1) ops older than the family's newest 'set' are dropped
// (a 'set' overrides them); (2) a 'max' op is dropped when the family has a 'max' op with a later `at` and a `next` ≥
// its `next`. Any fold of what remains gives the same value, whatever ops arrive later, so each family keeps at most one
// 'set' plus a strictly falling run of 'max' ops.
// Size (rounds 7–8 m4 / m10): a stored op is about 16 bytes ([12,0,"t5k2m1"],), a family's key and base about 20.
//  - realistic: 10 re-tests per instrument give about H(10) ≈ 3 ops per family; piano's 54 families: 54 × (20 + 3 × 16)
//    ≈ 3.7 KB in all, under 1 KB per shard;
//  - worst case (bound): starts are capped at the family's TOP LEVEL NUMBER (levelTest.ts:765), so a strictly falling
//    run of 'max' ops is at most topLevel(f) long, plus one 'set'. Measured on today's catalogue (review round 8):
//    piano 54 families, top 48: 14.7 KB in all, 4.6 KB in the largest of 4 shards; guitar 8.2 / 2.5 KB; bass 9.3 /
//    3.1 KB; drums 4.8 / 1.9 KB; voice 1.5 KB largest shard. Fixture `lt-starts-rows-size` recomputes it and fails CI
//    above 20 KB per shard (raise the modulus under its own key if it ever does).
// at36 is 6 characters until 36^6 s (December 2038); it is left-padded to 7 then, so string order stays time order.
// The value read everywhere:
export function startsOf(row: StartsRow): Starts {
  const out: Starts = {};
  for (const [f, e] of Object.entries(row) as [FamilyId, StartsRow[FamilyId]][]) {
    let v = e!.base ?? 1;
    for (const op of [...e!.ops].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.mode === b.mode ? a.next - b.next : a.mode === 'max' ? -1 : 1)))
      v = op.mode === 'set' ? op.next : Math.max(v, op.next);
    out[f] = v;
  }
  return out;
}
// drillStartAt[f] (the time of the family's latest outcome) = the max op `at`; it orders nothing by itself.
```

```ts
// The test's outcomes. measured: per raw family, the areas of its measured section steps in this run, from runs
// WITHOUT `skipped`. lowerAreas: the learner's choices. cur = startsOf(row) on this device.
export function startOps(cur: Starts, next: Starts, measured: Map<FamilyId, Set<AxisId>>, lowerAreas: Set<AxisId>, at: string): Partial<Record<FamilyId, StartOp>> {
  const ops: Partial<Record<FamilyId, StartOp>> = {};
  for (const [f, v] of Object.entries(next) as [FamilyId, number][]) {
    const areas = [...(measured.get(f) ?? [])];
    const lower = areas.length > 0 && areas.every((a) => lowerAreas.has(a));     // Keep wins per family
    if (lower && v < (cur[f] ?? 1)) ops[f] = { next: v, mode: 'set', at };      // an accepted lower, only when really lower (round 6 m4)
    else if (measured.has(f) || v > (cur[f] ?? 1)) ops[f] = { next: v, mode: 'max', at };   // measured, or an inferred raise
  }
  return ops;                                                                    // unmeasured families with no raise: no op
}
```

- **The write** (Drills.tsx:703, Vocal.tsx:450, which overwrite `settings.drillStart` today): append `startOps(…)` to
  starts rows at Done. Online or offline, it is the same write: the row's guard merges it with whatever
  another device wrote, and `startsOf` folds every outcome in time order, so no device needs to pull first and no
  outcome is lost.
- **The confirm row** (one per area, §4.6 shows at most one): for an area with a measured family whose `next <
  startsOf(row)[f]`:
  - k = 1: en "{AxisName}: keep your starting point? This test placed it lower." / he "{AxisName}: להשאיר את נקודת
    ההתחלה? המבחן הזה שיבץ אותה נמוך יותר.";
  - k ≥ 2: en "{AxisName}: keep your starting points? This test placed {k} lower." / he "{AxisName}: להשאיר את נקודות
    ההתחלה? המבחן הזה שיבץ {k} נמוך יותר.";
  - buttons "Keep" (preselected) / "Use the test's" · "להשאיר" / "לפי המבחן". A family measured in two areas is lowered
    only when both rows say "Use the test's".
  Families no step of this run measured get no row and are never lowered.
- **One helper for every read** (round 6 M1):
  ```ts
  export const drillStartOf = (p: Progress): Starts => startsOf(unionStartsRows(p.axisRows));   // every ax:*:starts:* row
  export const hasStarts = (p: Progress): boolean => Object.keys(drillStartOf(p)).length > 0;   // "no start yet" = empty
  ```
  Every site that reads `settings.drillStart` on HEAD switches to it:
  - Drills.tsx :94, :476, :502, :811, :1114; the gates :1186 and :1246 (`!settings.drillStart` → `!hasStarts(p)`; a
    literal swap would never be falsy, since `{}` is truthy);
  - Path.tsx:204 (`withLadderFacts`) and its memo dependencies (:214);
  - coach.ts:241; the `levelTested` call site (`drillStartFamilies`, App.tsx:3808);
  - todayTech.ts: `priorTier` (:54–59), called directly by Drills.tsx:505 and through `matrixTierOf` (:43), whose
    callers are App.tsx:2099, :2164, :2185, :2981, :3516, :3635, :4882 and CoachTilt.tsx:34 (and its memo dependency);
  - `priorTier`, `matrixTierOf`, `ensureDayKey`, `todayTech` and `projectionInput` (todayTech.ts:43, :54, :116, :218,
    :247) take `Pick<Settings, 'courseStart'>` **plus** `starts: Starts` (round 7 m1: `priorTier` still reads the
    self-report from `courseStart`, todayTech.ts:56);
  - **Drills and CoachTilt have no `Progress` in scope:** App computes `drillStartOf(progress)` once and passes
    `starts` and `hasStarts` as props (Drills props, Drills.tsx:434; CoachTilt);
  - App.tsx:2544 (`todayDrills(…, settings.drillStart ?? {}, …)`), App.tsx:3883 and :4735 (`skillDrillsInKey(…,
    s.drillStart?.[family])`), and the `onTechTest` gate App.tsx:4139 (`!s.drillStart` → `!hasStarts(p)`);
  - the voice readers through `voiceStartNow` / `savedVoiceStart`.
  A token guard (`lt-starts-migration`; round 8 m8) strips comments (`//…`, `/* … */`) and fails on any
  `\bdrillStart\b` token left in src outside the §12 migration and the type declaration (progress.ts:467). The word
  boundary leaves longer identifiers alone (`drillStartOf`, `drillStartAt`, `drillStartFamilies`); `tsc -b` covers the
  changed signatures.
- **The coach's probe after a test** (rounds 7–8 m2 / m9): a family absent from `drillStartOf(p)` has no start. App
  passes **`tested`** = `testsDone[courseOfInstrument(ds.instrument)]` (Drills' own course, as `coachBackground`
  derives it, Drills.tsx:90–93; never the active course; round 9 m5) into Drills with `starts` / `hasStarts`; `coachBackground` (coach.ts:262–285)
  then sets `noProbe` for an unplaced family when `tested`, and returns `from: 1` for it, so the self-report's
  `firstTogether` start (coach.ts:269–270) never lifts a family the test did not place above level 1. Before any test
  (`!tested`) the coach behaves as on HEAD (probe, self-report start).
- **Traced cases** (fixture `lt-drillstart-sync-max`; base 7 unless stated):
  - A accepts a lower 7 → 4 at T1 (`set 4@T1`); stale B pushes anything; A re-tests at T2 → 5 (`max 5@T2`):
    fold 7 → 4 → 5 = **5**;
  - A measures f and raises 7 → 9 at T2 (`max 9@T2`); B re-tests at T3 without measuring f: no op: **9**;
  - A accepts a lower 7 → 4 at T1; B (still showing 7) re-tests **offline** at T2 and measures 6 (`max 6@T2`); B
    reconnects and its push is refused, pulled and merged; it also pushes an unrelated setting before pulling (the
    settings blob no longer carries starts): fold 7 → 4 → 6 = **6** on both devices.

### 5.3 When a re-test is offered (replaces "never again")

`offerDue` (courseStart.ts:219) keeps the **first** offer as is. A tested course goes to `retestDue`:

```ts
export const RETEST = { gap: 2, days: 30 } as const;
// areas: only areas whose record is test, n1l or migrated (live: not gone, not self, not teacher) and that this setup's strandsFor /
// voiceStrands can measure. Never an absent placedTier read as T0.
export function retestDue(cs0: CourseStartState | undefined, areas: { area: AxisId; placed: number; up: number | null; down: number | null }[], durable: { testsAt?: string; lastTestXpAt?: string }, today: string): AxisId[] {
  const cs = cs0 ?? {};                                                    // a legacy course without a start state
  if (cs.offerSnoozeUntil && cs.offerSnoozeUntil >= today) return [];
  if (durable.testsAt && daysBetween(durable.testsAt, today) < RETEST.days) return [];
  if (durable.lastTestXpAt && daysBetween(durable.lastTestXpAt, today) < RETEST.days) return [];
  if (cs.retestOfferAt && daysBetween(cs.retestOfferAt, today) < RETEST.days) return [];
  return areas.filter((a) => (a.up !== null && a.up >= a.placed + RETEST.gap) || (a.down !== null && a.down <= a.placed - RETEST.gap))
    .sort(byGapThenAxisOrder).map((a) => a.area);
}
```

- **`up`** = max(shown level, current form level); **`down`** = the current form level (H2 §1.7, Stage B). A shown
  level below `placedTier` is normal while placed and never triggers. Until current form is built, `down` is null for
  instruments and voice, and N1L corrects over-placement.
- **Durable windows:** `Progress.testsAt` and `Progress.lastTestXpAt`, both `Partial<Record<CourseId, string>>` of ISO
  times (the complete test row's `completedAt`; the `test-xp` row's `completedAt`). **Carrier: result rows**: both are
  derived by `applyResult` (class `'rebuilt'`, max per course, rebuilt over all server rows), so the 100-row `history`
  trim does not lose them (A-LT-TV-2). D18's writer reads `lastTestXpAt` (A-LT-B-2).
- **`CourseStartState.retestOfferAt?: string`** (ISO), written when the card is answered ("Test now" or "Not now").
  **Carrier: the settings blob**; `mergeCloudSettings` (storage/progress.ts:550) gains a field merger that keeps the
  later ISO per course for `courseStart.*.retestOfferAt`, so
  a stale push cannot bring an answered card back.
- **The card** names the area with the largest gap (ties: the course's axis order); with more areas due it adds "and
  {k} more" / "ועוד {k}". The course's own verb:
  - keys, guitar, bass, drums: en "Your playing in <AxisName> has moved past where the test placed you. A new test
    takes about 8 minutes." / he "הנגינה שלכם ב־<AxisName> התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־8 דקות.";
  - voice: en "Your singing in <AxisName> has moved past where the test placed you. A new test takes about 15
    minutes." / he "השירה שלכם ב־<AxisName> התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־15 דקות.";
  - down (when built): en "<AxisName> seems harder than where the test placed you. A new test can place you better." /
    he "<AxisName> נראה קשה יותר מהמקום שהמבחן שיבץ. מבחן חדש ישבץ אתכם טוב יותר.";
  - buttons: "Test now" / "Not now" · "לבחון עכשיו" / "לא עכשיו".
  The whole course test runs (every section; §3 starts each section from what is known).
- The learner can always open Find my level by hand; a test inside the window still writes its row and its
  `placedTier`, and pays no second 20 XP (D18).

## 6. The path: "Placed" steps and the durable ✓ (owner decision 3; G3)

### 6.1 Which steps, and their mark day

- **Ladder steps:** `tech:<level>` when its level is in `testedLevelIds(fam.levels, startsOf(row)[f], techDifficulty)`
  (levelTest.ts:775), and `vocal:<n>` below its family's `voiceStartNow`. They are **derived at render** from the synced
  starts rows (§5.2), as HEAD derives them from `drillStart` (`withLadderFacts`, Path.tsx:204;
  ladderFacts.ts:163–183): `ladderFacts` writes them into the returned **`PathFacts.placedBy: Record<StepId, true>`**
  instead of `tests`. A confirmed lower start therefore removes the family's placed steps above it by itself. The
  persisted `settings.pathFacts.tests` keeps only unit test-outs (P16, App.tsx:2898).
- **Ear steps:** derived from placement rows (SPEC-PLACEMENT §9.5), into the same `placedBy`.
- **The mark day** of a step is when it was first placed; a re-test never re-stamps it.
  - **Carrier: `ax:all:marks:8:<k>` rows** (the shard scheme and the tick keys of §6.3): `{ [tickKey]: <local day
    number, yyyymmdd> }`, merged by **union, earliest day per key**. Placed steps are catalogue ids (practice and check
    steps are never in `placedBy`), so their keys are course-free.
  - **Writer:** the test's Done handler (instruments, voice) and the Ear finish write the day for every step that is in
    `placedBy` after the write and has no entry yet. A step that leaves `placedBy` keeps its entry; placed again, its
    first day still stands. **Legacy:** the migration (§12 step 3) writes the migration day.
  - **Readers (round 5 M3):** no rule reads it any more (the quick-check ✓ reads the `pquick` flag on its row, §6.2,
    not a day). It is shown in the step's detail line, "Placed {date}" / "שובץ {date}".

### 6.2 The status (fits PM §5.1; one order for ladder and topic steps)

`stepLadder(opened, stars, secured, areaAtTier, placed, normal, everTicked)` and `checkStep` follow one order:

| Order | Status | When |
|---|---|---|
| 1 | closed | as PM §5.1 (3★ with `secured`, or the step's area level ≥ the step's tier); "Known from your playing" as PM §5.1 |
| 2 | ✓ kept | the step is in `everTicked` (§6.3): it shows its ✓ whatever its live record says; a slide or a 60-day gap shows PM §5.2's "refresh" line beside it, never instead of it |
| 3 | ✓ by quick check (topic steps only) | SPEC-PLACEMENT §9.5's own branch: a step in `placedBy` with a **`pquick` pass**: a `pquick` row of this step whose question items (ids without a `:mem` / `:timing` suffix) number exactly the row's `total` (every question answered), at least 2 (normally 3, §6.2 quick check), all first-try right; it ignores the P, ceiling and repetitions rules |
| 4 | **placed** | `placedBy[step]` and the normal rules give **less than their top states**: a ladder step below **near**; a topic step with no ✓, **or no own answer yet** (round 6 M3) |
| 5 | the normal rules | ladder: new · learning · near by its own takes; topic: `checkStep`'s rating rules (SPEC-PLACEMENT §9.5) |

- **A placed step stays placed** until the normal rules give near, closed or ✓ (a topic step: the rating rules give ✓
  **and** the step has an own answer), or a `pquick` check passes. A miss, a
  learning state, a failed quick check or a single own take never makes it worse: it stays hollow and skipped. It
  leaves `placedBy` only through a confirmed lower start or an Ear re-test's row.
- **The step-session carrier** (amendment A-LT-TV-3; **TV v32.2 §4.2.0 is canonical, adopted exactly**, round 8):
  the **`stepSession` open only** (topic steps and their practice steps, App.tsx:2016–2019; lesson and check steps keep
  their own ids; tech-step runs keep `tech-<course>-<ts>`, which `techOf` and `rowCourse` read) writes its result row
  with the session id **`step-<mode>-<stepEnc>-<ts36>`**: `mode` ∈ `step | probe | quick | pquick` (`pquick` = a quick
  check opened while the step was in `placedBy`); `stepEnc` = the step id with **`.` in place of `:`**
  (`topic.basics-highlow.1` for `topic:basics-highlow:1`; a practice step `topic:intervals-all:3~u4p1`, path.ts:1605,
  becomes `topic.intervals-all.3~u4p1`); `ts36` = `Date.now()` in base 36; lesson `topic`. Parser `stepOf(sessionId)`:
  `^step-(step|probe|quick|pquick)-([a-z0-9.~-]+)-([0-9a-z]{6,10})$` → `{ mode, stepId: decode(stepEnc) }` (`.` → `:`).
  The checkpoint open (App.tsx:1969) is out of TV's scope and keeps Lesson's own id.
  - **Why no colon:** item and event ids are `` `${sessionId}:${q.id}` `` (progress.ts:801, :872), and `subEvidence`
    counts sessions with `sessionOf(e.id)` = `id.split(':')[0]` (path.ts:985, :1015). A colon in the session id would
    collapse every step session of every topic into one session and the repetition rule (`sessions ≥ 2`, path.ts:1110)
    could never pass from path practice. With the `.` encoding `sessionOf` keeps the whole session id; TV pins it
    (`tv-step-session-sessions-count`, `tv-step-id-no-dot`: step ids never contain `.`).
  - Only catalogue topic steps can be placed and quick-checked; **practice steps (`~u<n>p<k>`) are never in
    `placedBy`**, so their `ownAnswered` / `quickPassed` entries are inert.
  - `openGenerated` (App.tsx:1351) gains `extra.sessionId`; the path-step open (App.tsx:2017–2019) passes
    `step-${how}-${enc(step.id)}-${Date.now().toString(36)}`, and Lesson uses it instead of its own id (Lesson.tsx:156).
    The slot and `SavedSession` keep it, so a resumed session keeps its id and its mode.
  - **The quick check is built fitted** (rounds 7–9): `quickCheckLesson(step, seed, voiceRange: VoiceRange | null |
    undefined): LessonDef | null`:
    1. draw `stepSession(step, seed, 'quick')` (3 questions), then top-ups of **3 questions each** from the same step
       (`topicLesson` of the same topic and level, seeds seed + 1 … seed + 8), keeping only questions that **fit**:
       with a range, `fitQuestion(q, range) !== null` (voiceFit.ts:71; a question with no sung part always fits),
       applying its fitted form; **with no range set, sung questions are not offered: only non-sung questions are
       kept** (round 9 m3); never `fitLessonToRange`'s keep-all fallback (voiceFit.ts:76–80);
    2. stop at 3 fitting questions; **renumber** them `${topic}-1 … ${topic}-n`, so question, item and event ids are
       unique in the row (round 8 m4);
    3. return the lesson with n = min(3, fitting) when n ≥ 2, else **null** (also when no question fits, or none is
       left without a range).
    Lesson's own fit (Lesson.tsx:159) then changes nothing.
  - **Decided at render, with a seed from the step's own stable state** (rounds 8–9 m3 / m2): the path's view
    computes, for every placed topic step, `seed = fnv1a32(step.id + '|' + (pquickCount[step.id] ?? 0))`, where **`pquickCount:
    Record<StepId, number>`** is a `'rebuilt'` field: `applyResult` counts the distinct `pquick` session ids per
    `stepOf(sessionId).stepId` over all synced rows, as it does for `quickPassed` (A-LT-TV-2), so it never decreases and
    is the same on every device after a sync (round 10 m2; a device offline between two checks may repeat a draw,
    accepted),
    and `quickCheckLesson(step, seed, settings.voiceRange)` (memoised per step, count and range). Non-null: the action
    reads "Quick check" / "בדיקה קצרה"; null: "Practise" / "תרגול". There is no day in the seed, so render and tap
    always build the same lesson and the label never lies; a retry after a failed check gets new questions because the
    count has grown.
  - **App.tsx:2017's mode order** (rounds 6–8): `mode === 'practice'` → `step`; else `x.state === 'placed'` **and**
    `quickCheckLesson(…) !== null` → **`pquick`** with that lesson; else `x.probe` → `probe`; else `x.state === 'quick'` →
    `quick`; else `step`. So a placed step that is also a first-week probe opens the quick check, and a placed step with
    no possible check opens its step session.
  - **Save keys are built from the tick key** (rounds 8–10 m7 / m4 / M1): a step session saves under
    `pathstep:${tickKey(course, step.id)}:${mode}` (`step`, `probe`, `quick`, `pquick`) and the checkpoint (App.tsx:1969,
    which keeps its own Lesson id and no mode) under `pathstep:${tickKey(course, step.id)}`. So a catalogue topic step
    keeps `pathstep:topic:<t>:<l>:<mode>` (shared across courses, as its ✓ is), while every unit-scoped step's save names
    its course: `pathstep:keys/check:u3`, `pathstep:keys/topic:intervals:2~u5p1:step`. `openGenerated`
    (App.tsx:1358–1359, `loadSession(key)`) then only ever finds a save of this course's step and of the mode being
    opened; a tap resumes it with its id.
  - **The two slot-key parsers** (App.tsx:3388–3392 `againGenerated`, App.tsx:3796–3797 `stepOpenNow`) take
    `key.slice(9)`, strip a trailing `:<mode>` (no step id ends in `:step`, `:probe`, `:quick` or `:pquick`), then split
    a leading `<course>/`. A key whose course is not the active course is **not on this path**: no "✓ now", no "Again".
    Otherwise "✓ now" finds the step after a passed quick check, and "Again" opens `openPathStep(…, 'practice')` (mode
    `step`).
  - **`continueSession`** (home / boot resume, App.tsx:1407–1410) reads the same prefix: a save whose course differs
    from the active course **switches to that course first** (`switchCourse`, courses.ts:398–415), then resumes, so a
    unit-scoped save never opens inside another course. The home "continue" card names the save's course when it is not
    the active one ("Keys · Checkpoint 3" / "פסנתר · נקודת בדיקה 3"), so the switch is never a surprise.
  - **Legacy saves** (rounds 10–11): a **standing filter** in `readAll` (resume.ts:44) skips every `pathstep:` save
    whose id, after stripping a trailing `:<mode>`, `isUnitScoped` and has no `<course>/` prefix (an old
    `pathstep:check:u3` or `pathstep:topic:x:2~u5p1:step`). It runs on every read, so `latestSession()` (the home card,
    App.tsx:3776, and the boot resume, App.tsx:1457–1465) and `loadSession` never return one, with no ordering or flag;
    such saves age out within 14 days (resume.ts:60–68). A legacy unsuffixed save of a catalogue topic step resumes only
    on that step's `step` open.
  - The session id already syncs (`toRow`, cloud.ts:97–118) and is unique per row.
- **Own takes and answers** (round 6 M3, coordinator decision):
  - ladder: non-test entries of the step's items in the timed records `passLog` and `history` (an item state holding
    only `ItemState.test` has none); the ladder's normal states are built from them, as today;
  - topic: an **own answer** of step s is a non-`test`, non-`set` item of a result row whose `stepOf(sessionId).stepId
    === s.id`. It is used for exactly two things: **(a) ending a Placed state** (a placed topic step needs at least one
    own answer before the rating rules' ✓ ends it; `ownAnswered`, derived from rows, A-LT-TV-2) and **(b) the `pquick`
    pass** (order 3). **The normal ✓ rating rules keep reading the sub-skill evidence as they do today** (path.ts:1086–1126,
    SPEC-PLACEMENT §9.5): free topic practice (`openTopic`) and workout practice still tick unplaced steps, and still
    count toward a placed step's ✓ once that step has an own answer.
- **Shows** a hollow mark (PM §5.0) and one short line, with the quick check as its action (topic steps) or the step's
  own take (ladder steps):
  - instruments: "Placed · play to confirm" / "שיבוץ · נגנו לאישור";
  - voice: "Placed · sing to confirm" / "שיבוץ · שירו לאישור";
  - Ear: "Placed · answer to confirm" / "שיבוץ · ענו לאישור", action "Quick check" / "בדיקה קצרה" (3 questions,
    path.ts:2004), which stays the action after a failed check: a later passed check confirms.
  Never a ✓, never "closed", never "done".
- **Skippable:** `nextStep` and the workout's `nextForBlock` (workout2.ts:946) both pass over placed steps.
- **Not closed:** the seal (PM §5.3) counts a placed step as not closed; `nearMastery` counts it as missing.
- **No XP, no stars, no badge** from `placed`.
- **checkStep** (path.ts:1080) returns the new `CheckVerdict` state `'placed'` for a ladder step in `placedBy` while
  its normal state is below near; "✓ from your playing test" goes. The topic-step branch (path.ts:1086–1126) is
  SPEC-PLACEMENT §9.5.
- **The first steps:** `playsPastFirstSteps` (path.ts:1066–1075) reads only `facts.steps` with own stars. A first-step
  family passed only through `placedBy` is `'placed'`. When own takes show a later step, `checkStep` (path.ts:1083)
  keeps `'tested'` with "You already play past the first steps" / "אתם כבר מנגנים מעבר לצעדים הראשונים".

### 6.3 Any ✓ once shown stays (coordinator decision)

- **One set, keyed by `tickKey` across courses** (round 8 M1):
  ```ts
  // Unit-scoped ids name a unit's slot, not content: every course numbers its units u1, u2, … (path.ts:1673), so
  // `check:u3` (path.ts:1710), `game:u16:playback` (path.ts:1691) and `topic:intervals:2~u5p1` (path.ts:1605) mean
  // different things in different courses. Structural rule (round 9 M1): an id is unit-scoped when it holds a unit id
  // `u<n>` as a `:`-separated segment or after `~`.
  export const isUnitScoped = (stepId: string) => /(^|:)u\d+(:|$)|~u\d+p\d+$/.test(stepId);
  export const tickKey = (course: CourseId, stepId: string) => (isUnitScoped(stepId) ? `${course}/${stepId}` : stepId);
  ```
  **Every id prefix on HEAD** (review round 9 walk of every course's path):
  - **course-free** (catalogue content, or the id names its own course or instrument): `topic:<t>:<l>`, `tech:<level>`,
    `vocal:<n>`, `lesson:<id>`, `rep:<course>:<id>`, `licks:<course>:…`, `transcribe:<course>:…`, `bonus:<course>:…`,
    `moment:<inst>:…`. A step shared between paths (a topic step reached as a bridge in the keys path, `withBridges`,
    and in the Ear path) shows its ✓ in every path that holds it;
  - **course-qualified** (`<course>/<stepId>`; unit-scoped by the structural rule): `check:u<n>` (path.ts:1710), `review:u<n>` (path.ts:1675),
    `game:u<n>:<game>`, and every practice id `…~u<n>p<k>`. `ear/check:u3`, `keys/game:u16:playback` and
    `keys/topic:intervals:2~u5p1` tick only their own course's step.
  **Guard `lt-unit-scoped-ids`** (round 10 m1: by where an id comes from, not by the regex): the walk builds every
  course's path (40 units, steady and placed models, explorer and pro tracks), **once with `reviewDue: 3`** so
  `review:u<n>` is emitted; then
  1. no `stepCatalogue()` id and no `NEIGHBOUR_MOMENTS` id is `isUnitScoped` (a catalogue id with an accidental `u<n>`
     segment fails);
  2. every emitted id that is in neither set (a unit generator's id: `check:`, `review:`, `game:u<n>:`, practice `~`) is
     `isUnitScoped` (a future unit form that writes its unit differently fails);
  3. two courses may share an unqualified id only if it is in `stepCatalogue()` or the moments list (membership, not a
     prefix).
  It runs as one vitest per course with an explicit timeout of 60 s each (about 35 s for the 12 walks in all, round-11
  measurement), never under the 5 s default.
- **Carrier: `ax:all:ticked:8:<k>` rows** (round 5 M4, m3), the only ✓ carrier in both specs. The shard count is part
  of the key; `k` = **FNV-1a 32-bit** over the UTF-16 code units of the tick key (offset basis 2166136261, prime
  16777619, unsigned), `mod 8`. Test vectors (fixture `lt-shard-hash-vector`): `fnv1a32('topic:basics-highlow:1')` =
  32979579 (shard 3); `fnv1a32('tech:scales-1')` = 2493213092 (shard 4). Content: `{ [tickKey]: <local day number, yyyymmdd> }`, merged by **union,
  earliest day per key**. Locally in `Progress.axisRows` like the other `ax:` rows. `everTicked` is the union of
  **every** `ax:all:ticked:*` row found, whatever its modulus, so a later build with another shard count (written
  under its own key, `ax:all:ticked:16:<k>`) and an older build never lose a tick.
- **Size guard:** about 30 bytes per entry; the whole catalogue (840 Ear topic steps plus every ladder step of every
  instrument and voice) fully ticked must fit each shard under 24 KB; test `lt-ticked-rows-size` enumerates the
  catalogue and fails CI before any shard could pass it. At run time a shard that would exceed 24 KB is **never
  dropped**: the push is refused with a logged error (`console.error` plus the sync diagnostics) and the row stays local
  and complete; the fix is a build that writes a larger modulus under its own key (readers union both). drillSync's
  silent drop above 30,000 characters (drillSync.ts:18, :60) becomes this logged refusal for `ax:` rows.
- **A step enters it** when it first shows a ✓: `checkStep` returns `'tested'`, the step closes, a unit test-out passes
  it, or a `pquick` session of it passes (§6.2 order 3).
- **Writer, never in render:**
  - a pure `newlyTicked(course: CourseId, view, everTicked): TickKey[]` (the course is required; round 9 m1) over the
    same view Path builds (`withLadderFacts` + `decorateMastery`, Path.tsx:204–228), returning `tickKey(course, id)`;
  - **a post-render effect** (rounds 10–11 m3), in the component that renders a course's path view (Path.tsx:204–228):
    ```ts
    const pending = useRef(new Set<TickKey>());
    useEffect(() => {
      const keys = newlyTicked(course, view, everTicked).filter((k) => !pending.current.has(k));
      if (!keys.length) return;
      keys.forEach((k) => pending.current.add(k));                       // in flight: later renders skip these keys
      void updateProgress((p) => {
        const add = keys.filter((k) => !everTickedOf(p).has(k));         // computed from the fresh progress
        return add.length ? withTicks(p, add, today) : p;                // nothing new: p unchanged, no write, no render
      }).then((next) => { setProgress(next); keys.forEach((k) => pending.current.delete(k)); });
    }, [view, everTicked]);
    ```
    `usePathView`'s memo (Path.tsx:209–219) gains the identity of the ticked rows (`everTicked`) as a dependency, so a
    tick pulled from another device (order 2) shows at once. So a ✓ that was shown is written right after it is shown,
    never during render, and many re-renders while one write is in flight give one write;
  - the session-end handler (`notePathResult`, App.tsx:2870–2906) writes **the active course only** (round 11 m2): the
    pending ticks of App's memoised `pathView` (App.tsx:1832) **before** the session's result is applied, then applies
    the result, then the ticks of the new view (a passed `pquick` row is decided here, from the row just written); its
    early returns (:2892, :2906) come after both writes. A non-active course's ✓ is shown only on that course's Path
    screen, where the post-render effect already wrote it, and a ✓ derived but never rendered is covered by the
    first-start seed;
  - the test-out writer (App.tsx:2898) writes its steps at once;
  - **at the build's first start** the ticked rows are seeded for the active course from its live view, and for each
    `c ≠ activeCourse` in `pathFactsBy` from `pathInputFrom({ ...s, activeCourse: c, pathFacts: s.pathFactsBy[c],
    pathKeep: s.pathKeepBy?.[c], pathFactsBy: { ...s.pathFactsBy, [s.activeCourse]: s.pathFacts } }, p)` (which already
    applies `withLadderFacts`, Path.tsx:204), then `buildPath` and `decorateMastery`, writing `newlyTicked(c, view, ∅)`
    (round 11 m4: the live active facts, never `pathFactsBy`'s stale parked copy of the active course, courses.ts:405–408;
    §12 step 3).
  So a ✓ shown on any course's path is written right after it is shown, before a lower re-test in any course can
  compute it away.
- **Readers:** they test `everTicked.has(tickKey(course, s.id))`; with no course (`PathInput.course` undefined, the
  old mixed path, path.ts:224–225) a unit-scoped id is never ticked. `stepLadder` (§6.2 order 2); `checkStep` (a step
  in `everTicked` returns `'tested'` with its reason; the
  withdrawal rules path.ts:1097 and :1119 show "refresh" instead of removing it); the seal (PM §5.3: a ticked concept
  node counts as ✓).
- **Path rebuilds keep ticked steps** (frozen units only). In SPEC-PLACEMENT §6.1 (the frozen unit's unplayed steps
  re-chosen after a drift), §6.2 (the demote rebuild) and P14's rebuild after a placement, a step that is closed or in
  `everTicked` counts as **done**: it stays in its frozen unit and is never re-chosen. Projected units are recomputed by
  `buildPath` on every build (path.ts:1733, not persisted); there a ticked step counts as `'tested'` (done).
- **A re-test** that lowers internal ratings or `placedTier` changes no step in `everTicked`, on any device.
- **Seals:** persisted seals, seal XP and seal badges already awarded are kept; the seal is re-derived only for units
  not yet sealed.

## 7. What a test writes (owner decision 6; G5)

The mechanics are canonical elsewhere; this section lists what applies to each test and adds nothing to them.

| | Instrument test (SectionLevelTest) | Voice test (VoiceLevelTest) |
|---|---|---|
| A take | `applyTake(…, { test: true })` (A-PM-3 step 1): ladder fields unchanged, only `ItemState.test`; `drillEvents(…, { test: true })` (step 2); `onTake` XP 0 and `m.test` so `App.take()` books nothing (step 3); `recordDrillNow` skips stats and snapshot (step 4); ledger kind `test` (TV step 6). Drills.tsx:3358–3359 and the channel checks :3423–3424 | no `recordVocal`, no vocal ladder or `vocalPassed`; the sung item's note-shape fingerprint enters `channelSeen` (PM §3A.8); clock kind `test` |
| Counting | `TechLevelTest` owns `takes` and `clean` (TV §4.2 step 5) | `onTake` increments `takes` (and `clean` on a pass); both live in `Saved` (toneturn.voiceTest.v1, device-local). The `take` state stays a render key only |
| The save | — | `Saved.runs: { family; st; skipped? }[]`: every finished section's final state, appended by `finishStrand`; plus the current `si` / `st`, `starts`, `takes`, `clean`, at the end `summary`, and `range` and `savedAt`. A resumed test computes `placedTier` from all of `runs`. The save is dropped when it is older than 7 days, or when the learner's range differs from `Saved.range`. An old save without `runs` reads its finished sections as unmeasured |
| The row | one row at the end: `onTestEnd(complete, { takes, clean })` from the unmount, `testResult(course, …)`, lesson `technique-test`, session `test-<course>-<c\|a>-<ts>`, course `courseOfInstrument(ds.instrument)`, `xp` 0 (TV §4.2 step 5); 0 takes, no row | one row at `onDone`, only with `takes` ≥ 1: `testResult('voice', takes, clean, true)`: lesson `technique-test`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), `firstTry` scaled to it, no `durationMs` (§14 A-LT-TV-1). 0 takes: no row, no `test-xp`, no placement |
| Leaving | an `a` row from the unmount (TV) | the save is kept until `onDone` (`finishStrand` no longer calls `clearSaved()` before the summary, VoiceLevelTest.tsx:145); a resume at the summary shows it again. A left test resumes and never writes an `a` row |
| XP | one `test-xp` row, 20 XP, session `testxp-<course>-<yyyymmdd>`, only on a complete test with ≥ 1 take and `lastTestXpAt[course]` absent or ≥ 30 days old (D18 as amended, A-LT-B-2) | the same, course `voice` |
| Placement | §4 (`placedTier`, in `ax:<course>:store`), §5.2 (start outcomes, `ax:<inst>:starts:4:<k>`) and §6.1 (mark days, `ax:all:marks:8:<k>`), only on a complete test with ≥ 1 take | the same |
| Streak | the `test` row's day is a streak day (owner 2026-12-01; TV §4.2 step 0b), complete or abandoned | the same, when the row is written (≥ 1 take) |
| Never | practice day, session (`sessionsSince`), measured minutes, Momentum, quest, challenge, badge, Ear cold trial or readiness (B6, PM §3A.8) | the same |

- `levelTested` reads `testsDone[c]` (TV §4.2) and keeps its `drillStart` branch; a voice row also sets
  `testsDone.voice` and `testsAt.voice`.
- A test's takes are never measured takes (DA §3.2), so they never end an area's lag-0 window, never count for N1L and
  never feed a cold check.

## 8. Piano (built in 0.80; current sections in levelTest.ts)

| Section | Steps (key) |
|---|---|
| Hands | scales-1 (G) · scales-3 (D) · arpeggios-3 (F) · scales-5 harmonic minor (A) · fingers-6 Hanon 16ths (B♭) · (later additions, §11) |
| Chords — jazz/both | cadences-1 (G) · voicings-2 7ths (F) · voicings-3 shells ii–V–I (B♭) · voicings-4 rootless (E♭) · voicings-9 two-hand / drop 2 (D) |
| Chords — classical | cadences-1 · cadences-2 · cadences-4 · cadences-5 |
| Comping (jazz track only) | the jazz-list steps whose sub-area is not Solo (STEP_SUB): voicings-6 blues shells · k-organ-1 · k-pop-3 · k-brazil-3 · k-montuno-6, -14 · k-gospel-5 · k-nola-2, -7 (the Latin, gospel and soul-jazz steps) |
| Solo piano (each chosen track) | the comp-list steps whose sub-area is in the Solo area (STEP_SUB): accomp-1 · k-lh-8 · voicings-11 comping rhythms (LH alone) · accomp-3 stride · k-tex-6 · voicings-14 (LH alone); classical track: accomp-1 Alberti · control-7 melody over Alberti · accomp-3 |
| Reading (`k-read`, AUDIT-6 Stage B) | k-read-1 · 3 · 5 · 6 · 8 · 10 · 12 · 14 (graded sight-reading, levelTest.ts:192–201) |
| Ear at the keys | k-ear-1 · k-ear-2 · k-ear-4 melody · k-ear-5 bass line · k-ear-6 progression |
| Jazz lines (jazz/both) | harris-1 · harris-7 · k-bebop-1 · k-bebop-4 |

**Built (owner definitions 2026-12-15; SPEC-SOLO-PIANO v0.4 §1.1, §1.3).** Comping is two hands and jazz only, and every LH pattern is Solo piano. There is no classical Comping section. The piano sections are **not a hard-coded list per emphasis**: `pianoStrands(tracks)` takes the learner's chosen tracks (`tracksOf`, one record; callers: the test screen, the re-test offer, the migration) and keeps a step when it counts in at least one chosen track (`itemInTrack`: shared steps once, a track's own V / O steps for that track; Comping, Jazz lines and Reharm have only jazz steps, so a classical-only learner is never asked them, and a jazz-only learner gets no classical-only chord step). The comp-list steps are filed by the one step table: a step whose sub-area (`STEP_SUB`) is in the Solo area goes to the **Solo piano** section, the rest of the jazz list to **Comping**; a future move in `STEP_SUB` moves the step here with no edit. Of the SOLO §1.3 moves, the `STEP_SUB` rows of `voicings` (11, 14, 17), `accomp` (6, 16), `k-reharm-7`, `jazz-8`, `k-ctx-3`, `k-souljazz`, `k-brazil-1, -10` and `k-montuno-19` are applied (ids unchanged). Not applied yet: `k-comp-1/2/6/7/8`, `k-gig-4/6/8`, `k-harm-1`, `k-solo-11/12`, `k-bebop-7/11`, `k-tune-11…15`, `k-tpair-3/7` (each of them breaks the key-session round-capacity sim, tests/keySessionSubArea.test.ts L3 / L7 at 20 min, and needs that scheduler reviewed with it), `k-pop-6` (waits for SOLO G7) and the §1.5 new ids. The live area rank (`LEVEL_HOME`, areaMap.ts) still files `voicings-11/-14/-17` under Comping until the promotion chunk, so a Solo step's placed area in `areaOfRung` can differ from its section.

**v2.14 (SPEC-SOLO-PIANO v0.6 §10, owner 2026-12-16; spec text, code on its build list).** Solo piano has four sub-areas by the LH's role (Bass, LH harmony, Harmonize a given melody, Chord melody); `lefthand` and `melodychords` are retired. The Solo piano section still takes every comp-list step whose `STEP_SUB` is in the Solo area, so the re-filing needs no edit here; the section places a level per Solo sub-area. The **Reharm strand** (`reharm`, "Reharm by rule") moves with its sub-area: it is the Harmonize part of Solo piano, titled "Harmonize a melody" / "הרמוניזציה של מנגינה", still kept only when a melody can be played and checked (MIDI); in a harmonize step the learner plays the melody from L0 (the app-played scaffold S0 is never a test step). A mixed LH step (stride) placed clean places Bass and LH harmony by its component grades; a failed component places nothing. Chord melody starts at L5, so its section starts no lower than L5. The mixed-section start (§4, weakest known area) reads the four sub-areas, not one Solo area.

Without MIDI, steps a microphone can't measure (loudness, release, pedal) are left out. In the piano course,
"find my level" opens this test from every entry point (0.79.1).

## 9. Guitar, bass, drums (0.81)

The same engine and screen (`strandsFor`). Only steps that the player's setup shows are offered (guitar add-ons,
the bass track and tuning, a practice pad or an acoustic kit by microphone). The old per-family probes with tempo
staircases are gone.

| Instrument | Sections |
|---|---|
| Guitar | Hands (fretting, pentatonic, 3 nps, CAGED, sweeps) · Chords (open → barre changes) · Rhythm playing (strums → funk 16ths, bossa) · Lead (slides, bends, vibrato, bend phrases) · Reading by position · Ear · Jazz comping (jazz add-on) |
| Bass | Hands (plucking, fretting, 16th stamina) · Time and pocket (pulse → click drops out) · Chord tones (roots → 2-octave 7ths) · Walking bass (by the bass track) · Reading · Ear |
| Drums | Hands (strokes, singles, doubles, switching) · Grooves (rock → 16th funk) · Fills · Reading · Independence · Ear |

## 10. Voice

Since 0.84 the voice course's Find my level is its own sectioned test (src/engine/voiceLevelTest.ts,
src/ui/VoiceLevelTest.tsx), on the same state machine as the playing tests: sections Pitch, Time feel, Songs with the
band, The singer's ear, Sight-singing, Scales, Agility; up to six real levels per section, spread over the family; one
take per step in the real exercise screen (count-in, click, now-cue); clean = the level's pass mark, "almost" = within
15 points (one more take, starting at once). The result is each family's start (drillStart, the level after the hardest
clean one) and, since v2, each voice area's `placedTier` (§4) and one `test` row (§7). The old 2½-minute probe is gone.
0.85: range and microphone-delay setup before the first take, the mic asked for at Start, auto-advance after each
graded take (1.8 s pass / 2.8 s miss), progress saved (toneturn.voiceTest.v1; every section's state, dropped after 7
days or on a range change) and resumed. "Skip this section" keeps the section's measured takes as raising evidence only
(§4.1). The generic placement's voice domain (singing, technique, agility ratings) stays for the Skill Map's "measure
voice".

## 11. Everything the course covers (2026-11-19)

Owner: "the level test must check everything the course covers" (he saw radar axes it never tested). Every family a
course's path teaches is now placed by some step — measured by a step of its own, or placed by a step that asks the
same skill at that level — and every radar axis has a measured section (tests/levelTestCoverage.test.ts). Only a step of
its own counts for `placedTier` (§4.1).

- **Search:** a long section climbs further on a clean take (`jumpOf`: two steps, or ⌈(n−2)/3⌉), so its top step is
  reachable within the four takes (before, steps past the 8th of a section were never offered).
- **Every step reachable (0.146.3; §3.3):** the climb is budgeted by the takes left (`nextStep`: at least two steps up,
  at least to n − 2^(left−1), at most lo + 2^(left−1)), so every step is offered on some verdict path and every tier a
  section covers can be the result (tests/levelTestPaths). A section of 10+ steps gets a fifth take (`strandTakes`), and
  so does a 9-step section started at its first or last step.
- **Piano:** new section *Rhythm and meter* (k-rhythm 1 · 4 odd meters · 6 cross-rhythms). The first steps (k-first)
  are placed by the hands steps and by any step harder than the whole family. The jazz pianist's test shows the core
  hands steps the jazz path keeps (`pathPianoLevels`) — the hands section used to vanish for the jazz emphasis.
- **Guitar:** voice leading on the neck (g-vl 1–2) tops the chords section; the prog add-on's odd-meter riffs (g-prog
  1–2) top the rhythm section; short Fingerstyle and Flamenco sections with those add-ons.
- **Bass:** legato and natural harmonics (b-legato 3, b-ext 1) top the hands section; the tumbao (b-latin 1) tops time;
  an AABA tune (b-jform 2) tops walking and places the standards ladder. New sections: Fills and solos (b-impro), Slap,
  Pick (+ the prog track's pick riffs), Odd meters (b-odd, b-poly; prog track), Bowing (upright only). The upright
  track's positions, scales, pizzicato, walking and reading are placed by the hands, walking and reading steps.
- **Drums:** reading places meter counting (d-count); new sections Middle-Eastern grooves, Latin grooves, Odd meters
  (d-count 3, d-prog 3 and 6) and Song form (d-form 2, d-song 3 and 5).
- **Voice:** new sections Breath & sustain (v-breath), Dynamics (v-dyn) and Standards (v-standards, one take with the
  band like a song); harmony singing (v-harmony 1–3) is placed by the ear section's harmony-hold steps
  (`withRelatedStarts`). Vibrato, range-finding, inflections, scat over a form and Barry Harris lines are item kinds
  with no test step yet; their areas are still placed by the sections that exist (Pitch, Time, Range & agility,
  Harmony, Sight-reading; Improvisation only when a one-take scat item fits, §4.3).

## 12. Migration (local; no users, no notices)

1. **`drillStart` moves to the starts rows `ax:<inst>:starts:4:<k>`** (round 5 M1; sharded since v2.7). At the build's first start each device writes its
   `settings.drillStart` as the families' `base` values (merged by max across devices); no ops. Nothing is lowered.
   From then on every reader reads `startsOf` (§5.2), and `settings.drillStart` is read-only legacy: no writer, removed
   from the settings blob one release later. v2.4's `drillStartAt` / `drillStartPending` settings keys were never built
   and are dropped.
2. **`placedTier` seed** (`migratePlacedTier`, once per course and device, at the build's first start), for a course
   that is `levelTested`:
   - per family f of the course with a saved start **> 1** that **has a rung of its own** in the current `strandsFor` /
     `voiceStrands` (any of its levels is a rung's level), not a MIDI-only or pedal family: per area a,
     `startTierOf(f, start, a)`;
   - **voice:** skipped when the learner's range is not set; the seed runs on the first start after a range is set;
   - per ranked area: the lower median over those families, `snapDown` (§4.4; null writes nothing); an area with none
     gets no record;
   - **`into`** (round 4 m6): for Technique, every sub-area for which a family start proves a level at or above the
     sub-area's first content tier;
   - written as `{ t, src: 'migrated', at: testsAt[course] ?? PROGRESS_EPOCH, into? }`. **It is a prior** (§3.1): every
     class beats it in the merge (§4.5), and the first real test replaces it from any number of steps, `gone` included
     (§4.4).
   - **Stated bias:** only starts > 1 are read, so families the old test asked and the learner missed (start 1) are
     not seen and the seed leans high. Accepted: there are no users, the owner's two calibration accounts are the real
     case, the seed only starts sections (one tier lower, §3.2), and any real test replaces it.
3. **Path facts, marks and ticks:** nothing moves. Ladder "tested" facts were derived at render from `drillStart` (§6.1)
   and are `placedBy` from this build on.
   - **Marks:** every step in `placedBy` at the build's first start gets the migration day in `ax:all:marks:8:<k>`.
   - **Ticks:** the ticked rows are seeded, for the active course from its live view and for each other course in
     `pathFactsBy` from the §6.3 input (live active facts in `pathFactsBy`), with every step that shows a ✓ under the new
     rules at that moment, keyed by `tickKey(course, id)` (§6.3).
     HEAD's derived "✓ by test" ladder steps are not a ✓ under the new rules, so they show as "Placed" (no users, no
     notice). Persisted seals stay.
4. **Old rows:** `tech-<ts>` and legacy `technique-test` rows are read by TV's legacy rule (`testsDone`); none is
   rewritten. `testsAt` and `lastTestXpAt` are derived by `applyResult` from the server rows (legacy test rows count as
   complete). Ladder state, events and XP written by old test takes after `PROGRESS_CUTOFF` stay.
5. **`CourseStartState.retestOfferAt`:** absent = never answered.
6. **Saves:** unprefixed unit-scoped `pathstep:` saves are never read (the standing filter in `readAll`, §6.2).

## 13. Guard tests (fixtures)

| Fixture | Asserts |
|---|---|
| `lt-first-test-default-start` | no measured fact, no prior and report new / bit / none: start step 1 (n ≥ 4) or 0 (n < 4) |
| `lt-prior-one-tier-below` | each measured source alone (shown level, a `test` / `n1l` record, `drillStart` > 1) gives `sectionStart` = the hardest step with tier ≤ known − 1 (ties: lowest index), else the lowest-tier step; a `migrated` / `self` record or "well" only without measured facts; a `gone` record is ignored (no NaN); facts read once at Start |
| `lt-prior-mixed-section-weakest` | piano `comp` with Harmony known T6 and Comping known T1: the section starts from T1 |
| `lt-start-tier-per-area` | a `voicings` start proving T6 Harmony levels and T2 Comping levels counts T6 for Harmony and T2 for Comping; each level at its lowest spec index; hidden and front-loaded levels handled by `testedLevelIds` |
| `lt-prior-out-of-order-section` | on piano `comp`'s tier list (1,4,3,5,8,2,6,3,8,2,4,4,3,3,2,4), known T2 starts at a T1 step and known T4 at a T3 step |
| `lt-start-rule-every-section` | for every section of every instrument, voice and setup, and every known 0–8: the chosen step's tier ≤ known − 1, or it is a lowest-tier step when none is; on `contentTierOf` once SM phase 2a lands (the tests/levelTestPaths proxy until then) |
| `lt-prior-every-step-reachable` | drives `startState` / `recordTake` / `advance`: for n = 2…16 and every start 0…n − 1, every step is offered and every result is reachable, at most 5 takes |
| `lt-state-start-and-log` | `startState` sets `start`; `recordTake` appends to `log` |
| `lt-level-home-area` | `voicings-11` and `voicings-14` count for Comping, `d-first-7` for Sight-reading, in the start, the result, the confirm rows and the migration; `drillStart` keys stay the raw families; voice reads `areaOfRung` |
| `lt-placed-tier-median` | sections proving T2, T4, T5 → T4; T2, T4 → T2; an "almost" edge at T3 (no clean) → 2; nothing proven and a first-tier step missed, first tier 0 → `t: 0`; an area measured only by T4–T5 steps (first tier 0), all missed → `t: null` (no record on a first test; a measured T6 kept from 1 step, `gone` only from ≥ 2) |
| `lt-stray-miss-not-zero` | the round-2 `comp` case: `voicings-6` (Harmony) missed in `comp`, the chords section proves T5 → Harmony T5; a re-test with a T6 record lowers to T5 only from ≥ 2 measured section steps, never to 0 |
| `lt-almost-is-not-a-miss` | a lone trailing "almost" and `[almost, not]` at the easiest step: no tier and no 0 from it, and no `drillStart` move |
| `lt-nothing-proven-high-first-tier` | for every area with `areaFirstTier` > 0 in `lt-area-first-tier`: all its steps missed → no record on a first test, the area stays unopened |
| `lt-placed-tier-from-log` | a clean T8 at step 4 and a clean T6 at step 6 → T8 for that section |
| `lt-placed-tier-two-area-section` | piano `comp`: area B's clean steps below `lo` count for B; `lo` in area A does not leak into B |
| `lt-placed-tier-own-rung-of-placed-family` | drums `d-count-3` and `d-form-2` played clean count for their areas |
| `lt-channel-check-level-is-drill-level` | a check's tier is that of the generated drill's own level and spec |
| `lt-channel-check-miss-keeps-area` | ear section T4 and a missed fresh check: By ear stays T4; a clean check at T5 raises it to T5; a missed check adds no step, so a one-step By ear area is kept on a lower re-test |
| `lt-channel-check-alone-miss-no-record` | an area measured only by a missed check: no record; a clean check alone places a first test and never lowers |
| `lt-mic-retest-keeps-touch` | a MIDI-earned Touch `placedTier` survives a microphone re-test; pedal by mic likewise |
| `lt-skipped-section-not-tested` | a voice "Skip this section" with 0 takes leaves its area unchanged; with 2 takes (one clean) it may raise, never gives 0, never counts toward lowering; with 2 missed takes and a `migrated` or `self` prior: the prior is kept; a clean T1, then skip, with a `self` T4 prior: kept |
| `lt-placed-tier-not-tested-area` | an area no step measured keeps its record and `src`; absent stays absent |
| `lt-first-test-replaces-migrated-seed` | a `migrated` T5 seed, then one measured step proves T2 → `{ t: 2, src: 'test' }`; a `migrated` seed in an area with `areaFirstTier` > 0 and every step of it missed → `gone`, the area unplaced; a `self` T2 likewise replaced |
| `lt-teacher-start-prior` | a `teacher` T4 record (TV v32), then a level test proving T2 from one step → `{ t: 2, src: 'test' }`; a `teacher` record arriving after a `test`, `n1l` or `gone` record loses the merge (the teacher's view reads "Replaced by a test"); among priors the later `at` wins; shown "Placed: Level N", never the level |
| `lt-area-first-tier` | prints and pins `areaFirstTier(course, axis)` for every course and ranked axis, and `subAreaFirstTier(course, sub)` for every Technique sub-area, from the catalogue (no hand-listed examples) |
| `lt-retest-lowers-only-from-two-steps` | a `test` record and a lower re-test from 1 measured section step: kept ("kept" line); from 2: lowered; from 2 with nothing proven in a high-first-tier area: `gone` |
| `lt-placed-tier-snaps-down-only` | a value on an empty tier snaps to the nearest non-empty tier below; with none below, no record |
| `lt-placed-tier-merge` | class order test = gone > n1l > migrated = self; same class: later `at`; equal `at`: `gone`, then the lower `t` (commutative); `gone` reads as absent; a test write keeps the other areas' records |
| `lt-placed-tier-merge-n1l-stale` | device A re-tests T5 → T6 at T1; device B, holding the T5 record, runs N1L at T2 (base = the T5 record's `at`); after sync both hold A's T6. An N1L whose base is A's T6 record and whose `at` is later wins |
| `lt-placed-tier-merge-gone-vs-stale-n1l` | `test{T5, T0}` on both; B writes `n1l{T4, T2, base T0}`; A writes `gone{T3, base T0}`; after sync both hold `gone` |
| `lt-technique-sub-areas` | Technique gets one value; for every sub-area whose computed `subAreaFirstTier` is above the axis's (piano arpeggios, T3, H2:364): it enters `into` only when a measured step of it proved that tier; a re-test that does not reach it or misses it once keeps it; it leaves only after ≥ 2 measured steps of it proved nothing at its first tier |
| `lt-abandoned-writes-no-placement` | an `a` test (header back, Today tab) writes no `placedTier`, no `drillStart`, no `test-xp`, no mark |
| `lt-retest-keeps-higher-start` | measured family prev 7, next 4, no confirmation → 7; next 9 → 9 |
| `lt-retest-confirmed-lower-start` | "Use the test's" for an area → its measured families take the lower starts; a family measured in Harmony and Comping is lowered only when both say "Use the test's"; closed and ticked steps unchanged |
| `lt-retest-untested-family-kept` | a jazz family with `noJazz`, an add-on family hidden by the setup, a family of a section skipped before or after takes: no row, start kept, no op; on a first test such a family gets no start; with `tested` (Drills prop, from Drills' own course: a piano run opened while Ear is active reads `testsDone.keys`) the coach's placement probe does not run for it and a "well" reporter's unplaced family starts at level 1 |
| `lt-summary-one-screen` | at 320 × 640: header, area lines (each one line), at most one confirm row, "More (k)" and Done with no vertical scroll; family starts folded behind "Details" as "Stage n"; a kept line ends "· kept"; a gated area reads "Not placed yet" |
| `lt-drillstart-sync-max` | the three traces of §5.2 → 5, 9 and 6, the third offline with an unrelated settings push before the pull; a stale device never lowers a kept start; the merge is order-free (both push orders); compaction (both rules) never changes `startsOf`; unmeasured families with no raise get no op; "Use the test's" with a result that is not lower writes `max`, and an unseen older raise from another device survives |
| `lt-starts-migration` | `settings.drillStart` of two devices → `base` = the max per family, written to the instrument's starts rows; every listed site reads `drillStartOf(p)` (Drills and CoachTilt through the `starts` prop); token guard: comments stripped, no `\bdrillStart\b` in src outside the migration and the type; after a confirmed lower start `matrixTierOf` and `todayDrills` read the lowered value; an empty row → `hasStarts` false, so the first-test prompts (Drills.tsx:1186, :1246; App.tsx:4139) show |
| `lt-retest-never-lowers-level` | a lower re-test: shown level, `rankHW`, `stageAFrozen`, closed steps, `everTicked`, mark days, seals unchanged; `placedTier` lowered; no level-up, no badge |
| `lt-retest-offer-gap` | up ≥ placed + 2 → offered; + 1 → not; shown level below placed → not; `down` null until current form exists; `n1l` and `migrated` records are offered; a `gone`, `self` or `teacher` record never |
| `lt-retest-offer-30-days` | `testsAt` 10 days ago → none; `lastTestXpAt` 10 days ago → none; card answered 10 days ago → none; 31 days → offered; snooze respected; no `CourseStartState` reads as `{}`; `offerDue` unchanged |
| `lt-retest-card-stays-today` | the card shown and not answered stays on every render and the next day; "Not now" or "Test now" hides it for 30 days; a stale settings push does not bring it back (max merge) |
| `lt-retest-card-several-areas` | three areas due: the largest gap is named, "and 2 more" |
| `lt-retest-window-past-100-rows` | a test and its award followed by 120 rows within 30 days: no card and no second award, also after a rebuild from server rows |
| `lt-retest-offer-untestable-area` | Touch on a mic-only setup, voice Improvisation with no fitting scat item, an area with only a `self` record: never offered |
| `lt-placed-step-status` | a `placedBy` ladder step: hollow, the course's line, skipped by `nextStep` and `nextForBlock`, not closed for the seal, no XP or stars; **one clean or missed own take keeps it placed and skipped**; 3★ → near; closed when its area level ≥ its tier |
| `lt-placed-step-survives-retest` | a step at 3★ (near) before a re-test that keeps the family's start stays near; its mark day is unchanged; a legacy family's steps carry the migration day; no rule reads the mark day |
| `lt-ever-ticked-stays` | a step shown ✓ once keeps it after a lower re-test, after its rating falls under the withdrawal threshold (then with "refresh"), and after a stale `pathFacts` copy syncs |
| `lt-ever-ticked-second-device` | a ✓ shown on A, written at the session end; a lower Ear re-test on A; then B syncs: B shows the ✓ (from `ax:all:ticked:8:<k>`); a new install after sign-in likewise |
| `lt-unit-scoped-ids` | the walk (every course, 40 units, steady and placed models, explorer and pro tracks, once with `reviewDue: 3`): no `stepCatalogue()` or `NEIGHBOUR_MOMENTS` id is `isUnitScoped`; every emitted id outside both sets is; two courses share an unqualified id only if it is in one of the sets (membership) |
| `lt-shard-hash-vector` | `fnv1a32('topic:basics-highlow:1')` = 32979579 (shard 3), `fnv1a32('tech:scales-1')` = 2493213092 (shard 4); readers union rows of every modulus (`:8:` and `:16:`) |
| `lt-no-old-ticked-row` | grep guard: no `ax:ear:ticked` and no `ax:<course>:ticked` in docs/SPEC-*.md (outside changelog rows) or src |
| `lt-step-session-id` | `stepOf` parses every mode; every step id of every path keeps `step-pquick-<stepEnc>-<ts36>` ≤ 64 characters and holds no `:` (server CHECK `char_length(session_id) between 4 and 64`); `resultKind('step-…', 'topic')` = `ear` as today; the id survives a resume and `rebuildProgress`; two `step`-mode path sessions of one step give `subEvidence(...).sessions === 2`; `stepOf` decodes `.` → `:` and parses the practice id `topic:intervals-all:3~u4p1`; the checkpoint open keeps Lesson's own id; a placed probe step opens `pquick`; each mode saves under `pathstep:<id>:<mode>`, so a saved `probe` is not resumed by a `step` tap; a checkpoint save under `pathstep:keys/check:u3` resumes on the Keys unit-3 tap and is not resumed by the Ear unit-3 tap; a practice save `pathstep:keys/topic:intervals:2~u5p1:step` is not resumed in Ear; `continueSession` of a Keys save while Ear is active switches to Keys first; a legacy unprefixed `pathstep:check:u3` save is never returned by `latestSession` / `loadSession`, also on the boot resume of the build's first start (the `readAll` filter); the home card shows the save's course when it is not the active one; the slot-key parsers treat a key of another course as not on this path and a Quick check resumes only a saved `pquick` (also through `continueSession`); after a passed `pquick`, `stepOpenNow` finds the step and "Again" opens `openPathStep(…, 'practice')`; tech-step runs keep `tech-<course>-<ts>` |
| `lt-quick-check-fitted` | a narrow-range learner on a placed `sight` sing-seq step whose first draw holds a too-wide line: `quickCheckLesson` tops up to 3 fitting questions from the same step, and a 3 of 3 → `'tested'`; question ids are unique after top-ups; a topic where only 2 can ever fit → a 2-question check, 2 of 2 → `'tested'`; where fewer than 2 fit, or none, → null, action "Practise", never 3 unfitted questions; render and tap agree on the label (seed = step id + the rebuilt `pquickCount`, no day; after the 100-row trim drops an old `pquick` row the next check does not repeat an earlier draw; a render at 23:59 and a tap at 00:01 open what the label said); a retry after a failed check draws new questions; with no `voiceRange` only non-sung questions are offered (none left → null); `null` on a placed probe step opens `probe`, never `pquick` |
| `lt-own-answer-scope` | the own-answer rule changes only (a) leaving Placed and (b) the `pquick` pass: free topic practice still ticks an unplaced step by the rating rules; a placed step whose rating rules give ✓ from free practice alone stays placed until one own answer exists, then ticks |
| `lt-starts-rows-size` | per instrument and shard, the worst case (every family a strictly falling run from its top level number to 1, plus one `set`, tuple encoding) computed from the catalogue stays under 20 KB (round 8: piano largest shard 4.6 KB); a realistic 10-re-test history stays under 1 KB per shard; compaction never changes `startsOf` |
| `lt-ever-ticked-shared-step` | a topic step ticked in the Ear path shows its ✓ as a bridge in the keys path, and the reverse; **an Ear `check:u3` passed does not tick the keys `check:u3`**, keys `game:u16:playback` closed does not tick guitar `game:u16:playback`, and an Ear practice step `topic:intervals:2~u5p1` does not tick the keys step with the same id (keys `ear/…` vs `keys/…`) |
| `lt-ever-ticked-written-on-result` | no progress write during a path render; ten re-renders while one effect write is in flight give one write, and a render after it gives none (`progress` returned unchanged); a tick pulled from another device shows without any other change (the view memo depends on `everTicked`); the Keys path was rendered (so the effect wrote a bridge ✓), then a lower Ear re-test: the ✓ is kept; the session end writes the active course only; a non-active course's seed input uses the live active facts in `otherDone`; a ✓ shown before a lower re-test and not yet written is written from the pre-result progress at that session's end; the early returns of `notePathResult` do not skip it; the build's first start seeds the rows for every course in `pathFactsBy`, a non-active course included |
| `lt-ticked-rows-size` | the whole catalogue fully ticked: every `ax:all:ticked:8:<k>` and `ax:all:marks:8:<k>` shard under 24 KB; the starts rows: see `lt-starts-rows-size`; a row over the limit is refused with a logged error, never dropped |
| `lt-rebuild-keeps-ticked` | after a lower re-test's drift rebuild (SPEC-PLACEMENT §6.1), the demote rebuild and P14, every previously ticked step is still in its frozen unit; in projected units a ticked step reads `'tested'` |
| `lt-first-steps-placed-not-ticked` | first-step families passed only through `placedBy` → `'placed'`; with own takes past them → `'tested'` and the line without a ✓ |
| `lt-copy-verbs-and-zero` | play / sing / answer per course on the card and the step line; voice card "about 15 minutes"; `placedLabel(0)` "Placed: First steps"; the confirm row's k = 1 copy "This test placed it lower." |
| `lt-takes-test-only` | piano, guitar, bass, drums test of 20 takes: `ItemState` ladder fields unchanged, only `.test`; events flagged; XP 0 from takes; no practice day, session, minutes, Momentum, quest, badge (with SPEC-BADGES B6 (b1)–(b3)) |
| `lt-voice-test-row` | a finished voice test with takes: one row `technique-test` / `test-voice-c-<ts>`, `xp` 0, `total` = min(takes, 50), `testsDone.voice`, `testsAt.voice`; one `test-xp` 20 XP row (none again inside 30 days); no `recordVocal` |
| `lt-voice-zero-takes-no-row` | every section skipped with no take, then Done: no row, no `test-xp`, no `placedTier`, no `drillStart` change |
| `lt-voice-take-counter-resume` | 5 takes over 3 sections, leave, resume, 3 takes: `takes` = 8, and the placement equals that of the same takes without a leave; leaving at the summary and resuming shows the summary; no `a` row |
| `lt-voice-resume-range-changed` | a save whose `range` differs from the learner's, or older than 7 days: dropped, the test starts fresh |
| `lt-test-course-from-instrument` | a piano test while the active course is Ear writes `test-keys-…`, `testxp-keys-…`, `testsAt.keys` and `placedTier` in `ax:keys:store` (with TV `tv-test-course-from-instrument`) |
| `lt-migrate-placed-tier` | old `drillStart` → the §12 seed per area from starts > 1 of families with a rung of their own; `src: 'migrated'`; `into` seeded for a start that proves a level at or above a sub-area's computed `subAreaFirstTier` (piano arpeggios at T3); no `drillStart` change; voice skipped without a range |
| `lt-migrate-never-overwrites-test` | device A finishes a test Monday; device B first starts the build Tuesday before A's row arrives and seeds `migrated`; after sync both hold A's `test` record |

Existing: tests/levelTestPaths, tests/levelTestCoverage (every family placed, every radar axis measured) stay.

## 14. Amendments other specs must carry (not edited here)

- **A-LT-TV-1 (SPEC-TEACHER-VIEW §4.2 step 5):** the voice level test writes one row (§7): `testResult('voice', takes,
  clean, true)` at VoiceLevelTest's `onDone`, only with `takes` ≥ 1: lesson `technique-test`, session
  `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), no `durationMs`; it sets `testsDone.voice`; the
  `drillStart` branch of `levelTested` stays for legacy. Replaces "The voice level test writes no row". Fixtures
  `tv-voice-test-row` (= `lt-voice-test-row`) and `lt-voice-zero-takes-no-row`.
- **A-LT-TV-2 (SPEC-TEACHER-VIEW §4.2, `PROGRESS_FIELD_CLASS`):**
  - `testsAt` and `lastTestXpAt` (`Partial<Record<CourseId, string>>`, ISO), derived by `applyResult` (a complete `test`
    row: `testsAt[c]` = max(…, `completedAt`); a `test-xp` row: `lastTestXpAt[c]` = max(…, `completedAt`)), class
    `'rebuilt'` (from synced rows, like `testsDone`);
  - `earPlaced` (SPEC-PLACEMENT §9.5): derived by `applyResult` from placement rows, class `'rebuilt'`;
  - the placement row's set items and their `set` `RatingEvent`s gain `low?: number` and `asked?: number`
    (SPEC-PLACEMENT §9.5);
  - `quickPassed: Record<StepId, string>`: derived by `applyResult` from rows whose `stepOf(sessionId).mode` is
    `pquick` and whose **question items** (`items.filter((x) => !/:(mem|timing)$/.test(x.id))`, round 6 M2) number
    exactly the row's `total`, at least 2, all `correct` (round 7 M2); class `'rebuilt'` (rebuilt over all server rows, so the 100-row trim never hides a pass;
    SPEC-PLACEMENT §9.5);
  - **new in v2.10:** `pquickCount: Record<StepId, number>`: derived by `applyResult`, the number of distinct `pquick`
    session ids per `stepOf(sessionId).stepId` over all rows; class `'rebuilt'`, never decreasing (§6.2's seed);
  - **new in v2.6:** `ownAnswered: Record<StepId, string>`: derived by `applyResult` from rows whose `stepOf(sessionId)`
    names a step and that hold at least one non-`test`, non-`set` item; class `'rebuilt'` (§6.2 (a));
  - `everTicked`, the mark days and the start outcomes are **not** `Progress` field classes: they are read from
    `Progress.axisRows` (SM §4.8, A-LT-SM-1); `settings.drillStart` leaves `PROGRESS`/settings sync (§12 step 1).
  Fixtures `lt-retest-window-past-100-rows`, `lt-ever-ticked-second-device`, `pl-ear-placed-from-rows`.
  TV v32 / v32.1 applied v2.5's A-LT-TV-1–3; the "To TV" list below names what is still open.
- **A-LT-TV-3 (SPEC-TEACHER-VIEW §4.2.0, the session-id grammar; canonical in TV v32.1, adopted here exactly):** the
  path-step session id **`step-<mode>-<stepEnc>-<ts36>`**, `mode` ∈ `step | probe | quick | pquick`, `stepEnc` = the step
  id with `.` for `:`, scope = the `stepSession` open only (topic steps and their practice steps; lesson and check steps
  keep their own ids; TV v32.2); parser `stepOf` with `^step-(step|probe|quick|pquick)-([a-z0-9.~-]+)-([0-9a-z]{6,10})$`
  and decode.
  - **Checked against the server:** `session_id` has only `char_length between 4 and 64` and `unique (user_id,
    session_id)` (migrations/20261104000000_toneturn_init.sql:17, :26), no pattern; the longest catalogue topic id is
    26 characters (5 + 6 + 1 + 26 + 1 + 8 = 47; `ts36` is 8 characters, counted as TV does, round 9 m7) and practice ids are about 33 (round 8 m1). `lesson_id` is unchanged (`topic`, which passes
    `^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$`, migrations/20261220000000_toneturn_lesson_id_prefixes.sql:6). A guard
    keeps every step id ≤ 40 characters (5 + 6 + 1 + 40 + 1 + 8 = 61 at most, as TV:1444).
  - **Checked against TV's grammar:** the prefix `step-` collides with none of TV's session prefixes (`test-`, `testxp-`,
    `tech-`, `rep-`, `piece-`, `log-`, `xpc-`, `comp-`, `vocab-`, `unit-mastered-`, `wk-`, `trade-`, `phrase-`,
    `improv:<course>:…`, `game:`); no session-prefix rule of TV's kind table matches `step-`, so a `step-*` row with
    lesson `topic` stays `ear`;
    `tv-kind-parity-sql` and `tv-test-session-parity` enumerate `step-pquick-topic.intervals-all.3-mi9xk2a1` and the
    practice sample `step-step-topic.intervals-all.3~u4p1-mi9xk2a1`.
  - **`:` splitting:** `sessionOf` (path.ts:985) splits event ids on `:`; the `.` encoding keeps a `step-` session id
    whole there (TV `tv-step-session-sessions-count`).
  - No server migration is needed.
- **To TV (relay, reconciled with TV v32.3; rounds 7–9):**
  1. `ownAnswered` and `pquickCount` (class `'rebuilt'`), added to §4.2 step 0b's kept list and `PROGRESS_FIELD_CLASS`;
  2. `quickPassed`'s counting rule: question items only (no `:mem` / `:timing`), exactly the row's `total`, at least 2,
     all first-try `correct`;
  3. (settled by TV v32.2: lesson and check steps keep their own ids);
  4. the teacher's view shows a teacher start that a `test`, `n1l` or `gone` record outranks as "Replaced by a test" /
     "הוחלף במבחן" (§4.5);
  5. the `tech:<level>` example in §4.2.0's `step-` row (round 6 m6) should go if still present;
  6. done in TV v32.3 (TV:94, :1175): the start outcomes are read from `ax:<inst>:starts:4:<k>`;
  7. the ✓ and marks sets are keyed by `tickKey` (unit-scoped by the structural `u<n>` rule, course-qualified, §6.3);
  8. TV:1443 `tv-practice-step-resume`: the resume is by the save key `pathstep:${tickKey(course, id)}:<mode>` (a practice
     id's key is `pathstep:<course>/<id>:<mode>`; LT §6.2); the
     mode in the session id agrees with it but is not what selects the save;
  9. the length sum: both specs count `ts36` as 8 characters (61 at most).
- **A-LT-B-1 (SPEC-BADGES D8, §2.4's "Level test" row, §3.5 B6 (d), A-PM-3 step 5):** "The voice test writes no row" →
  "one `test` row when it has takes (SPEC-LEVEL-TEST §7)"; B6 (d) asserts one `test` row and its `test-xp` (and none at
  0 takes), and still no badge.
- **A-LT-B-2 (SPEC-BADGES D18):** "The 30-day window is read from synced rows: the writer pays only when `p.history`
  holds no row whose session starts with `testxp-<course>-` …" → "The 30-day window is read from `lastTestXpAt[course]`
  (an ISO `completedAt` derived from the synced rows; SPEC-LEVEL-TEST §5.3, TV A-LT-TV-2), which survives the 100-row
  `history` trim; the deterministic session id still makes a same-day retry or a second device on the same day
  idempotent." Also: "only a complete test with ≥ 1 take (Ear: ≥ 1 non-skipped answer) pays". Fixture
  `badges-test-xp-award` gains the past-100-rows and the all-skipped cases.
- **A-LT-H2-1 (SPEC-HOLISTIC-2):**
  - §1.3 "Entry falls only through the placedTier over-placement correction" → "…or a lower re-test result
    (SPEC-LEVEL-TEST §5.1; SPEC-PLACEMENT §9.4)";
  - §1.3 snapping: for level-test placements, "snaps down; with no non-empty tier at or below it, no record is written,
    and a prior is removed (SPEC-LEVEL-TEST §4.4)";
  - §1.3 N1L: an N1L drop writes `{ t, src: 'n1l', at, base }` with `base` = the corrected record's `at`
    (SPEC-LEVEL-TEST §4.5);
  - §1.7's summary (H2:310) "falling only through the placedTier correction" → "…the placedTier correction or a lower
    re-test";
  - §1.7a (H2:358) "the tier-wide entry ceiling (§1.3) never falls (except through the placement correction)" →
    "…(except through the placement correction or a lower re-test)"; §1.7a's "placed into" (H2:363) reads the record's
    `into` for Technique sub-areas (SPEC-LEVEL-TEST §4.4);
  - a level-test write of `placedTier` restarts the area's N1L and tempo-correction counts ("since the last drop"),
    and a lowering by a re-test counts as "a `placedTier` drop" for the no-easier-session exemption (H2:361).
- **A-LT-SM-1 (SPEC-SKILL-MAP §4.8):**
  - `ax:<course>:store`'s `placedTier` `{epoch, values}` (merge: the latest epoch's values) becomes the per-area record
    of §4.5 (`LiveRec` or `GoneRec`, with `base`), merged by `mergePlaced`;
  - two new row families with the shard count in the key, FNV-1a 32-bit over the step id's UTF-16 code units, and day
    numbers: `ax:all:ticked:8:<k>` (§6.3) and `ax:all:marks:8:<k>` (§6.1), each `{ [tickKey]: yyyymmdd }` (unit-scoped
    step ids course-qualified, `<course>/<stepId>`), merged by
    union keeping the earliest day; readers union every modulus found;
  - new rows `ax:<inst>:starts:4:<k>` (§5.2): per family `{ base?, ops: [next, mode, at36][] }`, merged by max on
    `base` and union on `ops`, compacted by §5.2's two rules, read through `startsOf` over the union of every
    `ax:*:starts:*` row;
  - an `ax:` row over 24 KB is refused with a logged error, never dropped (drillSync.ts:18, :60).
- **A-LT-SM-2 (SPEC-SKILL-MAP §8.4):** "**Placement per axis:** … `placedTier(axis)` = the highest t with ≥ 2 distinct
  proven exercises at tiers ≥ t; one proven exercise alone places nothing …" → "**Placement per axis:**
  SPEC-LEVEL-TEST §4 is canonical (measured steps by `LEVEL_HOME`, the per-section proven tier, the lower median over
  the sections that proved something, snap down only). Repertoire rungs place nothing. SM's ≥ 2-exercise rules apply to
  practice evidence (rank), not to test placement. SM-LT-1 checks headers only; placement is checked by the
  `lt-placed-tier-*` fixtures."
- **PM:** docs/RELAY-LEVEL-TEST-TO-PM.md.

## 15. Open questions

- **Q1 Self-report.** Only "well" (T2) is a prior; "new" and "bit" keep v1's default. Recommendation: keep.
- **Q2 A section that proved nothing** never enters the median; an area is 0 only when its easiest measured step sits
  at `areaFirstTier` (computed, `lt-area-first-tier`) and was missed everywhere, with nothing proven. Recommendation: keep.
- **Q3 Sections out of tier order.** The search climbs by index, so in a section like piano `comp` a clean take can
  jump to an easier step. The result is read by tier, so placement is right, but the search spends takes less well.
  Recommendation: once `contentTierOf` lands (SM phase 2a), sort each section's rungs by tier in `strandsFor` (stable by
  today's order) and add `lt-sections-tier-monotone` as a blocking guard then.
