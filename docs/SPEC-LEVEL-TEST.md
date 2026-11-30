# SPEC — the playing level test (v2.3, 2026-11-30; first built 0.80, owner 2026-11-13)

**Status.** v2.3. It answers review round 3 (docs/REVIEW-LEVEL-TEST-round3.md: NOT CLEAN; no blocker, major M1–M9,
minor m1–m11) with the coordinator's decisions; v2.2 is `b5be8b86`. **This spec is the canonical home of the
instrument and voice level-test rules** (piano, guitar, bass, drums, voice): the search, the start point, the result
(`drillStart` and `placedTier`, which is the test placement for every course, also replacing SM §8.4's "Placement per
axis"), re-tests, the path's "Placed" status, the durable ✓ and the migration. **The Ear level test (Find my level) is
canonical in SPEC-PLACEMENT §9.** The shared data layer stays where it is and is only pointed to: SPEC-TEACHER-VIEW
§4.2 (the `test` kind, test ids, `onTestEnd`, `testsDone`), SPEC-BADGES §10 A-PM-3 steps 1–4b (test-flagged takes) and
D18 (the 20 XP `test-xp` row). Spec only: no code changed, nothing committed.

**What syncs, and how (round 3, M1).** Only two things leave a device: result rows (`toneturn_lesson_results`,
`syncProgress`, cloud.ts:128–152) and the settings blob (`pushSettings`, cloud.ts:162, merged on pull by
`mergeCloudSettings`, storage/progress.ts:551), plus SM §4.8's reserved `ax:` rows in the drill-item table. A plain
`Progress` field never reaches another device; it is either derived from rows (`'rebuilt'`) or lives in an `ax:` row.
Every synced field below names its carrier.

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
| **v2.3 (2026-11-30)** | Round 3. **M1:** `everTicked` lives in synced `ax:<course>:ticked` rows, merged by union (§6.3); Ear placed marks are derived from placement rows that now carry `low` (SPEC-PLACEMENT §9.5); every settings-blob claim corrected. **M2:** `drillStart` merges per family, last writer wins on `drillStartAt`; `drillStartLowered` dropped (§5.2). **M3:** an area counts 0 only when the test missed its easiest measured step across all sections; "almost" is never a miss (§4.2–4.3). **M4:** channel checks have their own run kind and path (§4.2). **M5:** `migrated` is a prior; the first real test replaces it from any number of steps (§3.1, §4.4). **M6:** "own take" for topic steps; one order (✓ kept, placed without own take, rating rules); the quick check stays reachable (§6.2). **M7:** path rebuilds keep ticked steps (§6.3). **M8:** `into` follows the ≥ 2-step rule (§4.4). **M9:** per-area merge by class with a `base` exception (§4.5). **Minors:** `isMeasured`; skipped voice sections; voice save expiry; `everTicked` written in the result handler; kept / removed / gated summary copy; Keep wins per family; `retestOfferAt` max-merged; voice migration needs a range; `startTierOf` per area; `areaOfRung`. |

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
     played "almost" twice places one level below it). Anything not proved starts at 1 (first test only, §5.2).
   - **`placedTier`** per area (Level 0–8): where the area's practice enters (§4). It is never a level reached: the
     area's shown level, rank and the path's ✓ come only from practice (PM §2.2, H2 §1.3).
5. **Takes are test takes, not practice** (replaces v1's "every take counts … XP and item ladders"; G5). They write only
   test-flagged data (§7): no ladder field, no per-take XP, no practice day, session, minutes, streak, Momentum, quest
   or badge. The test pays one fixed 20 XP when it is finished (D18).
6. **Timing cue** on every take: count-in, click and the now-column, as in all timed drills.
7. **Repeat starts at once.** A retry or "almost" take starts its count-in without a second Play press.
8. **The brief before each task** (owner 2026-11-24): a new section or kind of step opens with a short brief, and its
   count-in waits for Ready (`useBriefGate`, taskBrief.ts). Unchanged.
9. **Only what was measured counts.** A step without a take, a step this setup cannot measure (§4.1) and an area no
   step measured never place anything and never lower anything. A miss is evidence only of "not this step". A re-test
   lowers a test-placed area only from ≥ 2 measured section steps in it (§4.4).
10. **Any ✓ once shown stays** (§6.3), on every device. A test or re-test never removes one.

## 3. Where a section starts (owner decision 1)

### 3.1 What the app knows

```ts
// The area of a level (M3 of round 2): SM §3.6's LEVEL_HOME first, then the level's family. drillStart keys stay raw families.
export const areaOfLevel = (levelId: string): AxisId => axisOfFamily(LEVEL_HOME[levelId] ?? familyOfLevel(levelId));
// The area of a step of a section (round 3 m5): a voice section is one family.
export const areaOfRung = (x: Strand | VoiceStrand, i: number): AxisId =>
  isVoiceStrand(x) ? axisOfFamily(x.family) : areaOfLevel(x.rungs[i].level);

// A placed record is MEASURED when a level test (or N1L on a test result) produced it (round 3 m1, M5):
export const isMeasured = (r?: PlacedRec): r is LiveRec => !!r && !('gone' in r) && (r.src === 'test' || r.src === 'n1l');
// A PRIOR record: the migration's seed or the self-report.
export const isPrior = (r?: PlacedRec): r is LiveRec => !!r && !('gone' in r) && (r.src === 'migrated' || r.src === 'self');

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

// The hardest tier a saved start proves in one area (round 3 m4): the max contentTierOf over the levels the start marks
// done (testedLevelIds) whose area is `area`, each at its lowest spec index.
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
- **Priors** (`migrated`, `self`, the "well" self-report) are used only when no measured fact exists.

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

- Checked by enumeration in rounds 1–3 (every verdict path, n = 2…16, every start 0…n − 1): every step is offered,
  every result is reachable, at most 5 takes.
- **Old saves:** a voice save without `start` reads v1's default for its section; see §7 for the save's other rules.

## 4. The result: `drillStart` and `placedTier` (owner decision 2; G1; canonical for test placement)

### 4.1 Setup, runs and measured steps

```ts
// Captured once at Start: the instrument's input as Drills.tsx:3238 reads it.
export interface Setup { byMic: boolean }            // inputSource(inputKindOf(inst)).src !== 'midi'
// Drums by microphone set byMic too; drums have no MIDI-only axis, so it changes nothing there.

// One entry per finished section, and one per channel check (round 3 M4).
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
  `earCheckDrill` (channelPlan.ts:304–310) and `sightCheckDrill` produce them, never a formula over `places`.
- A **skipped** voice section (round 3 m2: "Skip this section", VoiceLevelTest.tsx:236, after some takes) is a section
  run with `skipped: true`. Its log keeps the measured takes: a clean step or an "almost" edge may raise, but it never
  gives 0 and never counts toward the ≥ 2-step lowering rule.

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
  // Only `not` is a miss: a step with an "almost" and no clean is no evidence either way (round 3 M3).
  const missedEasiest = steps.filter((i) => rungTier(x, i) === easiest).every((i) => verdicts(i).includes('not') && !verdicts(i).includes('almost') && !verdicts(i).includes('clean'));
  return { t, steps: run.skipped ? 0 : steps.length, missedEasiest: !run.skipped && missedEasiest, easiest };
}

