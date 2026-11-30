# SPEC — the playing level test (v2.2, 2026-11-30; first built 0.80, owner 2026-11-13)

**Status.** v2.2. It answers review round 2 (docs/REVIEW-LEVEL-TEST-round2.md: NOT CLEAN; blocker B1, major M1–M9,
minor m1–m17) with the coordinator's decisions; v2.1 is `79191163`. **This spec is the canonical home of the
instrument and voice level-test rules** (piano, guitar, bass, drums, voice): the search, the start point, the result
(`drillStart` and `placedTier`, which is the test placement for every course, also replacing SM §8.4's "Placement per
axis"), re-tests, the path's "Placed" status, the durable ✓ and the migration. **The Ear level test (Find my level) is
canonical in SPEC-PLACEMENT §9.** The shared data layer stays where it is and is only pointed to: SPEC-TEACHER-VIEW
§4.2 (the `test` kind, test ids, `onTestEnd`, `testsDone`), SPEC-BADGES §10 A-PM-3 steps 1–4b (test-flagged takes) and
D18 (the 20 XP `test-xp` row). Spec only: no code changed, nothing committed.

Read with: docs/ANALYSIS-LEVEL-TEST-2026-11-30.md (gaps G1–G5), SPEC-PROGRESS-MODEL (PM) §2.2, §2.8, §3A.8, §5.1–5.3,
§6.15–6.16, §10.1; SPEC-HOLISTIC-2 (H2) §1.2–1.3, §1.7a; SPEC-SKILL-MAP (SM) §2, §3, §3.6 (`LEVEL_HOME`), §4.1, §4.3,
§4.8, §8.4; SPEC-DAILY-ALLOCATION (DA) §3.2, §3.6, §5.3. The PM pointer lines are in docs/RELAY-LEVEL-TEST-TO-PM.md.

### Changelog

| Version | Change |
|---|---|
| v1 (0.80–0.146.3) | Sections, one take per step, a miss moves on, every family gets a start; coverage of every family (2026-11-19); every step reachable (0.146.3). |
| v2 (`a120b06c`) | Owner decisions of 2026-11-30: start below what the app knows; `placedTier` per area (G1); re-tests (G4); "Placed" steps (G3); test-only takes, one `test` row, one `test-xp` row (G5); migration; guard tests. |
| v2.1 (`79191163`) | Round 1: per-step verdict log; start and result on tiers; §4 canonical for test placement (A-SM-2); measured per step; `StrandState.start`; measured sources only; durable windows; first steps placed; voice take counter. |
| **v2.2 (2026-11-30)** | Round 2. **B1:** "nothing proven" never snaps up: in an area whose first content tier is above 0 it writes no record (§4.4). **M1:** "almost" credits tier − 1 only at an "almost" edge, the same takes that move `drillStart` (§4.2). **M2:** a lone miss above an area's easiest step proves nothing; channel checks are evidence for their own area only, at the generated drill's level, merged into that area's value; a re-test lowers only from ≥ 2 measured steps (§4.2–4.4). **M3:** every area read through `LEVEL_HOME` (`areaOfLevel`). **M4/M5:** the Ear ✓ path amended (SPEC-PLACEMENT §9.5); **any ✓ once shown stays** (`everTicked`, §6.3). **M6:** the voice save keeps every section's state. **M8:** `drillStartAt` and the `mergeCloudSettings` field merger (§5.2). **M9:** `retestOfferAt` is written when the card is answered (§5.3). **m1–m17:** `MEASURED_SRC` in re-tests; real voice examples; the one-screen summary (§4.6); `onDone(result)`; `Setup`; no `seed` source; ISO dates; Technique sub-areas; mixed-section start by the weakest area; "Stage" for family starts; seals kept; k-read; copy for k = 1. |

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
   step measured never place anything and never lower anything. A re-test lowers an area only from ≥ 2 measured steps
   in it (§4.4).
10. **Any ✓ once shown stays** (§6.3). A test or re-test never removes one.

## 3. Where a section starts (owner decision 1)

### 3.1 What the app knows

```ts
// The area of a level, for every area read in this spec (M3): SM §3.6's LEVEL_HOME first, then the level's family.
// The raw family stays the key of drillStart only.
export const areaOfLevel = (levelId: string): AxisId => axisOfFamily(LEVEL_HOME[levelId] ?? familyOfLevel(levelId));

// Measured facts only. Per area: the shown level (PM §2.2; only when non-null) and a placedTier whose src is in
// MEASURED_SRC (§4.5). Per family: a saved start > 1. A placedTier with src 'self' is a prior, not a fact.
export const MEASURED_SRC = ['test', 'n1l', 'migrated'] as const;

function knownTierOf(x: Strand, facts: KnownFacts): number | null {
  const perArea = new Map<AxisId, number>();
  const put = (a: AxisId, t: number | null) => { if (t !== null && isRankedAxis(a)) perArea.set(a, Math.max(perArea.get(a) ?? -1, t)); };
  for (const r of x.rungs) {
    const a = areaOfLevel(r.level);
    put(a, facts.level[a] ?? null);
    put(a, MEASURED_SRC.includes(facts.placed[a]?.src) ? facts.placed[a]!.t : null);
    put(a, startTierOf(familyOfLevel(r.level), facts.drillStart[familyOfLevel(r.level)]));
  }
  if (perArea.size) return Math.min(...perArea.values());          // a mixed section starts by its weakest known area (m15)
  return facts.report === 'well' ? SELF_REPORT_WELL_TIER : null;  // 'new', 'bit' or no report: v1's default start
}
export const SELF_REPORT_WELL_TIER = 2;

// The hardest tier a saved start proves (m11): the max contentTierOf over the levels the start marks done
// (testedLevelIds: below the start by number, and by difficulty every level at or below the hardest of those).
const startTierOf = (f: FamilyId, start?: number): number | null => {
  if (!start || start <= 1) return null;
  const ids = testedLevelIds(familyById(f).levels, start, techDifficulty);
  return ids.size ? Math.max(...[...ids].map((id) => contentTierOf(id))) : null;
};
```

- `contentTierOf` is SM §4.1 (one function; a level without a tier fails SM-MAP-3).
- **A mixed section** (piano `comp`: Comping, Solo piano, Harmony) starts by its **weakest** known area: a strong
  Harmony fact must not start a beginner comper high (m15). The search climbs fast when the start is low.
- **Voice variant:** `voiceKnownTierOf(x: VoiceStrand, facts)` is the same with the area of `x.family` (one family per
  section) and `voiceStartTierOf(f, saved)`: the max vocal tier over the places below `voiceStartNow(f, saved)` (levels
  put in front since the save count, voiceFamilies.ts:586). Vocal tiers are SM §4.1's voice entries (cap T7).
- **Self-report** (`'new' | 'bit' | 'well'`, courseStart.ts:13) is used only when no measured fact exists, and only
  "well" moves the start (T2). "new", "bit" and no report keep v1's default.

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

- `tiers[i]` = `rungTier(x.rungs[i])` = `contentTierOf(r.level, r.spec)` (instrument) or the vocal level's tier
  (voice), for the rungs this setup shows.
- `SectionLevelTest` passes it as the `prior` of `startState(n, prior)` (levelTest.ts:712), at the first section
  (`useState` init, Drills.tsx:3268) and at every next section (`finishStrand`, Drills.tsx:3333). VoiceLevelTest passes
  it through `voiceStartState(strand, prior)` (voiceLevelTest.ts:87 gains the argument).
- **The facts are read once, at Start** (a snapshot), so a test never moves its own start points.
- The climb and the bisection still move by step index (v1); the result is read by tier (§4.2), so step order does not
  change what is placed. Sorting sections by tier is §15 Q3.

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

- Checked by enumeration in rounds 1 and 2 (every verdict path, n = 2…16, every start 0…n − 1): every step is offered,
  every result is reachable, at most 5 takes.
- **Old saves:** a voice save without `start` reads v1's default for its section; without `log`, §7's resume rule.

## 4. The result: `drillStart` and `placedTier` (owner decision 2; G1; canonical for test placement)

### 4.1 Setup and measured steps

```ts
// Captured once at Start (m5): the instrument's input as Drills.tsx:3238 reads it.
export interface Setup { byMic: boolean }            // inputSource(inputKindOf(inst)).src !== 'midi'
// Drums by microphone (a practice pad or an acoustic kit) set byMic too; drums have no MIDI-only axis, so it changes nothing there.

// A step of this run is measured when it had at least one take and this setup can measure its own level.
function measuredStep(x: Strand, s: StrandState, i: number, setup: Setup): boolean {
  if (!s.log.some((e) => e.i === i)) return false;
  const area = areaOfLevel(x.rungs[i].level);
  if (!isRankedAxis(area)) return false;                                        // Repertoire, coverage
  if (setup.byMic && MIDI_ONLY_AXES.includes(area)) return false;               // Touch is MIDI-only (SM §2.1)
  if (setup.byMic && MIC_BLIND_FAMILIES.includes(familyOfLevel(x.rungs[i].level))) return false;   // pedal
  return true;
}
export const MIDI_ONLY_AXES: AxisId[] = ['touch'];
```

- A rung always measures **its own level**, in the area `areaOfLevel` gives (so `voicings-11` and `voicings-14` count
  for Comping and `d-first-7` for Sight-reading, SM §3.6). `Rung.places` entries for other families (drums `d-count`
  from `d-read-*`, `d-form` from `d-song-*`, the piano first steps from the hands steps, voice `withRelatedStarts` and
  `firstStepsStart`) set those families' `drillStart` only; they never enter `placedTier`.
- **Channel checks (M2).** The by-ear and at-sight checks (Drills.tsx:3274–3286, run at :3418–3427) are evidence for
  **their own area only** (the area of the generated drill's level: By ear, Sight-reading). Their level is the
  **generated drill's own level** (`drill.spec` → its level id), as `earCheckDrill` (channelPlan.ts:304–310: index
  `level − 2`, then the nearest unseen item downward) and `sightCheckDrill` (`sightDrill`, which reads practice state)
  produce it; never a formula over `places`. §4.2 uses them.

### 4.2 Per section and area: the proven tier

```ts
type AreaValue = { t: number; steps: number } | null;   // t: the proven tier; steps: measured steps of the area

function sectionAreaValue(x: Strand, s: StrandState, area: AxisId, setup: Setup): AreaValue {
  const steps = x.rungs.map((_, i) => i).filter((i) => areaOfLevel(x.rungs[i].level) === area && measuredStep(x, s, i, setup));
  if (!steps.length) return null;
  let t: number | null = null;
  for (const i of steps) {
    const vs = s.log.filter((e) => e.i === i).map((e) => e.v);
    if (vs.includes('clean')) t = Math.max(t ?? 0, rungTier(x.rungs[i]));               // any clean take
    else if (s.edge === i) t = Math.max(t ?? 0, rungTier(x.rungs[i]) - 1);              // an "almost" edge (two almosts), as strandPlaces (M1)
  }
  if (t !== null) return { t, steps: steps.length };
  // Nothing proven: 0 only when the section missed the area's easiest step in it; else no evidence (M2).
  const tiersOfArea = x.rungs.map((r, i) => ({ i, t: rungTier(r) })).filter((e) => areaOfLevel(x.rungs[e.i].level) === area);
  const easiest = Math.min(...tiersOfArea.map((e) => e.t));
  const missedEasiest = steps.some((i) => rungTier(x.rungs[i]) === easiest);
  return missedEasiest ? { t: 0, steps: steps.length } : null;
}
```

- **"Almost" (M1):** a step credits tier − 1 only when it is the section's `edge` (played "almost" twice), exactly the
  takes for which `strandPlaces` (levelTest.ts:751–760) moves `drillStart` one level below. A log `[almost, not]` or a
  lone trailing "almost" (the budget ended) proves nothing at that step, for either result.
- Every clean step counts by its own tier: a clean T8 at step 4 and a clean T6 at step 6 prove T8. A section over two
  areas proves each from its own steps.
- **A lone miss above the edge (M2):** a miss at T6 says "not T6", not "T0". Only a miss of the area's easiest step in
  the section counts 0.
- **Channel checks:** a clean check gives `{ t: tier of its drill's level, steps: 1 }`; a missed check gives `null` (a
  fresh phrase or a first-sight page is no evidence of "nothing"). Its value is **merged into its area's value from
  the instrument's own section for that area** (the Ear / Reading strand) by max on `t` and sum on `steps`; with no
  such section measured, it stands alone.

### 4.3 Per area: the median

```ts
export function areaResult(course: CourseId, area: AxisId, runs: Run[], setup: Setup): { t: number; steps: number } | null {
  const vals = runs.map((r) => sectionAreaValue(r.x, r.s, area, setup)).filter((v): v is { t: number; steps: number } => v !== null);
  const merged = mergeChecks(vals, runs, area);                   // §4.2: channel checks merged into their area's section
  if (!merged.length) return null;                                // NOT_TESTED
  const ts = merged.map((v) => v.t).sort((a, b) => a - b);
  return { t: ts[Math.floor((ts.length - 1) / 2)], steps: merged.reduce((n, v) => n + v.steps, 0) };   // lower median
}
```

- **Areas:** the course's ranked axes only (SM §2; Repertoire and coverage rungs place nothing).
- **The median over sections** is the owner-approved test rule (decision 2). SM §8.4's "≥ 2 distinct proven exercises"
  rule is replaced for test placement (A-LT-SM-2); SM's ≥ 2-exercise rules for practice evidence (rank) are unchanged.
- **`NOT_TESTED` (null):** the area keeps whatever it had (absent stays absent; H2's "absent reads as T0" is a reader
  rule, never a stored value). Examples: Touch by microphone; an add-on area whose steps the setup hides; a skipped
  voice section; voice Improvisation when no `ONE_TAKE_SCAT` item fits the learner's range (`voiceStrands` drops a
  section with fewer than 2 usable rungs, voiceLevelTest.ts:69).
