# SPEC — the playing level test (v2.1, 2026-11-30; first built 0.80, owner 2026-11-13)

**Status.** v2.1. It answers review round 1 (docs/REVIEW-LEVEL-TEST-round1.md: NOT CLEAN; blockers B1–B3, major
M1–M11, minor m1–m16) with the coordinator's decisions. **This spec is the canonical home of the instrument and voice
level-test rules** (piano, guitar, bass, drums, voice): the search, the start point, the result (`drillStart` and
`placedTier`, which is the test placement for every course, also replacing SM §8.4's "Placement per axis"), re-tests,
the path's "Placed" status and the migration. **The Ear level test (Find my level) is canonical in SPEC-PLACEMENT §9.**
The shared data layer stays where it is and is only pointed to: SPEC-TEACHER-VIEW §4.2 (the `test` kind, test ids,
`onTestEnd`, `testsDone`), SPEC-BADGES §10 A-PM-3 steps 1–4b (test-flagged takes) and D18 (the 20 XP `test-xp` row).
Spec only: no code changed, nothing committed (v2 is `a120b06c`).

Read with: docs/ANALYSIS-LEVEL-TEST-2026-11-30.md (gaps G1–G5), SPEC-PROGRESS-MODEL (PM) §2.2, §2.8, §3A.8, §5.1,
§6.15–6.16, §10.1; SPEC-HOLISTIC-2 (H2) §1.2–1.3, §1.7a; SPEC-SKILL-MAP (SM) §2.1, §3, §4.1, §4.8, §8.4;
SPEC-DAILY-ALLOCATION (DA) §3.2, §3.6, §5.3. The PM pointer lines are in docs/RELAY-LEVEL-TEST-TO-PM.md.

### Changelog

| Version | Change |
|---|---|
| v1 (0.80–0.146.3) | Sections, one take per step, a miss moves on, every family gets a start; coverage of every family (2026-11-19); every step reachable (0.146.3). |
| v2 (2026-11-30, `a120b06c`) | Owner decisions of 2026-11-30: start below what the app knows; `placedTier` per area (G1); re-tests (G4); "Placed" steps (G3); test-only takes, one `test` row, one `test-xp` row (G5); migration; guard tests. |
| **v2.1 (2026-11-30)** | Round 1. **B1/B2:** the state records every take's verdict (`log`); the start and the proven tier are defined on tiers, never on step order (§3.2, §4.2); guard `lt-start-rule-every-section`. **B3:** §4 is canonical for test placement; A-LT-SM-2. **M1, M2, M5, m7:** "measured" is per step (§4.1): a skipped section, a step this setup cannot measure and an untested area never count 0 and never lower anything; the confirm asks only about measured families, one row per area. **M3:** `StrandState.start`. **M4:** only measured `placedTier` sources are facts; self-report only "well", else v1's default. **M6, M7:** the migration ignores stage-1 starts and never beats a test (per-area source rank, §4.5). **M8:** the 30-day windows read durable `testsAt` / `lastTestXpAt`. **M9:** the first steps are "Placed", not ticked. **M10:** re-tests only for areas the test can place. **M11, m13:** the voice take counter, no row at 0 takes, the save kept until Done. **m1–m16** as listed in the sections. |

## 1. What a level test is (sources)

- **Adaptive tests (CAT / multistage):** every test has two key rules, the *item selection rule* and the *stopping
  rule*. A short routing stage sorts the player, then items near the player's level follow. The accuracy comes from
  the number of well-chosen items, not from repeating one.
  ([Braeken & Paap](https://pmc.ncbi.nlm.nih.gov/articles/PMC7495795), [dexterMST](https://mirror.uned.ac.cr/cran/web/packages/dexterMST/vignettes/multistage_fundamentals.html))
- **Starting a little easier than the estimate.** Linacre's adaptive-test algorithm starts about 0.5 logits easier
  than the current estimate (rasch.org RMT 6:4), and over-placement costs more than under-placement here: the
  correction N1L takes weeks (H2 §1.3), while an under-placed learner climbs out in days. Hence §3.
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
9. **Only what was measured counts** (v2.1). A step without a take, a step this setup cannot measure (§4.1) and an area
   no step measured never place anything and never lower anything.

## 3. Where a section starts (owner decision 1)

### 3.1 What the app knows

```ts
// Measured facts only (M4). Per area of the course: the shown level (PM §2.2; only when non-null) and a placedTier
// whose src is 'test', 'n1l' or 'migrated' (§4.5). Per family: a saved start > 1. A placedTier with src 'self' or
// 'seed' is a prior, not a fact (it came from the self-report or from H2's T0 reader rule).
const MEASURED_SRC = ['test', 'n1l', 'migrated'] as const;

function knownTierOf(x: Strand, facts: KnownFacts): number | null {
  const own = x.rungs.map((r) => familyOfLevel(r.level));
  const areas = new Set(own.map(axisOfFamily).filter(isRankedAxis));                 // SM §3 primary axis, ranked only
  const measured = [
    ...[...areas].map((a) => facts.level[a] ?? null),
    ...[...areas].map((a) => (MEASURED_SRC.includes(facts.placed[a]?.src) ? facts.placed[a]!.t : null)),
    ...[...new Set(own)].map((f) => startTierOf(f, facts.drillStart[f])),
  ].filter((t): t is number => t !== null);
  if (measured.length) return Math.max(...measured);
  return facts.report === 'well' ? SELF_REPORT_WELL_TIER : null;   // 'new', 'bit' or no report: null = v1's default start
}
export const SELF_REPORT_WELL_TIER = 2;
// The tier of the hardest level a saved start proves (start N proves level N − 1); null for start ≤ 1 or none.
const startTierOf = (f: FamilyId, start?: number) => (start && start > 1 ? contentTierOf(levelIdOf(f, start - 1)) : null);
```

- `contentTierOf` is SM §4.1 (one function; a level without a tier fails SM-MAP-3).
- **Voice variant (m2):** `voiceKnownTierOf(x: VoiceStrand, facts)` is the same with the family `x.family` (one family
  per section) and `voiceStartTierOf(f, saved)`: with p = `voiceStartNow(f, saved)` (levels put in front since the save
  count, voiceFamilies.ts:586), the tier of the vocal level at place p − 1 when p > 1, else null. Vocal tiers are SM
  §4.1's voice entries (cap T7).
- **Self-report** (`'new' | 'bit' | 'well'`, courseStart.ts:13) is used only when no measured fact exists, and only
  "well" moves the start (T2). "new", "bit" and no report keep v1's default.

### 3.2 The start step (defined on tiers; B2)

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
  (voice), computed for the rungs this setup shows.
- `SectionLevelTest` passes it as the `prior` of `startState(n, prior)` (levelTest.ts:712; no caller passes one on
  HEAD), at the first section (`useState` init, Drills.tsx:3268) and at every next section (`finishStrand`,
  Drills.tsx:3333). VoiceLevelTest passes it through `voiceStartState(strand, prior)` (voiceLevelTest.ts:87 gains the
  argument).
- **The facts are read once, at Start** (a snapshot), so a test never moves its own start points.
- The climb and the bisection still move by step index (v1); with a start chosen by tier and a result read by tier
  (§4.2), the order of the steps no longer changes what is placed. Reordering sections by tier is §15 Q3.

### 3.3 The state and the take budget with a prior (M3)

```ts
export interface StrandState {
  at: number; lo: number; hi: number; edge: number | null; takes: number; retried: number[]; last: Verdict | null;
  /** v2.1: the step the section started at (the budget depends on it). */
  start: number;
  /** v2.1: every take of the section, in order (per-step verdicts; B1). */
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

- Checked by enumeration (every verdict path, clean / almost / not, n = 2…16, every start 0…n − 1; the round-1 reviewer
  ran the same for starts 0…n − 2): with v1's budget every step is offered and every result is reachable except a
  9-step section started at its first or its last step. The rule above gives exactly those 5 takes.
- **Old saves:** a voice save (toneturn.voiceTest.v1) without `start` reads v1's default for its section; without `log`
  it reads `[]` and its section's proof comes from `lo` / `edge` as in v1.

## 4. The result: `drillStart` and `placedTier` (owner decision 2; G1; canonical for test placement, B3)

### 4.1 Measured steps (per step, not per family; M1, M2)

```ts
// A step of this run is measured when it had at least one take (log) and this setup can measure its own level.
function measuredStep(x: Strand, s: StrandState, i: number, setup: Setup): boolean {
  if (!s.log.some((e) => e.i === i)) return false;
  const area = axisOfFamily(familyOfLevel(x.rungs[i].level));
  if (!isRankedAxis(area)) return false;                                        // Repertoire, coverage (m7)
  if (setup.byMic && MIDI_ONLY_AXES.includes(area)) return false;               // Touch is MIDI-only (SM §2.1)
  if (setup.byMic && MIC_BLIND_FAMILIES.includes(familyOfLevel(x.rungs[i].level))) return false;   // pedal
  return true;
}
export const MIDI_ONLY_AXES: AxisId[] = ['touch'];
```

- A rung always measures **its own level**. `Rung.places` entries for other families (drums `d-count` from `d-read-*`,
  `d-form` from `d-song-*`, the piano first steps from the hands steps, voice `withRelatedStarts` and
  `firstStepsStart`) set those families' `drillStart` only; they never enter `placedTier`. So `d-count-3` and
  `d-form-2`, played as rungs of their own, count for their areas.
- **Channel checks (m1).** The by-ear and at-sight checks (Drills.tsx:3274–3286, run at :3418–3427) are recorded into
  the runs list as one-step sections: a `StrandState` from `startState(1)` with the check's take in `log`. The rung's
  level is the generated check's level, `levelIdOf(EAR_FAMILY[inst] | READING_FAMILY[inst], places[family] ?? 1)`, and
  its tier that level's `contentTierOf`.

### 4.2 Per section and area: the proven tier (on tiers, from the log; B1, B2)

```ts
// null = this section did not measure the area. 0 = measured and nothing proven.
function sectionAreaTier(x: Strand, s: StrandState, area: AxisId, setup: Setup): number | null {
  const steps = x.rungs.map((_, i) => i).filter((i) => axisOfFamily(familyOfLevel(x.rungs[i].level)) === area && measuredStep(x, s, i, setup));
  if (!steps.length) return null;
  let t = 0;
  for (const i of steps) {
    const vs = s.log.filter((e) => e.i === i).map((e) => e.v);
    if (vs.includes('clean')) t = Math.max(t, rungTier(x.rungs[i]));                        // any clean take
    else if (vs.includes('almost')) t = Math.max(t, rungTier(x.rungs[i]) - 1);              // "almost", never clean: one tier lower
  }
  return t;
}
```

- Every clean step counts by its own tier, not only the highest-index one: a clean T8 at step 4 and a clean T6 at
  step 6 prove T8. A section over two areas proves each from its own steps (piano `comp`: Comping, Solo piano,
  Harmony).
- A step played "almost" and then clean is clean.

### 4.3 Per area: `placedTier`

```ts
export function areaPlacedTier(course: CourseId, area: AxisId, runs: { x: Strand; s: StrandState }[], setup: Setup): number | typeof NOT_TESTED {
  const tiers = runs.map((r) => sectionAreaTier(r.x, r.s, area, setup)).filter((t): t is number => t !== null);
  if (!tiers.length) return NOT_TESTED;                       // no step of this run measured the area: nothing changes
  tiers.sort((a, b) => a - b);
  return snapToContent(course, area, tiers[Math.floor((tiers.length - 1) / 2)]);   // lower median; H2 §1.3 snapping
}
```

- **Areas:** the course's ranked axes only (SM §2; Repertoire and coverage rungs place nothing; m7).
- **The median over sections** is the owner-approved test rule (decision 2). SM §8.4's "≥ 2 distinct proven exercises"
  rule is replaced for test placement (A-LT-SM-2); SM's ≥ 2-exercise rules for practice evidence (rank) are unchanged.
- **Nothing proven gives Level 0:** a measured section with no clean or "almost" step counts 0; every measured section
  at 0 gives 0, snapped to the lowest non-empty tier. A section with no take (a voice "Skip this section",
  VoiceLevelTest.tsx:237) or with only unmeasurable steps counts nothing (`null`).
- **`NOT_TESTED`:** the area keeps whatever it had (absent stays absent; H2's "absent reads as T0" is a reader rule,
  never a stored value; M4). Examples: voice vibrato, range, scat; Touch by microphone; an add-on area whose steps the
  setup hides; a skipped voice section.
- **Technique** (a composite area, PM §2.2) takes the median over all its sections like any area.
- **Voice:** each section is one family; its area is the family's primary axis (SM §3.5); the voice variant reads
  `strand.family` instead of `familyOfLevel` (m2). The tier is the vocal level's content tier (H2 §1.2). Top T7.

### 4.4 Inferred families

`finishPlaces().inferred` and the summary's "inferred" mark stay as v1 (they describe `drillStart`). They play no part
in `placedTier`, which reads only measured steps (§4.1).

### 4.5 Where it is written, and the merge (M7)

At Done on the summary of a complete test with ≥ 1 take, per tested area:

```ts
// ax:<course>:store, SM §4.8 (A-LT-SM-1 replaces its { epoch, values } with a per-area record):
placedTier: Partial<Record<AxisId, { t: number; src: 'test' | 'n1l' | 'migrated' | 'self' | 'seed'; at: string }>>
// Merge per area: the higher source class wins (test = n1l = 2, migrated = 1, self = seed = 0); same class: later `at`.
// A test write replaces only the tested areas; every other area keeps its record and its src.
```

- **A test beats a seed or a migration** whatever the clocks say; a later test or N1L drop replaces an earlier one.
- **A change of `placedTier` is never a level-up** (PM §2.8) and never awards a badge.
- It sets entry only (H2 §1.3: entry = max(`placedTier`, `rankHW`) + 1, the +2 cap) and DA's placed current unit
  (its placed section, lag 0 until the first measured take; test takes are never measured takes, DA §3.2).
- A test write restarts the area's N1L and tempo-correction counts (A-LT-H2-1).
- **Summary copy:** each tested area as "<AxisName> · Placed: Level N" (`placedLabel`, PM §6.16); **Level 0 renders
  "Placed: First steps" / "שיבוץ: צעדים ראשונים"** (PM §1.1; no discouraging zeros). The header is PM §6.15's "Your
  starting levels are set" / "רמות ההתחלה שלכם נקבעו" (it replaces Drills.tsx:3211, :3224 "Your level is set").

## 5. Re-tests (owner decisions 4 and 5; G4)

### 5.1 What a re-test may change

| Value | A higher result | A lower result |
|---|---|---|
| `placedTier` (per tested area) | raised | **lowered** (the only value a lower result may lower) |
| `drillStart` (per measured family) | raised | **kept** unless the learner confirms (§5.2) |
| `drillStart` (a family no step of this run measured) | raised by inferred places, never lowered | never lowered |
| shown level, `rankHW`, `stageAFrozen`, Stage A records, closed steps, ✓ | never touched | never touched |

- A lowered `placedTier` lowers entry and counts as a `placedTier` drop for H2's exemptions (A-LT-H2-1). Items already
  in the rotation stay, and manual choice is never limited.
- **Accepted divergence (m3):** when the learner keeps a higher start, the family's ladder starts high (and its
  "Placed" steps, derived from `drillStart`, §6.1, stay) while the area's entry follows the lowered `placedTier`. The
  start governs where that family's own ladder begins; `placedTier` governs which tiers the planner may bring in. They
  answer different questions, and both stay below rank's reach.

### 5.2 Keeping the higher start (M5, m14)

```ts
// measured: the own families of this run's measured steps (§4.1). lowerAreas: areas whose lower starts the learner accepted.
export function mergeStarts(prev: Starts, next: Starts, measured: Set<FamilyId>, lowerAreas: Set<AxisId>): Starts {
  const out = { ...prev };
  for (const [f, v] of Object.entries(next) as [FamilyId, number][]) {
    const lower = measured.has(f) && lowerAreas.has(axisOfFamily(f));
    out[f] = lower ? v : Math.max(prev[f] ?? 1, v);
  }
  return out;
}
```

- Drills.tsx:703 (which overwrites) becomes `mergeStarts(settings.drillStart ?? {}, start, measured, lowerAreas)`;
  Vocal.tsx:450 the same for `v-*`.
- **The summary asks once per area, defaulting to keep** (one screen): for each area with a measured family whose
  `next < prev`, one row:
  - instruments: en "{AxisName}: keep your current starting points? This test placed {k} of them lower." · "Keep" /
    "Use the test's"; he "{AxisName}: להשאיר את נקודות ההתחלה הנוכחיות? המבחן הזה שיבץ {k} מהן נמוך יותר." ·
    "להשאיר" / "לפי המבחן";
  - the same copy for voice. Rows left alone keep the higher starts.
  Families no step of this run measured (setup-hidden steps, `noJazz`, another main style, a skipped section) get no
  row and are never lowered.
- **Sync (m14):** `drillStart` is one settings key merged by the cloud copy (`mergeCloudSettings`,
  storage/progress.ts:551). It becomes **max per family**, with one exception carried beside it:
  `drillStartLowered: Partial<Record<FamilyId, { v: number; at: string }>>`, written by an accepted lower. Merge: per
  family, the later `at` of `drillStartLowered` wins and sets the family to `v` unless the other side's `drillStart`
  rose after that `at` (a later test). So a stale device never lowers a kept start, and an accepted lower is not
  undone by a stale copy.

### 5.3 When a re-test is offered (replaces "never again"; M8, M10)

`offerDue` (courseStart.ts:219) keeps the **first** offer as is. A tested course goes to `retestDue`:

```ts
export const RETEST = { gap: 2, days: 30 } as const;
// areas: only areas with a placedTier of src 'test' or 'migrated' that this setup's strandsFor / voiceStrands can
// measure (some rung of a ranked axis, measurable by §4.1). Never an absent placedTier read as T0.
export function retestDue(cs: CourseStartState | undefined, areas: { area: AxisId; placed: number; up: number | null; down: number | null }[], durable: { testsAt?: string; lastTestXpAt?: string }, today: string): AxisId[] {
  if (!cs || (cs.offerSnoozeUntil && cs.offerSnoozeUntil >= today)) return [];
  if (durable.testsAt && daysBetween(durable.testsAt, today) < RETEST.days) return [];
  if (durable.lastTestXpAt && daysBetween(durable.lastTestXpAt, today) < RETEST.days) return [];
  if (cs.retestOfferAt && daysBetween(cs.retestOfferAt, today) < RETEST.days) return [];
  return areas.filter((a) => (a.up !== null && a.up >= a.placed + RETEST.gap) || (a.down !== null && a.down <= a.placed - RETEST.gap)).map((a) => a.area);
}
```

- **`up`** = max(shown level, current form level); **`down`** = the current form level (H2 §1.7, Stage B). A shown
  level below `placedTier` is normal while placed and never triggers. Until current form is built, `down` is null for
  instruments and voice, and N1L corrects over-placement.
- **Durable windows (M8):** `Progress.testsAt: Partial<Record<CourseId, string>>` (the latest complete test's
  `completedAt`) and `Progress.lastTestXpAt: Partial<Record<CourseId, string>>` (the latest `test-xp` row's day). Both
  are set by `applyResult` (beside `testsDone`, TV §4.2) and classed **`'merge'`, max per course**, so neither the
  100-row `history` trim (storage/progress.ts:897) nor a rebuild loses them. D18's writer reads `lastTestXpAt`
  (A-LT-B-2).
- **`CourseStartState.retestOfferAt?: string`** (synced settings): written when the card is shown. "Not now" needs no
  extra field.
- **The card** (Path and Today, at most one, never during a session), with the course's own verb (m12):
  - keys, guitar, bass, drums: en "Your playing in <AxisName> has moved past where the test placed you. A new test
    takes about 8 minutes." / he "הנגינה שלכם ב־<AxisName> התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־8 דקות.";
  - voice: en "Your singing in <AxisName> has moved past where the test placed you. A new test takes about 15
    minutes." / he "השירה שלכם ב־<AxisName> התקדמה מעבר למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־15 דקות."
    (VoiceLevelTest.tsx:18 says about 15 minutes);
  - down (when built): en "<AxisName> seems harder than where the test placed you. A new test can place you better." /
    he "<AxisName> נראה קשה יותר מהמקום שהמבחן שיבץ. מבחן חדש ישבץ אתכם טוב יותר.";
  - buttons: "Test now" / "Not now" · "לבחון עכשיו" / "לא עכשיו".
  The whole course test runs (every section; §3 starts each section from what is known).
- The learner can always open Find my level by hand; a test inside the window still writes its row and its
  `placedTier`, and pays no second 20 XP (D18).

## 6. The path: "Placed" steps (owner decision 3; G3)

### 6.1 Which steps (derived, not stored; m4)

A ladder step proven by the test is **placed**: `tech:<level>` when its level is in
`testedLevelIds(fam.levels, drillStart[f], techDifficulty)` (levelTest.ts:775), and `vocal:<n>` below its family's
`voiceStartNow`. They are **derived at render** from `drillStart`, as HEAD derives them (`withLadderFacts`,
Path.tsx:204; ladderFacts.ts:163–183, never persisted): `ladderFacts` writes them into the returned
**`PathFacts.placedBy: Record<StepId, string>`** (value: the render time, unused) instead of `tests`. A confirmed lower
start therefore removes the family's placed steps above it by itself. The persisted `settings.pathFacts.tests` keeps
only unit test-outs (P16, App.tsx:2898). The Ear's persisted `placedBy` is SPEC-PLACEMENT §9.5.

### 6.2 The status (fits PM §5.1)

`stepLadder(opened, stars, secured, areaAtTier, placed)` gains `placed`:

| Order | Status | When |
|---|---|---|
| 1 | closed | as PM §5.1 (3★ with `secured`, or the step's area level ≥ the step's tier); "Known from your playing" as PM §5.1 |
| 2 | **placed** | `placedBy[step]` and the step has no own take (`steps[id]` absent, `takes` 0 for its items) |
| 3 | new · learning · near | as PM §5.1 |

- **Shows** a hollow mark (the path's hollow marker style, PM §5.0) and a line with the course's verb (m12):
  - instruments: "Placed by your test · play it to confirm" / "שיבוץ מהמבחן · נגנו כדי לאשר";
  - voice: "Placed by your test · sing it to confirm" / "שיבוץ מהמבחן · שירו כדי לאשר";
  - Ear: "Placed by your test · answer it to confirm" / "שיבוץ מהמבחן · ענו כדי לאשר".
  Never a ✓, never "closed", never "done".
- **Skippable:** `nextStep` and the workout's `nextForBlock` (workout2.ts:946, which draws the next open path steps for
  segments, DA §3.6; m15) both pass over placed steps; the learner can open any of them.
- **Not closed:** the seal (PM §5.3) counts a placed step as not closed; `nearMastery` counts it as missing.
- **Confirmed by practice:** a placed step closes when its area level reaches its tier (PM §5.1's rule, through rank:
  the planner's checks at `placedTier`, DA Q17) or by its own record. Its first practice take makes it an ordinary step
  (learning / near / closed by its own takes), as a "Known from your playing" node does.
- **No XP, no stars, no badge** from `placed`.
- **checkStep** (path.ts:1080) returns `'placed'` for a ladder step in `placedBy`; "✓ from your playing test" goes.
- **The first steps (M9):** `playsPastFirstSteps` (path.ts:1066–1075) reads only `facts.steps` with own stars (own
  takes). A first-step family that is passed only through `placedBy` evidence is `'placed'`. When own takes show a
  later step, `checkStep` (path.ts:1083) keeps `'tested'` with the line "You already play past the first steps" /
  "אתם כבר מנגנים מעבר לצעדים הראשונים" (the ✓ glyph leaves the string).

## 7. What a test writes (owner decision 6; G5)

The mechanics are canonical elsewhere; this section lists what applies to each test and adds nothing to them.

| | Instrument test (SectionLevelTest) | Voice test (VoiceLevelTest) |
|---|---|---|
| A take | `applyTake(…, { test: true })` (A-PM-3 step 1): ladder fields unchanged, only `ItemState.test`; `drillEvents(…, { test: true })` (step 2); `onTake` XP 0 and `m.test` so `App.take()` books nothing (step 3); `recordDrillNow` skips stats and snapshot (step 4); ledger kind `test` (TV step 6). Drills.tsx:3358–3359 and the channel checks :3423–3424 | no `recordVocal`, no vocal ladder or `vocalPassed`; the sung item's note-shape fingerprint enters `channelSeen` (PM §3A.8); clock kind `test` |
| Counting | `TechLevelTest` owns `takes` and `clean` (TV §4.2 step 5) | **v2.1 (M11):** `onTake` increments `takes` (and `clean` on a pass); both live in `Saved` (toneturn.voiceTest.v1), so a resume keeps them. The existing `take` state stays a render key only (it also moves per section and on resume, VoiceLevelTest.tsx:131, :152) |
| The row | one row at the end: `onTestEnd(complete, { takes, clean })` from the unmount, `testResult(course, …)`, lesson `technique-test`, session `test-<course>-<c\|a>-<ts>`, course `courseOfInstrument(ds.instrument)`, `xp` 0 (TV §4.2 step 5); 0 takes, no row | **one row at `onDone`, only with `takes` ≥ 1:** `testResult('voice', takes, clean, true)`: lesson `technique-test`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), `firstTry` scaled to it, no `durationMs` (§14 A-LT-TV-1). 0 takes: no row, no `test-xp`, no placement |
| Leaving | an `a` row from the unmount (TV) | **v2.1 (m13):** the save is kept until `onDone` (`finishStrand` no longer calls `clearSaved()` before the summary, VoiceLevelTest.tsx:145); `Saved` gains `summary`, and a resume at the summary shows it again. So a left test resumes and never writes an `a` row |
| XP | one `test-xp` row, 20 XP, session `testxp-<course>-<yyyymmdd>`, only on a complete test with ≥ 1 take and no award in the last 30 days (`lastTestXpAt`, §5.3; D18) | the same, course `voice` |
| Placement | §4.5 (`placedTier`) and §5.2 (`drillStart`), only on a complete test with ≥ 1 take | the same |
| Never | practice day, streak day, session (`sessionsSince`), measured minutes, Momentum, quest, challenge, badge, Ear cold trial or readiness (B6, PM §3A.8) | the same |

- `levelTested` reads `testsDone[c]` (TV §4.2) and keeps its `drillStart` branch; a voice row also sets
  `testsDone.voice` and `testsAt.voice`.
- A test's takes are never measured takes (DA §3.2), so they never end an area's lag-0 window, never count for N1L and
  never feed a cold check.

## 8. Piano (built in 0.80)

| Section | Steps (key) |
|---|---|
| Hands | scales-1 (G) · scales-3 (D) · arpeggios-3 (F) · scales-5 harmonic minor (A) · fingers-6 Hanon 16ths (B♭) |
| Chords — jazz/both | cadences-1 (G) · voicings-2 7ths (F) · voicings-3 shells ii–V–I (B♭) · voicings-4 rootless (E♭) · voicings-9 two-hand / drop 2 (D) |
| Chords — classical | cadences-1 · cadences-2 · cadences-4 · cadences-5 |
| Comping — jazz/both | accomp-1 · voicings-6 blues shells · voicings-11 comping rhythms · accomp-3 stride · voicings-14 comping a standard |
| Comping — classical | accomp-1 Alberti · control-7 melody over Alberti · accomp-3 |
| Reading | control-11 · control-12 (sight-reading; feeds the reading skill) |
| Ear at the keys | k-ear-1 · k-ear-2 · k-ear-4 melody · k-ear-5 bass line · k-ear-6 progression |
| Jazz lines (jazz/both) | harris-1 · harris-7 · k-bebop-1 · k-bebop-4 |

Without MIDI, steps a microphone can't measure (loudness, release, pedal) are left out. In the piano course,
"find my level" opens this test from every entry point (0.79.1). (The table is the 0.80 core; §11 lists what was added.)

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
clean one) and, since v2, each voice area's `placedTier` (§4.3) and one `test` row (§7). The old 2½-minute probe is
gone. 0.85: range and microphone-delay setup before the first take, the mic asked for at Start, auto-advance after each
graded take (1.8 s pass / 2.8 s miss), progress saved (toneturn.voiceTest.v1) and resumed. "Skip this section" leaves
the section unmeasured (§4.3). The generic placement's voice domain (singing, technique, agility ratings) stays for the
Skill Map's "measure voice".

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
  (`strandTakes`); v2.1: so does a 9-step section started at its first or last step.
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
  (`withRelatedStarts`). Vibrato, range, inflections, scat and Barry Harris lines have no section yet (their areas are
  `NOT_TESTED`, §4.3).

## 12. Migration (local; no users, no notices)

1. **`drillStart`:** kept as is, every family, every instrument and voice. Nothing is lowered. `drillStartLowered`
   starts empty.
2. **`placedTier` seed** (`migratePlacedTier`, once per course and device, at the build's first start), for a course
   that is `levelTested`:
   - per family f of the course with a saved start **> 1** (stage-1 starts are v1's default for every unproved family
     and are ignored; M6), whose level is a step of its own in the current `strandsFor` / `voiceStrands` and not
     unmeasurable by §4.1 on the setup that saved it (unknown: MIDI-only and pedal families are skipped):
     `startTierOf(f, start)` (voice: `voiceStartTierOf`);
   - per ranked area: the lower median over those families, snapped (§4.3); an area with none gets no record;
   - written as `{ t, src: 'migrated', at: testsAt[course] ?? PROGRESS_EPOCH }`. By the §4.5 merge a `test` record
     beats it on every device, whatever the clocks (M7), and areas with another record keep it.
   The old saves carry no per-step record, so families stand in for sections. Accepted (no users; the owner's two
   calibration accounts are the real case, and their starts > 1 are what is read).
3. **Path facts:** nothing moves. Ladder "tested" facts were derived at render from `drillStart` (§6.1) and are
   `placedBy` from this build on; the persisted `settings.pathFacts.tests` holds only unit test-outs and stays.
4. **Old rows:** `tech-<ts>` and legacy `technique-test` rows are read by TV's legacy rule (`testsDone`); none is
   rewritten. `testsAt` and `lastTestXpAt` are filled by `applyResult` on the rebuild from the server rows (legacy
   test rows count as complete). Ladder state, events and XP written by old test takes after `PROGRESS_CUTOFF` stay.
5. **`CourseStartState.retestOfferAt`:** absent = never shown.

## 13. Guard tests (fixtures)

| Fixture | Asserts |
|---|---|
| `lt-first-test-default-start` | no measured fact and report new / bit / none: start step 1 (n ≥ 4) or 0 (n < 4); a `placedTier` with src `self` or `seed` changes nothing |
| `lt-prior-one-tier-below` | each measured source alone (shown level, `placedTier` src test / n1l / migrated, `drillStart` > 1) gives `sectionStart` = the hardest step with tier ≤ known − 1 (ties: lowest index), else the lowest-tier step; report "well" only without measured facts; facts read once at Start |
| `lt-prior-out-of-order-section` | on piano `comp`'s tier list (1,4,3,5,8,2,6,3,8,2,4,4,3,3,2,4), known T2 starts at a T1 step and known T4 at a T3 step, never higher than known − 1 |
| `lt-start-rule-every-section` | for every section of every instrument, voice and setup, and every known 0–8: the chosen step's tier ≤ known − 1, or it is a lowest-tier step when none is; run on `contentTierOf` once SM phase 2a lands (the tests/levelTestPaths proxy until then) |
| `lt-prior-every-step-reachable` | drives `startState(n, start)` / `recordTake` / `advance` (not a hand-passed budget): for n = 2…16 and every start 0…n − 1, every step is offered and every result is reachable; n = 9 from 0 and from 8 have 5 takes |
| `lt-state-start-and-log` | `startState` sets `start`; `recordTake` appends to `log`; an old voice save without them resumes with v1's default and `lo` / `edge` |
| `lt-placed-tier-median` | measured sections T2, T4, T5 → T4; T2, T4 → T2; a step "almost" (never clean) at T3 → 2; a measured section with nothing proven → 0; all measured sections 0 → 0 |
| `lt-placed-tier-from-log` | a clean T8 at step 4 and a clean T6 at step 6 → T8 for that section |
| `lt-placed-tier-two-area-section` | piano `comp`: area B's clean steps below `lo` count for B; `lo` in area A does not leak into B |
| `lt-placed-tier-own-rung-of-placed-family` | drums `d-count-3` and `d-form-2` played clean count for their areas although other rungs place those families |
| `lt-mic-retest-keeps-touch` | a MIDI-earned Touch `placedTier` survives a microphone re-test (Touch `NOT_TESTED`); pedal by mic likewise |
| `lt-skipped-section-not-tested` | a voice "Skip this section" (0 takes) leaves its area unchanged; never lowered |
| `lt-placed-tier-not-tested-area` | an area no step measured keeps its record and `src`; absent stays absent |
| `lt-placed-tier-snaps-to-content` | a median on an empty tier snaps down (to the lowest non-empty tier when none is below) |
| `lt-placed-tier-merge` | test beats migrated and seed whatever `at`; same class: later `at`; a test write keeps the other areas' records |
| `lt-channel-checks-count` | the by-ear and at-sight checks enter the runs as one-step sections at their generated level's tier |
| `lt-abandoned-writes-no-placement` | an `a` test (header back, Today tab) writes no `placedTier`, no `drillStart`, no `test-xp` |
| `lt-retest-keeps-higher-start` | measured family prev 7, next 4, no confirmation → 7; next 9 → 9 |
| `lt-retest-confirmed-lower-start` | "Use the test's" for an area → its measured families take the lower starts; the placed steps above follow (derived); closed steps unchanged |
| `lt-retest-untested-family-kept` | a jazz family with `noJazz`, an add-on family hidden by the setup, a skipped section's family: no row, start kept |
| `lt-confirm-rows-per-area` | the summary shows at most one confirm row per area and fits one phone screen |
| `lt-drillstart-sync-max` | a stale device's `drillStart` never lowers a kept start; an accepted lower survives a stale copy; a later test raises over it |
| `lt-retest-never-lowers-level` | a lower re-test: shown level, `rankHW`, `stageAFrozen`, closed steps, ✓ unchanged; `placedTier` lowered; no level-up, no badge |
| `lt-retest-offer-gap` | up ≥ placed + 2 → offered; + 1 → not; shown level below placed → not; `down` null until current form exists |
| `lt-retest-offer-30-days` | `testsAt` 10 days ago → none; `lastTestXpAt` 10 days ago → none; card shown 10 days ago → none; 31 days → offered; snooze respected; `offerDue` unchanged |
| `lt-retest-window-past-100-rows` | a test and its award followed by 120 rows within 30 days: no card and no second award |
| `lt-retest-offer-untestable-area` | voice vibrato / range / scat, Touch on a mic-only setup, an area with only a `self` or `seed` record: never offered |
| `lt-placed-step-status` | `placedBy` step: hollow, the course's line, skipped by `nextStep` and `nextForBlock`, not closed for the seal, closed when its area level ≥ its tier, ordinary after one take, no XP or stars |
| `lt-first-steps-placed-not-ticked` | first-step families passed only through `placedBy` → `'placed'`; with own takes past them → `'tested'` and the line without a ✓ |
| `lt-copy-verbs-and-zero` | play / sing / answer per course on the card and the step line; voice card "about 15 minutes"; `placedLabel(0)` "Placed: First steps" |
| `lt-takes-test-only` | piano, guitar, bass, drums test of 20 takes: `ItemState` ladder fields unchanged, only `.test`; events flagged; XP 0 from takes; no practice day, session, minutes, Momentum, quest, badge (with SPEC-BADGES B6 (b1)–(b3)) |
| `lt-voice-test-row` | a finished voice test with takes: one row `technique-test` / `test-voice-c-<ts>`, `xp` 0, `total` = min(takes, 50), `testsDone.voice`, `testsAt.voice`; one `test-xp` 20 XP row (none again inside 30 days); no `recordVocal` |
| `lt-voice-zero-takes-no-row` | every section skipped, then Done: no row, no `test-xp`, no `placedTier`, no `drillStart` change |
| `lt-voice-take-counter-resume` | 5 takes, leave, resume, 3 takes: `takes` = 8; leaving at the summary and resuming shows the summary; no `a` row |
| `lt-test-course-from-instrument` | a piano test while the active course is Ear writes `test-keys-…`, `testxp-keys-…`, `testsAt.keys` and `placedTier` in `ax:keys:store` (with TV `tv-test-course-from-instrument`) |
| `lt-migrate-placed-tier` | old `drillStart` → the §12 seed per area from starts > 1 only; a T5 learner whose other families sit at 1 seeds T5, not 0; `src: 'migrated'`; no `drillStart` change |
| `lt-migrate-never-overwrites-test` | device A finishes a test Monday; device B first starts the build Tuesday before A's row arrives and seeds `migrated`; after sync both hold A's `test` record |

Existing: tests/levelTestPaths, tests/levelTestCoverage (every family placed, every radar axis measured) stay.

## 14. Amendments other specs must carry (not edited here)

- **A-LT-TV-1 (SPEC-TEACHER-VIEW §4.2 step 5):** the voice level test writes one row (§7): `testResult('voice', takes,
  clean, true)` at VoiceLevelTest's `onDone`, only with `takes` ≥ 1: lesson `technique-test`, session
  `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), no `durationMs`; it sets `testsDone.voice`; the
  `drillStart` branch of `levelTested` stays for legacy. Replaces "The voice level test writes no row". Fixtures
  `tv-voice-test-row` (= `lt-voice-test-row`) and `lt-voice-zero-takes-no-row`.
- **A-LT-TV-2 (SPEC-TEACHER-VIEW §4.2, `PROGRESS_FIELD_CLASS`):** `testsAt` and `lastTestXpAt`
  (`Partial<Record<CourseId, string>>`), set by `applyResult` (a complete `test` row: `testsAt[c]` = max(…,
  `completedAt`); a `test-xp` row: `lastTestXpAt[c]` = max(…, its day)), class `'merge'`, max per course. Fixture
  `lt-retest-window-past-100-rows`.
- **A-LT-B-1 (SPEC-BADGES D8, §2.4's "Level test" row, §3.5 B6 (d), A-PM-3 step 5):** "The voice test writes no row" →
  "one `test` row when it has takes (SPEC-LEVEL-TEST §7)"; B6 (d) asserts one `test` row and its `test-xp` (and none at
  0 takes), and still no badge.
- **A-LT-B-2 (SPEC-BADGES D18):** "The 30-day window is read from synced rows: the writer pays only when `p.history`
  holds no row whose session starts with `testxp-<course>-` …" → "The 30-day window is read from the durable
  `lastTestXpAt[course]` (SPEC-LEVEL-TEST §5.3, TV A-LT-TV-2), which survives the 100-row `history` trim; the
  deterministic session id still makes a same-day retry or a second device on the same day idempotent." Also: "only a
  complete test with ≥ 1 take pays" (a voice test with 0 takes pays nothing). Fixture `badges-test-xp-award` gains the
  past-100-rows case.
- **A-LT-H2-1 (SPEC-HOLISTIC-2):**
  - §1.3 "Entry falls only through the placedTier over-placement correction" → "…or a lower re-test result
    (SPEC-LEVEL-TEST §5.1; SPEC-PLACEMENT §9.4)";
  - §1.7's summary (H2:310) "falling only through the placedTier correction" → "…the placedTier correction or a lower
    re-test";
  - §1.7a (H2:358) "the tier-wide entry ceiling (§1.3) never falls (except through the placement correction)" →
    "…(except through the placement correction or a lower re-test)";
  - a level-test write of `placedTier` restarts the area's N1L and tempo-correction counts ("since the last drop"),
    and a lowering by a re-test counts as "a `placedTier` drop" for the no-easier-session exemption (H2:361).
- **A-LT-SM-1 (SPEC-SKILL-MAP §4.8):** `ax:<course>:store`'s `placedTier` `{epoch, values}` (merge: the latest epoch's
  values) becomes the per-area record `{ t, src, at }` with the §4.5 merge (source class, then `at`).
- **A-LT-SM-2 (SPEC-SKILL-MAP §8.4):** "**Placement per axis:** … `placedTier(axis)` = the highest t with ≥ 2 distinct
  proven exercises at tiers ≥ t; one proven exercise alone places nothing …" → "**Placement per axis:**
  SPEC-LEVEL-TEST §4 is canonical (measured steps, the per-section proven tier, the lower median over sections).
  Repertoire rungs place nothing. SM's ≥ 2-exercise rules apply to practice evidence (rank), not to test placement.
  SM-LT-1 checks headers only; placement is checked by the `lt-placed-tier-*` fixtures."
- **PM:** docs/RELAY-LEVEL-TEST-TO-PM.md (§6.16 cites SPEC-LEVEL-TEST §4.5, not SM §8.4).

## 15. Open questions

- **Q1 Self-report.** v2.1 uses only "well" (T2) as a prior; "new" and "bit" keep v1's default (coordinator: restore
  the default). Recommendation: keep.
- **Q2 A measured section with nothing proven** counts 0 in the area's median; a section with no take counts nothing.
  Recommendation: keep (a miss is evidence; a skip is not).
- **Q3 Sections out of tier order.** The search climbs by index, so in a section like piano `comp` a clean take can
  jump to an easier step. The result is now read by tier (§4.2), so placement is right, but the search spends takes
  less well. Recommendation: once `contentTierOf` lands (SM phase 2a), sort each section's rungs by tier in
  `strandsFor` (stable by today's order) and add `lt-sections-tier-monotone` as a blocking guard then.