// A check proves its level when clean, and nothing otherwise; it never counts as a step (round 3 M4).
const checkTier = (run: Extract<Run, { kind: 'check' }>): number | null => (run.verdict === 'clean' ? contentTierOf(run.level, run.spec) : null);
```

- **"Almost"**: a step credits tier − 1 only when it is the section's `edge` (played "almost" twice), exactly the takes
  for which `strandPlaces` (levelTest.ts:751–760) moves `drillStart` one level below. `[almost, not]` and a lone
  trailing "almost" prove nothing at that step and are not misses.
- Every clean step counts by its own tier: a clean T8 at step 4 and a clean T6 at step 6 prove T8. A section over two
  areas proves each from its own steps.
- `easiest` is computed over **measured** steps only (round 3 m11): an unmeasurable easiest step is simply not there.

### 4.3 Per area: the median, and when it is 0

```ts
export function areaResult(area: AxisId, runs: Run[], setup: Setup): { t: number; steps: number } | null {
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
  // Nothing proven anywhere: 0 only when the area's easiest measured step across ALL sections was missed (round 3 M3).
  if (!ev.length) return null;                                        // NOT_TESTED
  const easiest = Math.min(...ev.map((e) => e.easiest));
  const atEasiest = ev.filter((e) => e.easiest === easiest);
  return atEasiest.every((e) => e.missedEasiest) ? { t: 0, steps } : null;
}
```

- **A section that proved nothing for an area does not enter the median.** A lone miss of a harder step (piano `comp`'s
  `voicings-6` for a T5 chord player) counts nothing; the chords section's T5 is the area's value (fixture
  `lt-stray-miss-not-zero`, the round-2 `comp` Harmony case).
- **0 only from the easiest step:** the area is 0 only when nothing anywhere proved a tier and every measured step at
  the area's easiest measured tier, across all sections, was a plain miss.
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
function placedRecord(course: CourseId, area: AxisId, r: { t: number; steps: number } | null, prev: PlacedRec | undefined, at: string): PlacedRec | 'keep' {
  if (r === null) return 'keep';                                                    // not measured
  const base = prev && 'at' in prev ? prev.at : undefined;
  const lowering = isMeasured(prev) && r.t < prev.t;                                // only a test or N1L record is protected (M5)
  if (lowering && r.steps < 2) return 'keep';                                       // a re-test lowers only from ≥ 2 measured section steps
  const t = snapDown(course, area, r.t);                                            // nearest non-empty tier at or below; null if none
  if (t === null) return isMeasured(prev) && lowering ? { gone: true, src: 'test', at, base } : 'keep';
  return { t, src: 'test', at, base, into: intoAfter(area, prev, r) };
}
```

- **A prior is always replaced** (round 3 M5): a `migrated` or `self` record is replaced by a measured result, lower or
  higher, from any number of steps (fixture `lt-first-test-replaces-migrated-seed`).
- **Snap only down.** `snapDown` returns the nearest non-empty tier at or below the value, or null when the area has no
  content at or below it. A result of 0 in an area whose first content tier is above 0 (piano arpeggios at T3, the
  line-jazz areas at T5, H2:363) writes **no record**: the area stays unplaced and H2 §1.7a's gating stays as it is.
  When it lowers a measured record from ≥ 2 steps, the record becomes `gone` (the area is unplaced again).
- **Level 0** (first content tier 0, nothing proven, easiest step missed) is a real record `t: 0`, "Placed: First
  steps".