- **Technique** (a composite area, PM §2.2) takes the median over all its sections like any area; see §4.4 for its
  sub-areas.
- **Voice:** each section is one family; its area is the area of `strand.family` (SM §3.5). The tier is the vocal
  level's content tier (H2 §1.2). Top T7.

### 4.4 From the result to the record (B1, M2)

```ts
// prev: the area's current record (§4.5); first: no record of src 'test' for this area yet.
function placedRecord(course: CourseId, area: AxisId, r: { t: number; steps: number } | null, prev: PlacedRec | undefined, at: string): PlacedRec | 'keep' | 'remove' {
  if (r === null) return 'keep';                                                   // not measured
  const lowering = prev !== undefined && MEASURED_SRC.includes(prev.src) && r.t < prev.t;
  if (lowering && r.steps < 2) return 'keep';                                       // a re-test lowers only from ≥ 2 measured steps
  const t = snapDown(course, area, r.t);                                            // the nearest non-empty tier at or below; null if none
  if (t === null) return lowering ? 'remove' : 'keep';                              // nothing proven in an area that starts above it
  return { t, src: 'test', at };
}
```

- **Snap only down (B1).** `snapDown` returns the nearest non-empty tier at or below the value, or **null** when the
  area has no content at or below it. A result of 0 in an area whose first content tier is above 0 (piano arpeggios at
  T3, the line-jazz areas at T5, H2:363) therefore writes **no record**: the area stays unplaced and H2 §1.7a's gating
  ("opens only through placement") stays as it is. The learner who missed every jazz-lines step does not get
  Improvisation opened at T5.
- **A first test may place from 1 measured step.** A re-test that would lower needs ≥ 2 measured steps in the area;
  with one it keeps the record. A re-test that measured ≥ 2 steps and proved nothing in an area that starts above 0
  removes the area's record (it was placed there by an earlier test; the learner is now unplaced, H2's reader rule).
- **Level 0** (an area whose first content tier is 0, nothing proven, easiest step missed) is a real record `t: 0`,
  shown "Placed: First steps".
- **Technique sub-areas (m13).** Technique gets one value for the axis. For H2 §1.7a, a sub-area (piano arpeggios,
  …) counts as "placed into" only when a measured step of that sub-area proved a tier ≥ the sub-area's first content
  tier; the record lists them: `into?: string[]`.

### 4.5 The record and its merge

```ts
// ax:<course>:store, SM §4.8 (A-LT-SM-1 replaces { epoch, values } with this per-area record):
type PlacedRec = { t: number; src: 'test' | 'n1l' | 'migrated' | 'self'; at: string; into?: string[] } | { gone: true; src: 'test'; at: string };
placedTier: Partial<Record<AxisId, PlacedRec>>
// Merge per area: the higher source class wins (test = n1l = 2, migrated = 1, self = 0); same class: later `at`.
// A `gone` record (a re-test's removal, §4.4) is class 2 and reads as absent.
```

- Written at Done on the summary of a complete test with ≥ 1 take, for the tested areas only; every other area keeps
  its record and its `src`. Nothing writes a `seed` source (m6: the PM §3A.4 seeding writes no `placedTier`).
  Self-report writes `src: 'self'` (H2 §1.3).
- **A test beats a migration or a self-report** whatever the clocks say; a later test or N1L drop replaces an earlier
  one.
- **A change of `placedTier` is never a level-up** (PM §2.8) and never awards a badge.
- It sets entry only (H2 §1.3: entry = max(`placedTier`, `rankHW`) + 1, the +2 cap) and DA's placed current unit
  (its placed section, lag 0 until the first measured take; test takes are never measured takes, DA §3.2).
- A test write restarts the area's N1L and tempo-correction counts (A-LT-H2-1).

### 4.6 The summary screen (one phone screen; m3, m16)

- **Header:** PM §6.15's "Your starting levels are set" / "רמות ההתחלה שלכם נקבעו" (replaces Drills.tsx:3211, :3224
  "Your level is set" and VoiceLevelTest.tsx's "Your voice path starts here").
- **Main list: the Level scale only.** One row per tested area: "<AxisName> · Placed: Level N" (`placedLabel`, PM
  §6.16); **Level 0 reads "Placed: First steps" / "שיבוץ: צעדים ראשונים"**. An area left unplaced (§4.4) shows "Not
  placed yet · your practice starts at its first steps" / "עוד לא שובץ · התרגול מתחיל בצעדים הראשונים".
- **At most one confirm row** on the main screen (§5.2): the area with the most lowered families; any others behind
  "More (k)" / "עוד (k)", which opens a sheet.
- **The family starts fold** behind "Details" / "פרטים" (a sheet): one line per family, "{family} · Stage {n}" / "{family}
  · שלב {n}" (`stageLabel`; the voice summary's "level {n}", VoiceLevelTest.tsx:27, becomes "Stage {n}"), with the
  "inferred" mark as v1.
- Done stays one button at the bottom.

### 4.7 What Done hands over (m4)