- **Technique sub-areas (`into`, round 3 M8).** For H2 §1.7a a sub-area (piano arpeggios, …) counts as "placed into"
  when a measured step of it proved a tier ≥ its first content tier.
  `intoAfter(area, prev, r)` = `prev.into` ∪ the sub-areas proved now, minus a sub-area only when this run measured
  ≥ 2 section steps of that sub-area and proved none at its first tier.

### 4.5 The record and its merge (round 3 M9)

```ts
// ax:<course>:store, SM §4.8 (A-LT-SM-1 replaces { epoch, values } with this per-area record):
type LiveRec = { t: number; src: 'test' | 'n1l' | 'migrated' | 'self'; at: string; base?: string; into?: string[] };
type GoneRec = { gone: true; src: 'test'; at: string; base?: string };
type PlacedRec = LiveRec | GoneRec;
// base: the `at` of the record this one was computed from (a test's previous record; N1L's corrected record; a gone's removed record).

const CLASS = (r: PlacedRec) => ('gone' in r ? 2 : r.src === 'test' ? 4 : r.src === 'n1l' ? 3 : 1);   // test > n1l > gone > migrated = self
function mergePlaced(a: PlacedRec, b: PlacedRec): PlacedRec {
  // The exception: an n1l or gone record newer than the record it corrects, and computed from it, wins over it.
  const corrects = (x: PlacedRec, y: PlacedRec) => (('gone' in x) || x.src === 'n1l') && x.base === y.at && x.at > y.at;
  if (corrects(a, b)) return a;
  if (corrects(b, a)) return b;
  if (CLASS(a) !== CLASS(b)) return CLASS(a) > CLASS(b) ? a : b;
  return a.at >= b.at ? a : b;                                                       // same class: the later `at`
}
```

- **A test beats an N1L drop or a removal computed from an older record** (a stale device's correction never overwrites
  a newer test, fixture `lt-placed-tier-merge-n1l-stale`), and every class beats a prior.
- Written at Done on the summary of a complete test with ≥ 1 take, for the tested areas only; every other area keeps
  its record and its `src`. Nothing writes a `seed` source. Self-report writes `src: 'self'` (H2 §1.3). N1L writes
  `src: 'n1l'` with `base` = the corrected record's `at` (A-LT-H2-1).
- **A change of `placedTier` is never a level-up** (PM §2.8) and never awards a badge.
- It sets entry only (H2 §1.3) and DA's placed current unit (lag 0 until the first measured take; test takes are never
  measured takes, DA §3.2). A test write restarts the area's N1L and tempo-correction counts (A-LT-H2-1).

### 4.6 The summary screen (one phone screen)

- **Header:** PM §6.15's "Your starting levels are set" / "רמות ההתחלה שלכם נקבעו" (replaces Drills.tsx:3211, :3224
  and VoiceLevelTest.tsx's "Your voice path starts here").
- **Main list, the Level scale only:** one row per tested area, showing the record **after** the write:
  - written: "<AxisName> · Placed: Level N" (`placedLabel`, PM §6.16); Level 0 "Placed: First steps" / "שיבוץ: צעדים
    ראשונים";
  - **kept** (a lower result from one step, §4.4): "<AxisName> · Placed: Level N · kept: this test measured too little
    to change it" / "<AxisName> · שיבוץ: רמה N · נשמר: המבחן מדד מעט מדי כדי לשנות" (round 3 m7);
  - **removed or never placed** in an area that opens only through placement (H2 §1.7a): "<AxisName> · Not placed yet
    · opens when you place into it" / "<AxisName> · עוד לא שובץ · ייפתח כשתשובצו אליו";
  - **not placed** in an area whose first tier is 0 cannot happen (it gets Level 0).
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
| shown level, `rankHW`, `stageAFrozen`, Stage A records, closed steps, ✓ (`everTicked`, §6.3), seals | never touched | never touched |

- A lowered `placedTier` lowers entry and counts as a `placedTier` drop for H2's exemptions (A-LT-H2-1). Items already
  in the rotation stay, and manual choice is never limited.
- **Accepted divergence:** when the learner keeps a higher start, the family's ladder starts high (and its "Placed"
  steps, derived from `drillStart`, stay) while the area's entry follows the lowered `placedTier`.

### 5.2 Keeping the higher start, and its sync (round 3 M2)

```ts
// measured: per raw family, the areas of its measured section steps in this run. lowerAreas: the learner's choices.
export function mergeStarts(prev: Starts, next: Starts, measured: Map<FamilyId, Set<AxisId>>, lowerAreas: Set<AxisId>): Starts {
  const out = { ...prev };
  for (const [f, v] of Object.entries(next) as [FamilyId, number][]) {
    const areas = [...(measured.get(f) ?? [])];
    const lower = areas.length > 0 && areas.every((a) => lowerAreas.has(a));    // Keep wins per family (round 3 m8)
    out[f] = lower ? v : Math.max(prev[f] ?? 1, v);
  }
  return out;
}
```

- Drills.tsx:703 (which overwrites) becomes `mergeStarts(settings.drillStart ?? {}, result.starts, measured,
  new Set(result.lowerAreas))`; Vocal.tsx:450 the same for `v-*`. Every family the write sets or changes gets
  `drillStartAt[f] = <now ISO>`, an accepted lower included.