```ts
export interface LevelTestResult {
  starts: Starts;                         // testStart() / the voice starts
  runs: Run[];                            // every finished section: { x: Strand | VoiceStrand, s: StrandState }, plus the channel checks
  setup: Setup;
  lowerAreas: AxisId[];                   // the learner's "Use the test's" choices (§5.2)
  takes: number; clean: number;
}
// finishStrand pushes { x: strand, s } (Drills.tsx:3321; VoiceLevelTest finishStrand); the checks push theirs.
// onDone(result: LevelTestResult | null) replaces onDone(start) (Drills.tsx:3272, :702) and onDone(starts) (VoiceLevelTest.tsx:99, :218).
```

## 5. Re-tests (owner decisions 4 and 5; G4)

### 5.1 What a re-test may change

| Value | A higher result | A lower result |
|---|---|---|
| `placedTier` (per tested area) | raised | **lowered**, only from ≥ 2 measured steps in the area (§4.4) |
| `drillStart` (per measured family) | raised | **kept** unless the learner confirms (§5.2) |
| `drillStart` (a family no step of this run measured) | raised by inferred places, never lowered | never lowered |
| shown level, `rankHW`, `stageAFrozen`, Stage A records, closed steps, ✓ (`everTicked`, §6.3), seals | never touched | never touched |

- A lowered `placedTier` lowers entry and counts as a `placedTier` drop for H2's exemptions (A-LT-H2-1). Items already
  in the rotation stay, and manual choice is never limited.
- **Accepted divergence:** when the learner keeps a higher start, the family's ladder starts high (and its "Placed"
  steps, derived from `drillStart`, §6.1, stay) while the area's entry follows the lowered `placedTier`. The start
  governs where that family's own ladder begins; `placedTier` governs which tiers the planner may bring in.

### 5.2 Keeping the higher start, and its sync (M3, M8)

```ts
// measured: per raw family, the areas of its measured steps in this run (areaOfLevel). lowerAreas: the learner's choices.
export function mergeStarts(prev: Starts, next: Starts, measured: Map<FamilyId, Set<AxisId>>, lowerAreas: Set<AxisId>): Starts {
  const out = { ...prev };
  for (const [f, v] of Object.entries(next) as [FamilyId, number][]) {
    const lower = [...(measured.get(f) ?? [])].some((a) => lowerAreas.has(a));
    out[f] = lower ? v : Math.max(prev[f] ?? 1, v);
  }
  return out;
}
```

- Drills.tsx:703 (which overwrites) becomes `mergeStarts(settings.drillStart ?? {}, result.starts, measured,
  new Set(result.lowerAreas))`; Vocal.tsx:450 the same for `v-*`.
- **The confirm row** (one per area, §4.6 shows at most one): for an area with a measured family whose `next < prev`:
  - k = 1: en "{AxisName}: keep your current starting point? This test placed one of them lower." / he
    "{AxisName}: להשאיר את נקודת ההתחלה הנוכחית? המבחן הזה שיבץ אחת מהן נמוך יותר.";
  - k ≥ 2: en "{AxisName}: keep your current starting points? This test placed {k} of them lower." / he
    "{AxisName}: להשאיר את נקודות ההתחלה הנוכחיות? המבחן הזה שיבץ {k} מהן נמוך יותר.";
  - buttons "Keep" (preselected) / "Use the test's" · "להשאיר" / "לפי המבחן". Rows left alone keep the higher starts.
  Families no step of this run measured (setup-hidden steps, `noJazz`, another main style, a skipped section) get no
  row and are never lowered.
- **New synced settings fields:**
  - `drillStartAt: Partial<Record<FamilyId, string>>` (ISO): written for every family whose `drillStart` a test write
    sets or raises;
  - `drillStartLowered: Partial<Record<FamilyId, { v: number; at: string }>>` (ISO): written by an accepted lower.
- **The field merger** (m14, M8): `mergeCloudSettings` (storage/progress.ts:551, today `{ ...local, ...remote }` per
  top-level key) gains a special case for these three keys, beside its `DEVICE_SETTINGS` handling:

  ```ts
  function mergeDrillStart(l: Settings, r: Settings): Pick<Settings, 'drillStart' | 'drillStartAt' | 'drillStartLowered'> {
    const at = maxPerKey(l.drillStartAt, r.drillStartAt);                       // later ISO per family
    const low = laterPerKey(l.drillStartLowered, r.drillStartLowered, (x) => x.at);
    const start: Starts = {};
    for (const f of keysOf(l.drillStart, r.drillStart, low)) {
      const max = Math.max(l.drillStart?.[f] ?? 1, r.drillStart?.[f] ?? 1);
      start[f] = low[f] && low[f]!.at >= (at[f] ?? '') ? low[f]!.v : max;       // an accepted lower holds until a later test write
    }
    return { drillStart: start, drillStartAt: at, drillStartLowered: low };
  }
  ```

  A stale device never lowers a kept start (max); an accepted lower survives a stale copy (its `at` is later than the
  stale side's writes); a later test raises over it (its `drillStartAt` is later).

### 5.3 When a re-test is offered (replaces "never again")

`offerDue` (courseStart.ts:219) keeps the **first** offer as is. A tested course goes to `retestDue`:

```ts
export const RETEST = { gap: 2, days: 30 } as const;
// areas: only areas whose placedTier src is in MEASURED_SRC (m1) and that this setup's strandsFor / voiceStrands can
// measure (some rung whose area it is, measurable by §4.1). Never an absent placedTier read as T0.
export function retestDue(cs: CourseStartState | undefined, areas: { area: AxisId; placed: number; up: number | null; down: number | null }[], durable: { testsAt?: string; lastTestXpAt?: string }, today: string): AxisId[] {
  if (!cs || (cs.offerSnoozeUntil && cs.offerSnoozeUntil >= today)) return [];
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
- **Durable windows:** `Progress.testsAt` and `Progress.lastTestXpAt`, both `Partial<Record<CourseId, string>>` of
  **ISO** times (m7: the complete test row's `completedAt`; the `test-xp` row's `completedAt`). Both are set by
  `applyResult` (beside `testsDone`, TV §4.2) and classed `'merge'`, max per course, so neither the 100-row `history`
  trim (storage/progress.ts:897) nor a rebuild loses them. D18's writer reads `lastTestXpAt` (A-LT-B-2).
- **`CourseStartState.retestOfferAt?: string`** (ISO, synced settings) is written **when the card is answered** ("Test
  now" or "Not now"), never when it is shown (M9). An unanswered card keeps showing (at most one card, never during a
  session); once answered, the next card waits 30 days.
- **The card** names the area with the largest gap (ties: the course's axis order); with more areas due it adds
  "and {k} more" / "ועוד {k}" (m10). The course's own verb:
  - keys, guitar, bass, drums: en "Your playing in <AxisName> has moved past where the test placed you. A new test
    takes about 8 minutes." / he "הנגינה שלכם ב־<AxisName> התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־8 דקות.";
  - voice: en "Your singing in <AxisName> has moved past where the test placed you. A new test takes about 15
    minutes." / he "השירה שלכם ב־<AxisName> התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־15 דקות."
    (VoiceLevelTest.tsx:18);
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
`voiceStartNow`. They are **derived at render** from `drillStart`, as HEAD derives them (`withLadderFacts`,
Path.tsx:204; ladderFacts.ts:163–183, never persisted): `ladderFacts` writes them into the returned
**`PathFacts.placedBy: Record<StepId, string>`** instead of `tests`. A confirmed lower start therefore removes the
family's placed steps above it by itself. The persisted `settings.pathFacts.tests` keeps only unit test-outs (P16,
App.tsx:2898). The Ear's placed steps are SPEC-PLACEMENT §9.5.

### 6.2 The status (fits PM §5.1)

`stepLadder(opened, stars, secured, areaAtTier, placed, everTicked)` gains `placed` and `everTicked`:

| Order | Status | When |
|---|---|---|
| 1 | closed | as PM §5.1 (3★ with `secured`, or the step's area level ≥ the step's tier); "Known from your playing" as PM §5.1 |
| 2 | ✓ kept | the step is in `everTicked` (§6.3): it shows its ✓ whatever its live record says; a slide or a 60-day gap shows PM §5.2's "refresh" line beside it, never instead of it |
| 3 | **placed** | `placedBy[step]` and the step has no own take |
| 4 | new · learning · near | as PM §5.1 |

- **An own take (m12)** is a non-test entry in the item's `passLog` or ladder fields (`cleanBpm`, `takes`, `history`).
  An item state holding only `ItemState.test` is none.
- **Shows** a hollow mark (the path's hollow marker style, PM §5.0) and a line with the course's verb:
  - instruments: "Placed by your test · play it to confirm" / "שיבוץ מהמבחן · נגנו כדי לאשר";
  - voice: "Placed by your test · sing it to confirm" / "שיבוץ מהמבחן · שירו כדי לאשר";
  - Ear: "Placed by your test · answer it to confirm" / "שיבוץ מהמבחן · ענו כדי לאשר".
  Never a ✓, never "closed", never "done".
- **Skippable:** `nextStep` and the workout's `nextForBlock` (workout2.ts:946) both pass over placed steps; the learner
  can open any of them.
- **Not closed:** the seal (PM §5.3) counts a placed step as not closed; `nearMastery` counts it as missing.
- **Confirmed by practice:** a placed step closes when its area level reaches its tier (PM §5.1's rule, through rank)
  or by its own record. Its first own take makes it an ordinary step.
- **No XP, no stars, no badge** from `placed`.
- **checkStep** (path.ts:1080) returns the new `CheckVerdict` state `'placed'` for a ladder step in `placedBy`; "✓
  from your playing test" goes. The topic-step branch (path.ts:1101–1126) is SPEC-PLACEMENT §9.5.
- **The first steps:** `playsPastFirstSteps` (path.ts:1066–1075) reads only `facts.steps` with own stars. A first-step
  family passed only through `placedBy` is `'placed'`. When own takes show a later step, `checkStep` (path.ts:1083)
  keeps `'tested'` with "You already play past the first steps" / "אתם כבר מנגנים מעבר לצעדים הראשונים" (no ✓ glyph
  in the string).

### 6.3 Any ✓ once shown stays (M5; coordinator decision)

- **`Progress.everTicked: Record<StepId, string>`** (ISO of the first time): a step enters it the first time it shows a
  ✓ on any screen: `checkStep` returns `'tested'`, the step closes, or a unit test-out passes it. Written by the path
  build (`decoratePath` after `checkStep`, inside one progress section) and by the test-out writer (App.tsx:2898).
- **Merge: union, earliest time per step**, class `'merge'` (TV `PROGRESS_FIELD_CLASS`), synced with the progress, never
  trimmed. A stale copy of `settings.pathFacts` (one settings key, remote-wins per key, storage/progress.ts:551) can
  therefore never drop a ✓: the ✓ reads `everTicked`, not `pathFacts`.
- **Readers:** `stepLadder` (§6.2 order 2), `checkStep` (a step in `everTicked` returns `'tested'` with its first reason;
  the withdrawal rules path.ts:1097 and :1119 show "refresh" instead of removing it), the seal (PM §5.3: a ticked
  concept node counts as ✓).
- **A re-test** that lowers internal ratings or `placedTier` changes no step in `everTicked`.
- **Seals (m17):** persisted seals, seal XP and seal badges already awarded are kept; the seal is re-derived only for
  units not yet sealed.

## 7. What a test writes (owner decision 6; G5)

The mechanics are canonical elsewhere; this section lists what applies to each test and adds nothing to them.

| | Instrument test (SectionLevelTest) | Voice test (VoiceLevelTest) |
|---|---|---|
| A take | `applyTake(…, { test: true })` (A-PM-3 step 1): ladder fields unchanged, only `ItemState.test`; `drillEvents(…, { test: true })` (step 2); `onTake` XP 0 and `m.test` so `App.take()` books nothing (step 3); `recordDrillNow` skips stats and snapshot (step 4); ledger kind `test` (TV step 6). Drills.tsx:3358–3359 and the channel checks :3423–3424 | no `recordVocal`, no vocal ladder or `vocalPassed`; the sung item's note-shape fingerprint enters `channelSeen` (PM §3A.8); clock kind `test` |
| Counting | `TechLevelTest` owns `takes` and `clean` (TV §4.2 step 5) | `onTake` increments `takes` (and `clean` on a pass); both live in `Saved` (toneturn.voiceTest.v1). The `take` state stays a render key only |
| The save (M6) | — | **`Saved.runs: { family: string; st: StrandState }[]`**: every finished section's final state (with its `log`), appended by `finishStrand`; `Saved` also keeps the current `si` / `st`, `starts`, `takes`, `clean` and, at the end, `summary`. A resumed test computes `placedTier` from all of `runs`, so the placement after a resume equals the placement without one. An old save without `runs` reads its finished sections as `null` (never 0) |
| The row | one row at the end: `onTestEnd(complete, { takes, clean })` from the unmount, `testResult(course, …)`, lesson `technique-test`, session `test-<course>-<c\|a>-<ts>`, course `courseOfInstrument(ds.instrument)`, `xp` 0 (TV §4.2 step 5); 0 takes, no row | one row at `onDone`, only with `takes` ≥ 1: `testResult('voice', takes, clean, true)`: lesson `technique-test`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), `firstTry` scaled to it, no `durationMs` (§14 A-LT-TV-1). 0 takes: no row, no `test-xp`, no placement |
| Leaving | an `a` row from the unmount (TV) | the save is kept until `onDone` (`finishStrand` no longer calls `clearSaved()` before the summary, VoiceLevelTest.tsx:145); a resume at the summary shows it again. A left test resumes and never writes an `a` row |
| XP | one `test-xp` row, 20 XP, session `testxp-<course>-<yyyymmdd>`, only on a complete test with ≥ 1 take and `lastTestXpAt[course]` absent or ≥ 30 days old (D18 as amended, A-LT-B-2) | the same, course `voice` |
| Placement | §4 (`placedTier`) and §5.2 (`drillStart`), only on a complete test with ≥ 1 take | the same |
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
graded take (1.8 s pass / 2.8 s miss), progress saved (toneturn.voiceTest.v1, every section's state since v2.2) and
resumed. "Skip this section" leaves the section unmeasured (§4.3). The generic placement's voice domain (singing,
technique, agility ratings) stays for the Skill Map's "measure voice".

## 11. Everything the course covers (2026-11-19)

Owner: "the level test must check everything the course covers" (he saw radar axes it never tested). Every family a
course's path teaches is now placed by some step — measured by a step of its own, or placed by a step that asks the
same skill at that level — and every radar axis has a measured section (tests/levelTestCoverage.test.ts). Only a step of
its own counts for `placedTier` (§4.1).

- **Search:** a long section climbs further on a clean take (`jumpOf`: two steps, or ⌈(n−2)/3⌉), so its top step is
  reachable within the four takes (before, steps past the 8th of a section were never offered).
- **Every step reachable (0.146.3; v2.1 §3.3):** the climb is budgeted by the takes left (`nextStep`: at least two
  steps up, at least to n − 2^(left−1), at most lo + 2^(left−1)), so every step is offered on some verdict path and
  every tier a section covers can be the result (tests/levelTestPaths). A section of 10+ steps gets a fifth take
  (`strandTakes`), and so does a 9-step section started at its first or last step.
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

1. **`drillStart`:** kept as is, every family, every instrument and voice. Nothing is lowered. `drillStartAt` and
   `drillStartLowered` start empty (a missing `drillStartAt` reads as the oldest time).
2. **`placedTier` seed** (`migratePlacedTier`, once per course and device, at the build's first start), for a course
   that is `levelTested`:
   - per family f of the course with a saved start **> 1** that **has a rung of its own** in the current
     `strandsFor` / `voiceStrands` (any of its levels is a rung's level), not a MIDI-only or pedal family:
     `startTierOf(f, start)` (voice: `voiceStartTierOf`), counted for the areas (`areaOfLevel`) of f's proven levels;
   - per ranked area: the lower median over those families, `snapDown` (§4.4; null writes nothing); an area with none
     gets no record;
   - written as `{ t, src: 'migrated', at: testsAt[course] ?? PROGRESS_EPOCH }`. By the §4.5 merge a `test` record
     beats it on every device, whatever the clocks; areas with another record keep it.
   - **Stated bias:** only starts > 1 are read, so families the old test asked and the learner missed (start 1) are
     not seen and the seed leans high. Accepted: there are no users, the owner's two calibration accounts are the real
     case, and N1L corrects over-placement; a re-test replaces the seed (class 2 beats class 1).
3. **Path facts:** nothing moves. Ladder "tested" facts were derived at render from `drillStart` (§6.1) and are
   `placedBy` from this build on. `everTicked` starts empty, so HEAD's derived "✓ by test" ladder steps show as
   "Placed" from this build on (no users, no notice); every ✓ shown after the build stays (§6.3). Persisted seals stay.
4. **Old rows:** `tech-<ts>` and legacy `technique-test` rows are read by TV's legacy rule (`testsDone`); none is
   rewritten. `testsAt` and `lastTestXpAt` are filled by `applyResult` on the rebuild from the server rows (legacy
   test rows count as complete). Ladder state, events and XP written by old test takes after `PROGRESS_CUTOFF` stay.
5. **`CourseStartState.retestOfferAt`:** absent = never answered.

## 13. Guard tests (fixtures)

| Fixture | Asserts |
|---|---|
| `lt-first-test-default-start` | no measured fact and report new / bit / none: start step 1 (n ≥ 4) or 0 (n < 4); a `placedTier` with src `self` changes nothing |
| `lt-prior-one-tier-below` | each measured source alone (shown level, `placedTier` src test / n1l / migrated, `drillStart` > 1) gives `sectionStart` = the hardest step with tier ≤ known − 1 (ties: lowest index), else the lowest-tier step; report "well" only without measured facts; facts read once at Start |
| `lt-prior-mixed-section-weakest` | piano `comp` with Harmony known T6 and Comping known T1: the section starts from T1 |
| `lt-prior-out-of-order-section` | on piano `comp`'s tier list (1,4,3,5,8,2,6,3,8,2,4,4,3,3,2,4), known T2 starts at a T1 step and known T4 at a T3 step |
| `lt-start-rule-every-section` | for every section of every instrument, voice and setup, and every known 0–8: the chosen step's tier ≤ known − 1, or it is a lowest-tier step when none is; on `contentTierOf` once SM phase 2a lands (the tests/levelTestPaths proxy until then) |
| `lt-start-tier-from-tested-levels` | `startTierOf` = the max tier over `testedLevelIds`, also for a family with hidden levels and levels put in front later (b-walk 19–21, g-scales 13–15) |
| `lt-prior-every-step-reachable` | drives `startState` / `recordTake` / `advance`: for n = 2…16 and every start 0…n − 1, every step is offered and every result is reachable, at most 5 takes |
| `lt-state-start-and-log` | `startState` sets `start`; `recordTake` appends to `log` |
| `lt-level-home-area` | `voicings-11` and `voicings-14` count for Comping, `d-first-7` for Sight-reading, in the start, the result, the confirm rows and the migration; `drillStart` keys stay the raw families |
| `lt-placed-tier-median` | measured sections T2, T4, T5 → T4; T2, T4 → T2; an "almost" edge at T3 (no clean) → 2; a section that missed its easiest step → 0; all such sections 0 in an area whose first tier is 0 → `t: 0` ("Placed: First steps") |
| `lt-nothing-proven-high-first-tier` | jazz lines all missed (first tier T5): no Improvisation record, the area stays unopened under H2 §1.7a; piano arpeggios (first tier T3) likewise |
| `lt-almost-then-miss-proves-nothing` | `[almost, not]` at a step, and a lone trailing "almost": no tier from that step and no `drillStart` move |
| `lt-stray-miss-not-zero` | a section whose only measured step in an area is a miss above that area's easiest step gives no value for the area |
| `lt-placed-tier-from-log` | a clean T8 at step 4 and a clean T6 at step 6 → T8 for that section |
| `lt-placed-tier-two-area-section` | piano `comp`: area B's clean steps below `lo` count for B; `lo` in area A does not leak into B |
| `lt-placed-tier-own-rung-of-placed-family` | drums `d-count-3` and `d-form-2` played clean count for their areas |
| `lt-channel-check-level-is-drill-level` | the checks' tier is that of the generated drill's own level (`earCheckDrill` index `level − 2` then downward; `sightCheckDrill` from practice state) |
| `lt-channel-check-miss-keeps-area` | ear section T4 and a missed fresh ear check: By ear stays T4; a clean check at T5 raises it to T5 |
| `lt-mic-retest-keeps-touch` | a MIDI-earned Touch `placedTier` survives a microphone re-test; pedal by mic likewise |
| `lt-skipped-section-not-tested` | a voice "Skip this section" (0 takes) leaves its area unchanged |
| `lt-placed-tier-not-tested-area` | an area no step measured keeps its record and `src`; absent stays absent |
| `lt-retest-lowers-only-from-two-steps` | a re-test with 1 measured step below the record keeps it; with 2 it lowers; with 2 and nothing proven in a high-first-tier area it removes the record (`gone`) |
| `lt-placed-tier-snaps-down-only` | a value on an empty tier snaps to the nearest non-empty tier below; with none below, no record |
| `lt-placed-tier-merge` | test beats migrated and self whatever `at`; same class: later `at`; `gone` reads as absent; a test write keeps the other areas' records |
| `lt-technique-sub-areas` | Technique gets one value; `into` lists only sub-areas a measured step proved at or above their first tier |
| `lt-abandoned-writes-no-placement` | an `a` test (header back, Today tab) writes no `placedTier`, no `drillStart`, no `test-xp` |
| `lt-retest-keeps-higher-start` | measured family prev 7, next 4, no confirmation → 7; next 9 → 9 |
| `lt-retest-confirmed-lower-start` | "Use the test's" for an area → its measured families take the lower starts; the placed steps above follow (derived); closed and ticked steps unchanged |
| `lt-retest-untested-family-kept` | a jazz family with `noJazz`, an add-on family hidden by the setup, a skipped section's family: no row, start kept |
| `lt-summary-one-screen` | the summary at 320 × 640 shows the header, the area rows, at most one confirm row, "More (k)" and Done with no vertical scroll; the family starts are folded behind "Details" and read "Stage n"; the voice summary shows no "level {n}" |
| `lt-drillstart-sync-max` | a stale device's `drillStart` never lowers a kept start; an accepted lower (`drillStartLowered.at` T1) survives a stale copy whose `drillStartAt` < T1; a later test (`drillStartAt` > T1) raises over it; the merger lives in `mergeCloudSettings` |
| `lt-retest-never-lowers-level` | a lower re-test: shown level, `rankHW`, `stageAFrozen`, closed steps, `everTicked`, seals unchanged; `placedTier` lowered; no level-up, no badge |
| `lt-retest-offer-gap` | up ≥ placed + 2 → offered; + 1 → not; shown level below placed → not; `down` null until current form exists; an `n1l` record is offered like a `test` one |
| `lt-retest-offer-30-days` | `testsAt` 10 days ago → none; `lastTestXpAt` 10 days ago → none; card answered 10 days ago → none; 31 days → offered; snooze respected; `offerDue` unchanged |
| `lt-retest-card-stays-today` | the card shown and not answered stays on every render and the next day; "Not now" hides it for 30 days; "Test now" likewise |
| `lt-retest-card-several-areas` | three areas due: the largest gap is named, "and 2 more" |
| `lt-retest-window-past-100-rows` | a test and its award followed by 120 rows within 30 days: no card and no second award |
| `lt-retest-offer-untestable-area` | Touch on a mic-only setup, voice Improvisation with no fitting scat item, an area with only a `self` record: never offered |
| `lt-placed-step-status` | `placedBy` step: hollow, the course's line, skipped by `nextStep` and `nextForBlock`, not closed for the seal, closed when its area level ≥ its tier, ordinary after one own take (a `.test`-only item state is none), no XP or stars |
| `lt-ever-ticked-stays` | a step shown ✓ once keeps it after a lower re-test, after its rating falls under the withdrawal threshold (then with "refresh"), and after a stale `pathFacts` copy syncs; union merge keeps the earliest time |
| `lt-first-steps-placed-not-ticked` | first-step families passed only through `placedBy` → `'placed'`; with own takes past them → `'tested'` and the line without a ✓ |
| `lt-copy-verbs-and-zero` | play / sing / answer per course on the card and the step line; voice card "about 15 minutes"; `placedLabel(0)` "Placed: First steps"; the confirm row's k = 1 copy |
| `lt-takes-test-only` | piano, guitar, bass, drums test of 20 takes: `ItemState` ladder fields unchanged, only `.test`; events flagged; XP 0 from takes; no practice day, session, minutes, Momentum, quest, badge (with SPEC-BADGES B6 (b1)–(b3)) |
| `lt-voice-test-row` | a finished voice test with takes: one row `technique-test` / `test-voice-c-<ts>`, `xp` 0, `total` = min(takes, 50), `testsDone.voice`, `testsAt.voice`; one `test-xp` 20 XP row (none again inside 30 days); no `recordVocal` |
| `lt-voice-zero-takes-no-row` | every section skipped, then Done: no row, no `test-xp`, no `placedTier`, no `drillStart` change |
| `lt-voice-take-counter-resume` | 5 takes over 3 sections, leave, resume, 3 takes: `takes` = 8, and the placement equals that of the same takes without a leave; leaving at the summary and resuming shows the summary; no `a` row; an old save without `runs` reads its finished sections as unmeasured |
| `lt-test-course-from-instrument` | a piano test while the active course is Ear writes `test-keys-…`, `testxp-keys-…`, `testsAt.keys` and `placedTier` in `ax:keys:store` (with TV `tv-test-course-from-instrument`) |
| `lt-migrate-placed-tier` | old `drillStart` → the §12 seed per area from starts > 1 of families with a rung of their own; a T5 learner whose other families sit at 1 seeds T5, not 0; `src: 'migrated'`; no `drillStart` change |
| `lt-migrate-never-overwrites-test` | device A finishes a test Monday; device B first starts the build Tuesday before A's row arrives and seeds `migrated`; after sync both hold A's `test` record |

Existing: tests/levelTestPaths, tests/levelTestCoverage (every family placed, every radar axis measured) stay.

## 14. Amendments other specs must carry (not edited here)

- **A-LT-TV-1 (SPEC-TEACHER-VIEW §4.2 step 5):** the voice level test writes one row (§7): `testResult('voice', takes,
  clean, true)` at VoiceLevelTest's `onDone`, only with `takes` ≥ 1: lesson `technique-test`, session
  `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), no `durationMs`; it sets `testsDone.voice`; the
  `drillStart` branch of `levelTested` stays for legacy. Replaces "The voice level test writes no row". Fixtures
  `tv-voice-test-row` (= `lt-voice-test-row`) and `lt-voice-zero-takes-no-row`.