- **The confirm row** (one per area, §4.6 shows at most one): for an area with a measured family whose `next < prev`:
  - k = 1: en "{AxisName}: keep your current starting point? This test placed one of them lower." / he
    "{AxisName}: להשאיר את נקודת ההתחלה הנוכחית? המבחן הזה שיבץ אחת מהן נמוך יותר.";
  - k ≥ 2: en "{AxisName}: keep your current starting points? This test placed {k} of them lower." / he
    "{AxisName}: להשאיר את נקודות ההתחלה הנוכחיות? המבחן הזה שיבץ {k} מהן נמוך יותר.";
  - buttons "Keep" (preselected) / "Use the test's" · "להשאיר" / "לפי המבחן". A family measured in two areas is lowered
    only when both rows say "Use the test's".
  Families no step of this run measured get no row and are never lowered.
- **Carrier: the settings blob.** `drillStart` and the new `drillStartAt: Partial<Record<FamilyId, string>>` (ISO) are
  settings keys, pushed whole (`pushSettings`) and merged on pull. `mergeCloudSettings` (storage/progress.ts:551, today
  `{ ...local, ...remote }` per top-level key) gains a field merger for them, beside its `DEVICE_SETTINGS` handling:

  ```ts
  function mergeDrillStart(l: Settings, r: Settings): Pick<Settings, 'drillStart' | 'drillStartAt'> {
    const start: Starts = {}; const at: Partial<Record<FamilyId, string>> = {};
    for (const f of keysOf(l.drillStart, r.drillStart)) {
      const la = l.drillStartAt?.[f], ra = r.drillStartAt?.[f];
      if (la !== ra && (la || ra)) {                                            // last writer wins per family
        const lw = (la ?? '') > (ra ?? '');
        start[f] = (lw ? l : r).drillStart?.[f] ?? 1; at[f] = (lw ? la : ra)!;
      } else {                                                                  // tie or both legacy: the max
        start[f] = Math.max(l.drillStart?.[f] ?? 1, r.drillStart?.[f] ?? 1); if (la) at[f] = la;
      }
    }
    return { drillStart: start, drillStartAt: at };
  }
  ```

  A stale device never lowers a kept start (its time is older), an accepted lower survives a stale push, and a later
  test wins. `drillStartLowered` (v2.2) is dropped. Traced case (fixture `lt-drillstart-sync-max`): A lowers 7 → 4 at
  T1; B, stale at 7 (T0), pushes its whole blob; A re-tests at T2 → 5; A's pull merges `{5, T2}` with `{7, T0}` → **5**.

### 5.3 When a re-test is offered (replaces "never again")

`offerDue` (courseStart.ts:219) keeps the **first** offer as is. A tested course goes to `retestDue`:

```ts
export const RETEST = { gap: 2, days: 30 } as const;
// areas: only areas whose record is test, n1l or migrated (live, not gone, not self) and that this setup's strandsFor /
// voiceStrands can measure. Never an absent placedTier read as T0.
export function retestDue(cs0: CourseStartState | undefined, areas: { area: AxisId; placed: number; up: number | null; down: number | null }[], durable: { testsAt?: string; lastTestXpAt?: string }, today: string): AxisId[] {
  const cs = cs0 ?? {};                                                    // a legacy course without a start state (round 3 m9)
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
  derived by `applyResult` from synced rows (class `'rebuilt'`, max per course, rebuilt over all server rows), so the
  100-row `history` trim does not lose them on a rebuild (A-LT-TV-2). D18's writer reads `lastTestXpAt` (A-LT-B-2).
- **`CourseStartState.retestOfferAt?: string`** (ISO), written when the card is answered ("Test now" or "Not now").
  **Carrier: the settings blob**; `mergeCloudSettings`' field merger keeps the later ISO per course for
  `courseStart.*.retestOfferAt` (round 3 m9), so a stale push cannot bring an answered card back.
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

### 6.1 Which steps (derived, not stored)

A ladder step proven by the test is **placed**: `tech:<level>` when its level is in
`testedLevelIds(fam.levels, drillStart[f], techDifficulty)` (levelTest.ts:775), and `vocal:<n>` below its family's
`voiceStartNow`. They are **derived at render** from `drillStart` (a synced settings key, §5.2), as HEAD derives them
(`withLadderFacts`, Path.tsx:204; ladderFacts.ts:163–183): `ladderFacts` writes them into the returned
**`PathFacts.placedBy: Record<StepId, string>`** instead of `tests`, with the value `drillStartAt[f]` (the mark's time).
A confirmed lower start therefore removes the family's placed steps above it by itself. The persisted
`settings.pathFacts.tests` keeps only unit test-outs (P16, App.tsx:2898). The Ear's placed steps are derived from
placement rows (SPEC-PLACEMENT §9.5).

### 6.2 The status (fits PM §5.1; one order for ladder and topic steps; round 3 M6)

`stepLadder(opened, stars, secured, areaAtTier, placed, ownSince, everTicked)`:

| Order | Status | When |
|---|---|---|
| 1 | closed | as PM §5.1 (3★ with `secured`, or the step's area level ≥ the step's tier); "Known from your playing" as PM §5.1 |
| 2 | ✓ kept | the step is in `everTicked` (§6.3): it shows its ✓ whatever its live record says; a slide or a 60-day gap shows PM §5.2's "refresh" line beside it, never instead of it |
| 3 | **placed** | `placedBy[step]` and **no own take since the mark's time** |
| 4 | the normal rules | ladder: new · learning · near by its own takes; topic: `checkStep`'s rating rules (SPEC-PLACEMENT §9.5) |

- **An own take:**
  - ladder step: a non-test entry in the item's `passLog` or ladder fields (`cleanBpm`, `takes`, `history`) with a time
    after the mark's time (an item state holding only `ItemState.test` is none);
  - topic step: a non-`test`, non-`set` rated answer in the step's sub-skill (`subs.get(s.sub)`) after the mark's time.
- **A placed step with own takes follows the normal rules** (order 4): `'placed'` applies only while there is none.
- **Shows** a hollow mark (PM §5.0) and a line with the course's verb, and **the quick check as its action** (round 3
  M6): instruments "Placed by your test · play it to confirm" / "שיבוץ מהמבחן · נגנו כדי לאשר"; voice "… · sing it to
  confirm" / "… · שירו כדי לאשר"; Ear "… · answer it to confirm" / "… · ענו כדי לאשר", with "A quick check?" / "בדיקה
  קצרה?" opening `stepSession(s, seed, 'quick')` (path.ts:2004; 3 questions) for topic steps and one take for ladder
  steps. Never a ✓, never "closed", never "done".
- **A passed quick check confirms:** a placed topic step whose quick check (its own answers, all right) passes is
  `'tested'` with "✓ because: 3 right in a quick check" / "✓ כי: 3 נכונות בבדיקה קצרה"; a ladder step follows its
  own take (order 4).
- **Skippable:** `nextStep` and the workout's `nextForBlock` (workout2.ts:946) both pass over placed steps.
- **Not closed:** the seal (PM §5.3) counts a placed step as not closed; `nearMastery` counts it as missing.
- **No XP, no stars, no badge** from `placed`.
- **checkStep** (path.ts:1080) returns the new `CheckVerdict` state `'placed'` for a ladder step in `placedBy` with no
  own take; "✓ from your playing test" goes. The topic-step branch (path.ts:1101–1126) is SPEC-PLACEMENT §9.5.
- **The first steps:** `playsPastFirstSteps` (path.ts:1066–1075) reads only `facts.steps` with own stars. A first-step
  family passed only through `placedBy` is `'placed'`. When own takes show a later step, `checkStep` (path.ts:1083)
  keeps `'tested'` with "You already play past the first steps" / "אתם כבר מנגנים מעבר לצעדים הראשונים".

### 6.3 Any ✓ once shown stays (coordinator decision; round 3 M1, M7, m6)

- **Carrier: `ax:<course>:ticked[:<shard>]` rows** (SM §4.8's reserved drill-item rows; `course` = the course whose path
  holds the step, `ear` for Ear steps). Content: `{ [stepId]: <ISO of the first ✓> }`. **Merge: union, earliest time per
  step**; sharded by SM §4.8's 24 KB rule (by a hash of the step id). Locally in `Progress.axisRows` like the other `ax:`
  rows; `everTicked` is the union of the course's ticked rows. Added to SM §4.8's table (A-LT-SM-1).
- **Writer: the result handler, never render** (round 3 m6). `decoratePath` returns the step ids that show a ✓ and are
  not yet in `everTicked`; the session-end handler (`notePathResult`, App.tsx, after every finished session) and the
  test-out writer (App.tsx:2898) write them in one `updateProgress` into the ticked row when the list is non-empty. A ✓
  that first shows outside a session end (a render after a sync) is written at the next session end; it shows meanwhile
  because its live rules still hold.
- **A step enters it** when it first shows a ✓: `checkStep` returns `'tested'`, the step closes, or a unit test-out
  passes it.
- **Readers:** `stepLadder` (§6.2 order 2); `checkStep` (a step in `everTicked` returns `'tested'` with its reason; the
  withdrawal rules path.ts:1097 and :1119 show "refresh" instead of removing it); the seal (PM §5.3: a ticked concept
  node counts as ✓).
- **Path rebuilds keep ticked steps** (round 3 M7). In SPEC-PLACEMENT §6.1 (the frozen unit's unplayed steps re-chosen
  after a drift), §6.2 (the demote rebuild) and P14's rebuild after a placement, a step that is closed or in
  `everTicked` counts as **done**: it stays in its unit and is never re-chosen. A projected unit's redraw keeps its
  ticked steps too.
- **A re-test** that lowers internal ratings or `placedTier` changes no step in `everTicked`, on any device: the
  ticked row reaches every device by sync, while the re-test's `set` events arrive in its row.
- **Seals:** persisted seals, seal XP and seal badges already awarded are kept; the seal is re-derived only for units
  not yet sealed.

## 7. What a test writes (owner decision 6; G5)

The mechanics are canonical elsewhere; this section lists what applies to each test and adds nothing to them.

| | Instrument test (SectionLevelTest) | Voice test (VoiceLevelTest) |
|---|---|---|
| A take | `applyTake(…, { test: true })` (A-PM-3 step 1): ladder fields unchanged, only `ItemState.test`; `drillEvents(…, { test: true })` (step 2); `onTake` XP 0 and `m.test` so `App.take()` books nothing (step 3); `recordDrillNow` skips stats and snapshot (step 4); ledger kind `test` (TV step 6). Drills.tsx:3358–3359 and the channel checks :3423–3424 | no `recordVocal`, no vocal ladder or `vocalPassed`; the sung item's note-shape fingerprint enters `channelSeen` (PM §3A.8); clock kind `test` |
| Counting | `TechLevelTest` owns `takes` and `clean` (TV §4.2 step 5) | `onTake` increments `takes` (and `clean` on a pass); both live in `Saved` (toneturn.voiceTest.v1, device-local). The `take` state stays a render key only |
| The save | — | `Saved.runs: { family; st; skipped? }[]`: every finished section's final state, appended by `finishStrand`; plus the current `si` / `st`, `starts`, `takes`, `clean`, at the end `summary`, and **`range` and `savedAt`** (round 3 m3). A resumed test computes `placedTier` from all of `runs`. **The save is dropped** when it is older than 7 days, or when the learner's range differs from `Saved.range` (`voiceStrands(range)` picks rungs by range, so the logs would point at other levels). An old save without `runs` reads its finished sections as unmeasured |
| The row | one row at the end: `onTestEnd(complete, { takes, clean })` from the unmount, `testResult(course, …)`, lesson `technique-test`, session `test-<course>-<c\|a>-<ts>`, course `courseOfInstrument(ds.instrument)`, `xp` 0 (TV §4.2 step 5); 0 takes, no row | one row at `onDone`, only with `takes` ≥ 1: `testResult('voice', takes, clean, true)`: lesson `technique-test`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), `firstTry` scaled to it, no `durationMs` (§14 A-LT-TV-1). 0 takes: no row, no `test-xp`, no placement |
| Leaving | an `a` row from the unmount (TV) | the save is kept until `onDone` (`finishStrand` no longer calls `clearSaved()` before the summary, VoiceLevelTest.tsx:145); a resume at the summary shows it again. A left test resumes and never writes an `a` row |
| XP | one `test-xp` row, 20 XP, session `testxp-<course>-<yyyymmdd>`, only on a complete test with ≥ 1 take and `lastTestXpAt[course]` absent or ≥ 30 days old (D18 as amended, A-LT-B-2) | the same, course `voice` |
| Placement | §4 (`placedTier`, in `ax:<course>:store`) and §5.2 (`drillStart`, settings), only on a complete test with ≥ 1 take | the same |
| Never | practice day, streak day, session (`sessionsSince`), measured minutes, Momentum, quest, challenge, badge, Ear cold trial or readiness (B6, PM §3A.8) | the same |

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
| Comping — jazz/both | accomp-1 · voicings-6 blues shells · voicings-11 comping rhythms · accomp-3 stride · voicings-14 comping a standard |
| Comping — classical | accomp-1 Alberti · control-7 melody over Alberti · accomp-3 |
| Reading (`k-read`, AUDIT-6 Stage B) | k-read-1 · 3 · 5 · 6 · 8 · 10 · 12 · 14 (graded sight-reading, levelTest.ts:192–201) |
| Ear at the keys | k-ear-1 · k-ear-2 · k-ear-4 melody · k-ear-5 bass line · k-ear-6 progression |
| Jazz lines (jazz/both) | harris-1 · harris-7 · k-bebop-1 · k-bebop-4 |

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

1. **`drillStart`:** kept as is, every family, every instrument and voice. Nothing is lowered. `drillStartAt` starts
   empty (legacy entries merge by max, §5.2).
2. **`placedTier` seed** (`migratePlacedTier`, once per course and device, at the build's first start), for a course
   that is `levelTested`:
   - per family f of the course with a saved start **> 1** that **has a rung of its own** in the current `strandsFor` /
     `voiceStrands` (any of its levels is a rung's level), not a MIDI-only or pedal family: per area a,
     `startTierOf(f, start, a)`;
   - **voice:** skipped when the learner's range is not set (round 3 m10: `voiceStrands(range)` needs it); the seed
     runs on the first start after a range is set;
   - per ranked area: the lower median over those families, `snapDown` (§4.4; null writes nothing); an area with none
     gets no record;
   - written as `{ t, src: 'migrated', at: testsAt[course] ?? PROGRESS_EPOCH }`. **It is a prior** (§3.1): every class
     beats it in the merge (§4.5), and the first real test replaces it from any number of steps (§4.4).
   - **Stated bias:** only starts > 1 are read, so families the old test asked and the learner missed (start 1) are
     not seen and the seed leans high. Accepted: there are no users, the owner's two calibration accounts are the real
     case, the seed only starts sections (one tier lower, §3.2), and any real test replaces it.
3. **Path facts:** nothing moves. Ladder "tested" facts were derived at render from `drillStart` (§6.1) and are
   `placedBy` from this build on. The ticked rows start empty, so HEAD's derived "✓ by test" ladder steps show as
   "Placed" from this build on (no users, no notice); every ✓ shown after the build stays (§6.3). Persisted seals stay.
4. **Old rows:** `tech-<ts>` and legacy `technique-test` rows are read by TV's legacy rule (`testsDone`); none is
   rewritten. `testsAt` and `lastTestXpAt` are derived by `applyResult` from the server rows (legacy test rows count as
   complete). Ladder state, events and XP written by old test takes after `PROGRESS_CUTOFF` stay.
5. **`CourseStartState.retestOfferAt`:** absent = never answered.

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
| `lt-placed-tier-median` | sections proving T2, T4, T5 → T4; T2, T4 → T2; an "almost" edge at T3 (no clean) → 2; nothing proven anywhere and every measured step at the easiest tier a `not`, first tier 0 → `t: 0` ("Placed: First steps") |
| `lt-stray-miss-not-zero` | the round-2 `comp` case: `voicings-6` (Harmony) missed in `comp`, the chords section proves T5 → Harmony T5; a re-test with a T6 record lowers to T5 only from ≥ 2 measured section steps, never to 0 |
| `lt-almost-is-not-a-miss` | a lone trailing "almost" and `[almost, not]` at the easiest step: no tier and no 0 from it, and no `drillStart` move |
| `lt-nothing-proven-high-first-tier` | jazz lines all missed (first tier T5): no Improvisation record, the area stays unopened; piano arpeggios (first tier T3) likewise |
| `lt-placed-tier-from-log` | a clean T8 at step 4 and a clean T6 at step 6 → T8 for that section |
| `lt-placed-tier-two-area-section` | piano `comp`: area B's clean steps below `lo` count for B; `lo` in area A does not leak into B |
| `lt-placed-tier-own-rung-of-placed-family` | drums `d-count-3` and `d-form-2` played clean count for their areas |
| `lt-channel-check-level-is-drill-level` | a check's tier is that of the generated drill's own level and spec |
| `lt-channel-check-miss-keeps-area` | ear section T4 and a missed fresh check: By ear stays T4; a clean check at T5 raises it to T5; a missed check adds no step, so a one-step By ear area is kept on a lower re-test |
| `lt-channel-check-alone-miss-no-record` | an area measured only by a missed check: no record; a clean check alone places a first test and never lowers |
| `lt-mic-retest-keeps-touch` | a MIDI-earned Touch `placedTier` survives a microphone re-test; pedal by mic likewise |
| `lt-skipped-section-not-tested` | a voice "Skip this section" with 0 takes leaves its area unchanged; with 2 takes (one clean) it may raise, never gives 0, never counts toward lowering |
| `lt-placed-tier-not-tested-area` | an area no step measured keeps its record and `src`; absent stays absent |
| `lt-first-test-replaces-migrated-seed` | a `migrated` T5 seed, then one measured step proves T2 → `{ t: 2, src: 'test' }`; a `self` T2 likewise replaced by a higher or lower result |
| `lt-retest-lowers-only-from-two-steps` | a `test` record and a lower re-test from 1 measured section step: kept ("kept" summary copy); from 2: lowered; from 2 with nothing proven in a high-first-tier area: `gone` |
| `lt-placed-tier-snaps-down-only` | a value on an empty tier snaps to the nearest non-empty tier below; with none below, no record |
| `lt-placed-tier-merge` | class order test > n1l > gone > migrated = self; same class: later `at`; `gone` reads as absent; a test write keeps the other areas' records |
| `lt-placed-tier-merge-n1l-stale` | device A re-tests T5 → T6 at T1; device B, holding the T5 record, runs N1L at T2 (base = the T5 record's `at`); after sync both hold A's T6. An N1L whose base is A's T6 record and whose `at` is later wins |
| `lt-technique-sub-areas` | Technique gets one value; `into` adds sub-areas proved now; a re-test that does not reach or misses once the arpeggios step keeps it in `into`; it leaves only after ≥ 2 measured arpeggio steps proved nothing at its first tier |
| `lt-abandoned-writes-no-placement` | an `a` test (header back, Today tab) writes no `placedTier`, no `drillStart`, no `test-xp` |
| `lt-retest-keeps-higher-start` | measured family prev 7, next 4, no confirmation → 7; next 9 → 9 |
| `lt-retest-confirmed-lower-start` | "Use the test's" for an area → its measured families take the lower starts; a family measured in Harmony and Comping is lowered only when both say "Use the test's"; closed and ticked steps unchanged |
| `lt-retest-untested-family-kept` | a jazz family with `noJazz`, an add-on family hidden by the setup, a skipped section's family: no row, start kept |
| `lt-summary-one-screen` | at 320 × 640: header, area rows, at most one confirm row, "More (k)" and Done with no vertical scroll; family starts folded behind "Details" as "Stage n"; a kept row shows its kept copy; a gated area shows "Not placed yet · opens when you place into it" |
| `lt-drillstart-sync-max` | the traced case: A lowers 7 → 4 at T1; stale B (7, T0) pushes its whole blob; A re-tests at T2 → 5; after A's pull the start is **5**. Also: a stale device never lowers a kept start; legacy entries without times merge by max |
| `lt-retest-never-lowers-level` | a lower re-test: shown level, `rankHW`, `stageAFrozen`, closed steps, `everTicked`, seals unchanged; `placedTier` lowered; no level-up, no badge |
| `lt-retest-offer-gap` | up ≥ placed + 2 → offered; + 1 → not; shown level below placed → not; `down` null until current form exists; `n1l` and `migrated` records are offered; a `gone` or `self` record never |
| `lt-retest-offer-30-days` | `testsAt` 10 days ago → none; `lastTestXpAt` 10 days ago → none; card answered 10 days ago → none; 31 days → offered; snooze respected; no `CourseStartState` reads as `{}`; `offerDue` unchanged |
| `lt-retest-card-stays-today` | the card shown and not answered stays on every render and the next day; "Not now" or "Test now" hides it for 30 days; a stale settings push does not bring it back (max merge) |
| `lt-retest-card-several-areas` | three areas due: the largest gap is named, "and 2 more" |
| `lt-retest-window-past-100-rows` | a test and its award followed by 120 rows within 30 days: no card and no second award, also after a rebuild from server rows |
| `lt-retest-offer-untestable-area` | Touch on a mic-only setup, voice Improvisation with no fitting scat item, an area with only a `self` record: never offered |
| `lt-placed-step-status` | `placedBy` step with no own take: hollow, the course's line, the quick-check action, skipped by `nextStep` and `nextForBlock`, not closed for the seal, no XP or stars; with an own take after the mark (a `.test`-only item state is none): the normal rules; closed when its area level ≥ its tier |
| `lt-ever-ticked-stays` | a step shown ✓ once keeps it after a lower re-test, after its rating falls under the withdrawal threshold (then with "refresh"), and after a stale `pathFacts` copy syncs |
| `lt-ever-ticked-second-device` | a ✓ shown on A, written at the session end; a lower Ear re-test on A; then B syncs: B shows the ✓ (from `ax:ear:ticked`); a new install after sign-in likewise |
| `lt-ever-ticked-written-on-result` | no progress write happens during a path render; the ticked ids are written once at the session end |
| `lt-rebuild-keeps-ticked` | after a lower re-test's drift rebuild (SPEC-PLACEMENT §6.1), the demote rebuild and P14, every previously ticked step is still in its unit |
| `lt-first-steps-placed-not-ticked` | first-step families passed only through `placedBy` → `'placed'`; with own takes past them → `'tested'` and the line without a ✓ |
| `lt-copy-verbs-and-zero` | play / sing / answer per course on the card and the step line; voice card "about 15 minutes"; `placedLabel(0)` "Placed: First steps"; the confirm row's k = 1 copy |
| `lt-takes-test-only` | piano, guitar, bass, drums test of 20 takes: `ItemState` ladder fields unchanged, only `.test`; events flagged; XP 0 from takes; no practice day, session, minutes, Momentum, quest, badge (with SPEC-BADGES B6 (b1)–(b3)) |
| `lt-voice-test-row` | a finished voice test with takes: one row `technique-test` / `test-voice-c-<ts>`, `xp` 0, `total` = min(takes, 50), `testsDone.voice`, `testsAt.voice`; one `test-xp` 20 XP row (none again inside 30 days); no `recordVocal` |
| `lt-voice-zero-takes-no-row` | every section skipped with no take, then Done: no row, no `test-xp`, no `placedTier`, no `drillStart` change |
| `lt-voice-take-counter-resume` | 5 takes over 3 sections, leave, resume, 3 takes: `takes` = 8, and the placement equals that of the same takes without a leave; leaving at the summary and resuming shows the summary; no `a` row |
| `lt-voice-resume-range-changed` | a save whose `range` differs from the learner's, or older than 7 days: dropped, the test starts fresh |
| `lt-test-course-from-instrument` | a piano test while the active course is Ear writes `test-keys-…`, `testxp-keys-…`, `testsAt.keys` and `placedTier` in `ax:keys:store` (with TV `tv-test-course-from-instrument`) |
| `lt-migrate-placed-tier` | old `drillStart` → the §12 seed per area from starts > 1 of families with a rung of their own; `src: 'migrated'`; no `drillStart` change; voice skipped without a range |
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
  - `earPlaced` (SPEC-PLACEMENT §9.5): derived by `applyResult` from the latest `placement` row per skill, class
    `'rebuilt'`;
  - the placement row's set items and their `set` `RatingEvent`s gain `low?: number` (SPEC-PLACEMENT §9.5);
  - `everTicked` is **not** a `Progress` field class: it is read from `Progress.axisRows` (SM §4.8, A-LT-SM-1).
  Fixtures `lt-retest-window-past-100-rows`, `lt-ever-ticked-second-device`, `pl-ear-placed-from-rows`.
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
  - §1.3 snapping: for level-test placements, "snaps down; with no non-empty tier at or below it, no record is written
    (SPEC-LEVEL-TEST §4.4)";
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
  - a new row `ax:<course>:ticked[:<shard>]`: `{ [stepId]: ISO }`, merged by union keeping the earliest time, sharded
    by a hash of the step id at 24 KB (§6.3).
- **A-LT-SM-2 (SPEC-SKILL-MAP §8.4):** "**Placement per axis:** … `placedTier(axis)` = the highest t with ≥ 2 distinct
  proven exercises at tiers ≥ t; one proven exercise alone places nothing …" → "**Placement per axis:**
  SPEC-LEVEL-TEST §4 is canonical (measured steps by `LEVEL_HOME`, the per-section proven tier, the lower median over
  the sections that proved something, snap down only). Repertoire rungs place nothing. SM's ≥ 2-exercise rules apply to
  practice evidence (rank), not to test placement. SM-LT-1 checks headers only; placement is checked by the
  `lt-placed-tier-*` fixtures."
- **PM:** docs/RELAY-LEVEL-TEST-TO-PM.md.

## 15. Open questions

- **Q1 Self-report.** Only "well" (T2) is a prior; "new" and "bit" keep v1's default. Recommendation: keep.
- **Q2 A section that proved nothing** never enters the median; an area is 0 only when its easiest measured step was
  missed everywhere and nothing was proven. Recommendation: keep.
- **Q3 Sections out of tier order.** The search climbs by index, so in a section like piano `comp` a clean take can
  jump to an easier step. The result is read by tier, so placement is right, but the search spends takes less well.
  Recommendation: once `contentTierOf` lands (SM phase 2a), sort each section's rungs by tier in `strandsFor` (stable by
  today's order) and add `lt-sections-tier-monotone` as a blocking guard then.