- **A-LT-TV-2 (SPEC-TEACHER-VIEW §4.2, `PROGRESS_FIELD_CLASS`):**
  - `testsAt` and `lastTestXpAt` (`Partial<Record<CourseId, string>>`, ISO), set by `applyResult` (a complete `test`
    row: `testsAt[c]` = max(…, `completedAt`); a `test-xp` row: `lastTestXpAt[c]` = max(…, `completedAt`)), class
    `'merge'`, max per course;
  - `everTicked` (`Record<StepId, string>`, ISO), class `'merge'`, union with the earliest time per step, never trimmed;
  - `earPlaced` (SPEC-PLACEMENT §9.5), class `'merge'`, later `at` per entry.
  Fixtures `lt-retest-window-past-100-rows`, `lt-ever-ticked-stays`.
- **A-LT-B-1 (SPEC-BADGES D8, §2.4's "Level test" row, §3.5 B6 (d), A-PM-3 step 5):** "The voice test writes no row" →
  "one `test` row when it has takes (SPEC-LEVEL-TEST §7)"; B6 (d) asserts one `test` row and its `test-xp` (and none at
  0 takes), and still no badge.
- **A-LT-B-2 (SPEC-BADGES D18):** "The 30-day window is read from synced rows: the writer pays only when `p.history`
  holds no row whose session starts with `testxp-<course>-` …" → "The 30-day window is read from the durable
  `lastTestXpAt[course]` (an ISO `completedAt`; SPEC-LEVEL-TEST §5.3, TV A-LT-TV-2), which survives the 100-row
  `history` trim; the deterministic session id still makes a same-day retry or a second device on the same day
  idempotent." Also: "only a complete test with ≥ 1 take (Ear: ≥ 1 non-skipped answer) pays". Fixture
  `badges-test-xp-award` gains the past-100-rows and the all-skipped cases.
- **A-LT-H2-1 (SPEC-HOLISTIC-2):**
  - §1.3 "Entry falls only through the placedTier over-placement correction" → "…or a lower re-test result
    (SPEC-LEVEL-TEST §5.1; SPEC-PLACEMENT §9.4)";
  - §1.3 snapping: "a placement … onto an empty tier snaps down to the nearest non-empty tier at or below it (up to the
    lowest non-empty tier when none is below)" → for level-test placements, "snaps down; with no non-empty tier at or
    below it, no record is written (SPEC-LEVEL-TEST §4.4)";
  - §1.7's summary (H2:310) "falling only through the placedTier correction" → "…the placedTier correction or a lower
    re-test";
  - §1.7a (H2:358) "the tier-wide entry ceiling (§1.3) never falls (except through the placement correction)" →
    "…(except through the placement correction or a lower re-test)"; §1.7a's "placed into" (H2:363) reads the record's
    `into` for Technique sub-areas (SPEC-LEVEL-TEST §4.4);
  - a level-test write of `placedTier` restarts the area's N1L and tempo-correction counts ("since the last drop"),
    and a lowering by a re-test counts as "a `placedTier` drop" for the no-easier-session exemption (H2:361).
- **A-LT-SM-1 (SPEC-SKILL-MAP §4.8):** `ax:<course>:store`'s `placedTier` `{epoch, values}` (merge: the latest epoch's
  values) becomes the per-area record of §4.5 (`{ t, src, at, into? }` or `{ gone }`), merged by source class, then `at`.
- **A-LT-SM-2 (SPEC-SKILL-MAP §8.4):** "**Placement per axis:** … `placedTier(axis)` = the highest t with ≥ 2 distinct
  proven exercises at tiers ≥ t; one proven exercise alone places nothing …" → "**Placement per axis:**
  SPEC-LEVEL-TEST §4 is canonical (measured steps by `LEVEL_HOME`, the per-section proven tier, the lower median over
  sections, snap down only). Repertoire rungs place nothing. SM's ≥ 2-exercise rules apply to practice evidence (rank),
  not to test placement. SM-LT-1 checks headers only; placement is checked by the `lt-placed-tier-*` fixtures."
- **PM:** docs/RELAY-LEVEL-TEST-TO-PM.md.

## 15. Open questions

- **Q1 Self-report.** Only "well" (T2) is a prior; "new" and "bit" keep v1's default. Recommendation: keep.
- **Q2 A measured section with nothing proven** counts 0 only when it missed the area's easiest step there; a skip or a
  lone higher miss counts nothing. Recommendation: keep.
- **Q3 Sections out of tier order.** The search climbs by index, so in a section like piano `comp` a clean take can
  jump to an easier step. The result is read by tier, so placement is right, but the search spends takes less well.
  Recommendation: once `contentTierOf` lands (SM phase 2a), sort each section's rungs by tier in `strandsFor` (stable by
  today's order) and add `lt-sections-tier-monotone` as a blocking guard then.
