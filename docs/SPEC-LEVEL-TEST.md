# SPEC — the playing level test (v2, 2026-11-30; first built 0.80, owner 2026-11-13)

**Status.** v2. **This spec is the canonical home of the instrument and voice level-test rules** (piano, guitar, bass,
drums, voice): the search, the start point, the result (`drillStart` and `placedTier`), re-tests, the path's "Placed"
status and the migration. **The Ear level test (Find my level) is canonical in SPEC-PLACEMENT** (its §9). The shared
data layer stays where it is and is only pointed to: SPEC-TEACHER-VIEW §4.2 (the `test` kind, test ids, `onTestEnd`,
`testsDone`), SPEC-BADGES §10 A-PM-3 steps 1–4b (test-flagged takes) and D18 (the 20 XP `test-xp` row).
Spec only: no code changed, nothing committed.

Read with: docs/ANALYSIS-LEVEL-TEST-2026-11-30.md (gaps G1–G5), SPEC-PROGRESS-MODEL (PM) §2.2, §2.8, §3A.8, §5.1, §6.15–6.16,
§10.1; SPEC-HOLISTIC-2 (H2) §1.2–1.3; SPEC-SKILL-MAP (SM) §3, §4.1, §4.8; SPEC-DAILY-ALLOCATION (DA) §3.2, §3.6, §5.3.

### Changelog

| Version | Change |
|---|---|
| v1 (0.80–0.146.3) | Sections, one take per step, a miss moves on, every family gets a start; coverage of every family (2026-11-19); every step reachable (0.146.3). |
| **v2 (2026-11-30)** | Owner decisions of 2026-11-30 (all approved): §3 start one step below what the app knows (prior); §4 `placedTier` per area from the sections (G1); §5 re-tests: higher `drillStart` kept unless the learner confirms, offer at a 2-tier gap at most once per 30 days, replacing the never-again rule (G4); §6 the path's "Placed" step status (G3); §7 takes write only test-flagged data, one `test` row per test (voice too), one 20 XP `test-xp` row (G5; old rule 5 removed); §12 migration; §13 guard tests; §14 amendments other specs must carry; §15 open questions. Sections renumbered (piano §8 … coverage §11). Rules 1–3, 6, 7 and the brief before each task unchanged. |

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
   never more. A section has at most `strandTakes(n, start)` takes (§3.3; usually 2–3). "Too hard — next" counts as a miss.
4. **Two results, kept apart** (*promotion, not full bars*):
   - **`drillStart`** per family: where that family's practice starts (the level after the hardest step beaten; a step
     played "almost" twice places one level below it). Anything not proved starts at 1. Unchanged from v1.
   - **`placedTier`** per area (Level 0–8): where the area's practice enters (§4). It is never a level reached: the
     area's shown level, rank and the path's ✓ come only from practice (PM §2.2, H2 §1.3).
5. **Takes are test takes, not practice** (replaces v1's "every take counts … XP and item ladders"; G5). They write only
   test-flagged data (§7): no ladder field, no per-take XP, no practice day, session, minutes, streak, Momentum, quest
   or badge. The test pays one fixed 20 XP when it is finished (D18).
6. **Timing cue** on every take: count-in, click and the now-column, as in all timed drills.
7. **Repeat starts at once.** A retry or "almost" take starts its count-in without a second Play press.
8. **The brief before each task** (owner 2026-11-24): a new section or kind of step opens with a short brief, and its
   count-in waits for Ready (`useBriefGate`, taskBrief.ts). Unchanged.

## 3. Where a section starts (owner decision 1)

### 3.1 What the app knows

For each section `x` of the test, `knownTierOf(x, facts)` returns a tier (0–8) or null:

```ts
// facts: per area of the course: shown level (PM §2.2 areaLevels().level), placedTier (SM §4.8 ax:<course>:store);
//        per family: the saved drillStart; the course's self-report (CourseStartState.report).
function knownTierOf(x: Strand, facts: KnownFacts): number | null {
  const areas = new Set(x.rungs.map((r) => axisOfFamily(familyOfLevel(r.level))));   // SM §3 primary axis
  const fams = new Set(x.rungs.map((r) => familyOfLevel(r.level)));
  const measured = [
    ...[...areas].map((a) => facts.level[a]),          // shown level; null when the area has no level
    ...[...areas].map((a) => facts.placedTier[a]),     // the earlier test or self-report
    ...[...fams].map((f) => startTierOf(f, facts.drillStart[f])),
  ].filter((t): t is number => t !== null && t !== undefined);
  if (measured.length) return Math.max(...measured);
  return facts.report ? SELF_REPORT_TIER[facts.report] : null;  // self-report only when nothing else is known
}
// The tier of the hardest level a saved start proves (start N proves level N − 1); null for start ≤ 1 or none.
const startTierOf = (f: FamilyId, start?: number) => (start && start > 1 ? contentTierOf(levelIdOf(f, start - 1)) : null);
export const SELF_REPORT_TIER: Record<SelfReport, number> = { new: 0, bit: 1, well: 2 };   // §14 Q1
```

- `contentTierOf` is SM §4.1 (one function; a level without a tier fails SM-MAP-3). Voice uses the voice entry of the
  same function (the vocal level's audited tier, cap T7).
- `self-report` (`'new' | 'bit' | 'well'`, courseStart.ts:13) is a prior only when no measured fact exists.

### 3.2 The start step

```ts
// rungTier(r) = contentTierOf(r.level, r.spec) (instrument) or the vocal level's tier (voice).
function sectionStart(x: Strand, known: number | null): number {
  const n = x.rungs.length;
  if (known === null) return n >= 4 ? 1 : 0;                       // first test, no data: v1's start, unchanged
  let k = -1;                                                      // the hardest step at or below what is known
  x.rungs.forEach((r, i) => { if (rungTier(r) <= known) k = i; });
  return Math.max(0, Math.min(n - 2, k - 1));                     // one step below it, never the top step
}
```

- `SectionLevelTest` passes it as the `prior` of `startState(n, prior)` (levelTest.ts:712, which already takes one; no
  caller passes it on HEAD), at the first section (`useState` init, Drills.tsx:3268) and at every next section
  (`finishStrand`, Drills.tsx:3333). VoiceLevelTest does the same through `voiceStartState(strand, prior)`
  (voiceLevelTest.ts:87 gains the argument).
- **The facts are read once, at Start** (a snapshot), so a test never moves its own start points.
- "One step" is one step of the section's ladder, not one tier: sections differ in how many tiers a step spans.

### 3.3 The take budget with a prior

`strandTakes(n)` becomes `strandTakes(n, start)`:

```ts
export const strandTakes = (n: number, start = n >= 4 ? 1 : 0): number => (n >= 10 || n - start >= 9 ? STRAND_TAKES + 1 : STRAND_TAKES);
```

Checked by enumeration (every verdict path, clean / almost / not, for n = 2…16 and every start 0…n − 2): with v1's
budget every step is offered and every result is reachable except **n = 9 from step 0**, whose top step needs a fifth
take. The new rule gives exactly that case 5 takes; everything else is unchanged. `nextStep`'s climb rule is unchanged.

## 4. The result: `drillStart` and `placedTier` (owner decision 2; G1)

### 4.1 Per family: `drillStart` (unchanged)

`strandPlaces` → `finishPlaces` → `testStart` (levelTest.ts:751–821) as in v1, voice through `voiceStrandStart`,
`withFirstSteps` and `withRelatedStarts`. It stays the per-family starting stage. How it is saved changes (§5.2).

### 4.2 Per section: the proven tier

```ts
// null: the section proved nothing. Only rungs whose own family is measured count (§4.4).
function sectionTier(x: Strand, s: StrandState, inferred: Set<FamilyId>): number | null {
  const own = (i: number) => !inferred.has(familyOfLevel(x.rungs[i].level));
  let t: number | null = null;
  if (s.lo >= 0 && own(s.lo)) t = rungTier(x.rungs[s.lo]);                                   // hardest clean step
  if (s.edge !== null && s.edge > s.lo && own(s.edge)) t = Math.max(t ?? 0, rungTier(x.rungs[s.edge]) - 1); // "almost" counts one tier lower
  return t;
}
```

- A section whose hardest clean step is a rung of an inferred family falls back to the next lower clean evidence it has
  (in practice: null, since `lo` is one index).
- A step played "almost" once and then clean is a clean step (the retry is the step's take).

### 4.3 Per area: `placedTier`

```ts
function areaPlacedTier(course: CourseId, area: AxisId, runs: { x: Strand; s: StrandState }[], inferred: Set<FamilyId>): number {
  const tiers = runs
    .filter((r) => r.x.rungs.some((g) => axisOfFamily(familyOfLevel(g.level)) === area))   // sections that test the area
    .map((r) => sectionTier(onlyArea(r.x, area), r.s, inferred) ?? 0);                     // a section with nothing proven counts 0
  if (!tiers.length) return NOT_TESTED;                                                    // the area keeps its old value
  tiers.sort((a, b) => a - b);
  const med = tiers[Math.floor((tiers.length - 1) / 2)];                                   // median, rounded down (lower middle)
  return snapToContent(course, area, med);                                                 // H2 §1.3: the nearest non-empty tier at or below
}
```

- `onlyArea(x, area)` keeps the section's rungs whose family's primary axis (SM §3) is `area`; a section spanning two
  areas counts once for each, with its own rungs.
- **Nothing proven gives Level 0:** every section of the area at 0 gives 0, snapped to the lowest non-empty tier.
- **An area no section tests** (no rung of it; e.g. a voice area with no section yet: vibrato, range, scat) is
  `NOT_TESTED`: the test leaves its `placedTier` as it was (a first test: absent, which reads as H2's initial T0).
- The two channel checks at the end (by ear, at sight; Drills.tsx:3267–3279) are sections of one step for their
  areas (By ear, Sight-reading): they count in the median like any section.
- **Technique** (a composite area, PM §2.2) takes the median over all its sections like any area.
- **Voice:** each voice section is one family; its area is the family's primary axis (SM §3.5). The tier is the vocal
  level's content tier (H2 §1.2: the item level; cents and timing are sub-bands, not tiers). Top T7.

### 4.4 Inferred families never raise it

`inferred` (the set passed above) holds every family whose start was not measured by its own step:
- `finishPlaces().inferred` (touch families without a touch section; by microphone the pedal families and control above
  `MIC_TOUCH_PROVES`);
- every family a rung places through `Rung.places` other than the rung level's own family ("placed by a step that
  asks the same skill", §11), and the piano first steps (k-first) placed by the hands steps;
- voice: families started by `withRelatedStarts` (harmony singing from the ear section) and the first steps
  (`firstStepsStart`).

Inferred families still get their `drillStart` (v1, shown "inferred" on the summary); they only never enter §4.2.

### 4.5 Where it is written

At Done on the summary (`complete`, TV §4.2 step 5), one write per course:
`placedTier: { epoch: <now ISO>, values: { ...prev.values, ...tested }, src: { [area]: 'test' } }` in
`ax:<course>:store` (SM §4.8; merge: the latest epoch's values). `src` is new (§13, A-LT-SM-1): `'test' | 'self' |
'seed' | 'n1l' | 'migrated'`. PM §2.10's `AreaRec.p` mirrors it for the server.

- **A change of `placedTier` is never a level-up** (PM §2.8) and never awards a badge.
- It sets entry only (H2 §1.3: entry = max(`placedTier`, `rankHW`) + 1, the +2 cap) and DA's placed current unit
  (its placed section, lag 0 until the first measured take; test takes are never measured takes, DA §3.2).
- The summary shows each area as "<AxisName> · Placed: Level N" (PM §6.16, `placedLabel`) above the family lines.

## 5. Re-tests (owner decisions 4 and 5; G4)

### 5.1 What a re-test may change

| Value | A higher result | A lower result |
|---|---|---|
| `placedTier` (per area) | raised | **lowered** (the only value a lower result may lower) |
| `drillStart` (per family) | raised | **kept** unless the learner confirms the lower start (§5.2) |
| shown level, `rankHW`, `stageAFrozen`, Stage A records, closed steps, ✓ | never touched | never touched |
| "Placed" steps (§6) | added | kept, except for a family whose lower start was confirmed (§5.2) |

A lowered `placedTier` lowers entry (H2 §1.3 says entry falls only through N1L; amended, §13 A-LT-H2-1). Items already
in the rotation stay, and manual choice is never limited.

### 5.2 Keeping the higher start

```ts
// prev: settings.drillStart; next: the test's testStart(); lower: families whose lower start the learner confirmed.
export function mergeStarts(prev: Starts, next: Starts, lower: FamilyId[] = []): Starts {
  const out = { ...prev };
  for (const [f, v] of Object.entries(next) as [FamilyId, number][]) out[f] = lower.includes(f) ? v : Math.max(prev[f] ?? 1, v);
  return out;
}
```

- Drills.tsx:703 (`onSettings({ drillStart: { ...settings.drillStart, ...start } })`, which overwrites) becomes
  `mergeStarts(settings.drillStart ?? {}, start, confirmedLower)`; Vocal.tsx:450 the same for `v-*`.
- **The summary asks, defaulting to keep.** For each family where `next < prev` (measured families only; inferred
  ones are always kept), one row with a two-way choice, "Keep" preselected:
  - en: "{family}: keep Stage {a}? This test placed it at Stage {b}." · buttons "Keep" / "Start at Stage {b}"
  - he: "{family}: להשאיר בשלב {a}? המבחן הזה שיבץ אותו בשלב {b}." · "להשאיר" / "להתחיל בשלב {b}"
  - Stage words come from `stageLabel` (PM §2.5; a family start is a position in material). Done applies the choices;
    rows left alone keep the higher start.
- A confirmed lower start removes that family's `placedBy` entries above the new start (§6.1); its closed steps stay.

### 5.3 When a re-test is offered (replaces "never again")

`offerDue` (courseStart.ts:219) keeps the **first** offer as is (after the taste, report and session rules). Its
`tested` argument no longer means "never again": a tested course goes to `retestDue`.

```ts
export const RETEST = { gap: 2, days: 30 } as const;
// areas: the course's counted areas (PM §2.3) with placedTier and practiceTier.
export function retestDue(cs: CourseStartState | undefined, areas: { area: AxisId; placed: number | null; practice: number | null; down: boolean }[], lastCompleteTestAt: string | null, today: string): AxisId[] {
  if (!cs || (cs.offerSnoozeUntil && cs.offerSnoozeUntil >= today)) return [];
  if (lastCompleteTestAt && daysBetween(lastCompleteTestAt, today) < RETEST.days) return [];   // D18's window
  if (cs.retestOfferAt && daysBetween(cs.retestOfferAt, today) < RETEST.days) return [];       // at most once per 30 days
  return areas.filter((a) => a.placed !== null && a.practice !== null && Math.abs(a.practice - a.placed) >= RETEST.gap).map((a) => a.area);
}
```

- **`practiceTier(area)`** (instruments and voice): upward, max(shown level, current form level); downward, the
  current form level only (H2 §1.7, Stage B; a shown level below `placedTier` is normal while placed and never
  triggers). While current form is not built, only the upward trigger exists and N1L corrects over-placement.
- **`lastCompleteTestAt`**: the latest `completedAt` of a `p.history` row with `testOf(sessionId)` = this course and
  `complete`, else of a `testxp-<course>-` row (synced rows, as D18 reads them).
- **`CourseStartState.retestOfferAt?: string`** (new, synced settings): written when the card is shown. "Not now"
  needs no extra field: the card is not shown again for 30 days.
- **The card** (Path and Today, at most one, never during a session): en "Your playing in <AxisName> has moved past
  where the test placed you. A new test takes about 8 minutes." (down: "<AxisName> seems harder than where the test
  placed you. A new test can place you better.") · "Test now" / "Not now". he: "הנגינה שלכם ב־<AxisName> התקדמה מעבר
  למקום שהמבחן שיבץ אתכם. מבחן חדש לוקח כ־8 דקות." (down: "<AxisName> נראה קשה יותר מהמקום שהמבחן שיבץ. מבחן חדש
  ישבץ אתכם טוב יותר.") · "לבחון עכשיו" / "לא עכשיו". The whole course test runs (every section; §3 starts each
  section from what is known).
- The learner can always open Find my level by hand; a test inside the window still writes its row and its
  `placedTier`, and pays no second 20 XP (D18).

## 6. The path: "Placed" steps (owner decision 3; G3)

### 6.1 Which steps

A step proven by the test is **placed**: a technique step `tech:<level>` whose level is in
`testedLevelIds(fam.levels, drillStart[f], techDifficulty)` (levelTest.ts:775), and a voice step `vocal:<n>` below its
family's start (`voiceStartNow`). `ladderFacts` (ladderFacts.ts:163–183) writes these into a new
**`PathFacts.placedBy: Record<StepId, string>`** (the test's time) instead of `PathFacts.tests`. `tests` keeps only unit
test-outs (P16) and the Ear unit tests. Merge across courses as `tests` does (courses.ts:264).

### 6.2 The status (fits PM §5.1)

`stepLadder(opened, stars, secured, areaAtTier, placed)` gains `placed`:

| Order | Status | When |
|---|---|---|
| 1 | closed | as PM §5.1 (3★ with `secured`, or the step's area level ≥ the step's tier); "Known from your playing" as PM §5.1 |
| 2 | **placed** | `placedBy[step]` and the step has no own take (`steps[id]` absent, `takes` 0 for its items) |
| 3 | new · learning · near | as PM §5.1 |

- **Shows** a hollow mark (the path's hollow marker style, PM §5.0) and the line "Placed by your test · play it to
  confirm" / "שיבוץ מהמבחן · נגנו כדי לאשר". Never a ✓, never "closed", never "done".
- **Skippable:** `nextStep` passes over placed steps (the next step is the first that is neither closed nor placed),
  and the learner can open any of them.
- **Not closed:** the seal (PM §5.3) counts a placed step as not closed; `nearMastery` counts it as missing.
- **Confirmed by practice:** a placed step closes when its area level reaches its tier (PM §5.1's own rule, through
  rank: the planner's checks at `placedTier`, DA Q17) or by its own record. Its first practice take makes it an
  ordinary step (learning / near / closed by its own takes), as a "Known from your playing" node does.
- **No XP, no stars, no badge** from `placed`.
- **checkStep** (path.ts:1080) returns `'placed'` for a ladder step in `placedBy` instead of `'tested'` with
  "✓ from your playing test"; that string goes. `playsPastFirstSteps` (path.ts:1070) reads `placedBy` where it read
  `tests` for ladder ids.

## 7. What a test writes (owner decision 6; G5)

The mechanics are canonical elsewhere; this section lists what applies to each test and adds nothing to them.

| | Instrument test (SectionLevelTest) | Voice test (VoiceLevelTest) |
|---|---|---|
| A take | `applyTake(…, { test: true })` (A-PM-3 step 1): ladder fields unchanged, only `ItemState.test`; `drillEvents(…, { test: true })` (step 2); `onTake` XP 0 and `m.test` so `App.take()` books nothing (step 3); `recordDrillNow` skips stats and snapshot (step 4); ledger kind `test` (TV step 6). Drills.tsx:3358–3359 and the channel checks :3423–3424 | no `recordVocal`, no vocal ladder or `vocalPassed`; the sung item's note-shape fingerprint enters `channelSeen` (PM §3A.8); clock kind `test` |
| The row | one row at the end: `onTestEnd(complete, { takes, clean })` from the unmount, `testResult(course, …)`, lesson `technique-test`, session `test-<course>-<c\|a>-<ts>`, course `courseOfInstrument(ds.instrument)`, `xp` 0 (TV §4.2 step 5) | **one row at `onDone`:** lesson `technique-test`, session `testSessionId('voice', true)`, `xp` 0, `total` = min(takes, 50), no `durationMs`. A left test resumes (toneturn.voiceTest.v1), so it never writes an `a` row (§13, A-LT-TV-1) |
| XP | one `test-xp` row, 20 XP, session `testxp-<course>-<yyyymmdd>`, only on a complete test and only with no such row in the last 30 days (D18) | the same, course `voice` |
| Placement | §4.5 (`placedTier`) and §5.2 (`drillStart`), only on a complete test | the same |
| Never | practice day, streak day, session (`sessionsSince`), measured minutes, Momentum, quest, challenge, badge, Ear cold trial or readiness (B6, PM §3A.8) | the same |

- `levelTested` reads `testsDone[c]` (TV §4.2) and keeps its `drillStart` branch; a voice row also sets
  `testsDone.voice`.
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
clean one) and, since v2, each voice area's `placedTier` (§4.3) and one `test` row (§7). The old 2½-minute probe is
gone. 0.85: range and microphone-delay setup before the first take, the mic asked for at Start, auto-advance after each
graded take (1.8 s pass / 2.8 s miss), progress saved (toneturn.voiceTest.v1) and resumed. The generic placement's
voice domain (singing, technique, agility ratings) stays for the Skill Map's "measure voice".

## 11. Everything the course covers (2026-11-19)

Owner: "the level test must check everything the course covers" (he saw radar axes it never tested). Every family a
course's path teaches is now placed by some step — measured by a step of its own, or placed by a step that asks the
same skill at that level — and every radar axis has a measured section (tests/levelTestCoverage.test.ts). Families
placed by another family's step are inferred for §4.4.

- **Search:** a long section climbs further on a clean take (`jumpOf`: two steps, or ⌈(n−2)/3⌉), so its top step is
  reachable within the four takes (before, steps past the 8th of a section were never offered).
- **Every step reachable (0.146.3; v2 §3.3):** the climb is budgeted by the takes left (`nextStep`: at least two steps
  up, at least to n − 2^(left−1), at most lo + 2^(left−1)), so every step is offered on some verdict path and every
  tier a section covers can be the result (tests/levelTestPaths). From the second step four takes reach at most nine
  steps, so a section of 10+ steps gets a fifth take (`strandTakes`); only a deep clean climb uses it. v2: a 9-step
  section started at its first step (a prior, §3) gets the fifth take too.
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

1. **`drillStart`:** kept as is, every family, every instrument and voice. Nothing is lowered.
2. **`placedTier` seed** (`migratePlacedTier`, once per course, at the build's first start): for a course that is
   `levelTested` and has no `src: 'test'` entry in `ax:<course>:store`:
   - per family f of the course with a `drillStart` entry and not in the always-inferred lists (`TOUCH_FAMILIES`,
     `MIC_BLIND_FAMILIES`, k-first, the voice related and first-step families): `startTierOf(f, start) ?? 0`;
   - per area: the median, rounded down, over its families present, snapped (§4.3); `src: 'migrated'`;
   - an area with a self-report value keeps the higher of the two.
   The old saves carry no per-section record, so families stand in for sections. Accepted (no users).
3. **Path facts:** every `tech:*` and `vocal:*` key of `PathFacts.tests` whose level `testedLevelIds` / the voice start
   proves moves to `placedBy` (same time). These prefixes have one writer on HEAD, `ladderFacts` from `drillStart`.
   Unit test-out keys (topic step ids, App.tsx:2898) stay in `tests`. A moved step with its own stars keeps them and
   shows by them (§6.2). This turns "✓ from your playing test" into "Placed"; with no users there is no notice.
4. **Old rows:** `tech-<ts>` and legacy `technique-test` rows are read by TV's legacy rule (`testsDone`); none is
   rewritten. Ladder state, events and XP written by old test takes after `PROGRESS_CUTOFF` stay (no users).
5. **`CourseStartState.retestOfferAt`:** absent = never shown.

## 13. Guard tests (fixtures)

| Fixture | Asserts |
|---|---|
| `lt-first-test-default-start` | no facts, no report: start step 1 (n ≥ 4) or 0 (n < 4), for every section of every instrument and voice |
| `lt-prior-one-step-below` | known tier from each source alone (shown level, `placedTier`, `drillStart`, self-report) → `sectionStart` = index of the hardest rung ≤ known − 1, clamped to 0…n − 2; self-report ignored when a measured fact exists; facts read once at Start |
| `lt-prior-every-step-reachable` | for n = 2…16 and every start 0…n − 2 (and v1's default): every step is offered and every result (−1…n − 1 and each edge) is reachable on some verdict path within `strandTakes(n, start)`; n = 9 from 0 has 5 takes. Extends tests/levelTestPaths |
| `lt-placed-tier-median` | sections T2, T4, T5 → T4; T2, T4 → T2; T3 almost (clean T2) → max(T2, T3 − 1) = T2; nothing proven → 0; a two-area section counts in both by its own rungs |
| `lt-placed-tier-inferred-never-raises` | touch inferred, pedal by mic, `Rung.places` of another family, k-first, voice `withRelatedStarts` and first steps: adding a high inferred family changes no `placedTier` |
| `lt-placed-tier-snaps-to-content` | a median on an empty tier snaps down (to the lowest non-empty tier when none is below) |
| `lt-placed-tier-not-tested-area` | an area no section tests keeps its old `placedTier` |
| `lt-abandoned-writes-no-placement` | an `a` test (header back, Today tab) writes no `placedTier`, no `drillStart`, no `test-xp` |
| `lt-retest-keeps-higher-start` | prev 7, next 4, no confirmation → 7; next 9 → 9 |
| `lt-retest-confirmed-lower-start` | "Start at Stage 4" → 4, and that family's `placedBy` above 4 is removed; closed steps unchanged |
| `lt-retest-never-lowers-level` | a lower re-test: shown level, `rankHW`, `stageAFrozen`, closed steps, ✓ unchanged; `placedTier` lowered; no level-up, no badge |
| `lt-retest-offer-gap` | practice ≥ placed + 2 → offered; + 1 → not; current form ≤ placed − 2 → offered; shown level below placed → not |
| `lt-retest-offer-30-days` | complete test 10 days ago → none; card shown 10 days ago → none; 31 days → offered; snooze respected; first offer path (`offerDue`) unchanged |
| `lt-placed-step-status` | `placedBy` step: hollow, line shown, skipped by `nextStep`, not closed for the seal, closed when its area level ≥ its tier, ordinary after one take, no XP or stars |
| `lt-takes-test-only` | piano, guitar, bass, drums test of 20 takes: `ItemState` ladder fields unchanged, only `.test`; events flagged; XP 0 from takes; no practice day, session, minutes, Momentum, quest, badge (with SPEC-BADGES B6 (b1)–(b3)) |
| `lt-voice-test-row` | a finished voice test: one row `technique-test` / `test-voice-c-<ts>` with `xp` 0, `testsDone.voice`; one `test-xp` 20 XP row (and none again inside 30 days); no `recordVocal`; leaving and resuming writes no `a` row |
| `lt-test-course-from-instrument` | a piano test while the active course is Ear writes `test-keys-…` and `testxp-keys-…`, and `placedTier` in `ax:keys:store` (with TV `tv-test-course-from-instrument`) |
| `lt-migrate-placed-tier` | `drillStart` from an old test → the §12 seed per area, `src: 'migrated'`; no `drillStart` change |
| `lt-migrate-tests-to-placed-by` | `tech:*` / `vocal:*` ✓-by-test keys move to `placedBy`; P16 test-out keys stay in `tests` |

Existing: tests/levelTestPaths, tests/levelTestCoverage (every family placed, every radar axis measured) stay.

## 14. Amendments other specs must carry (not edited here)

- **A-LT-TV-1 (SPEC-TEACHER-VIEW §4.2 step 5):** the voice level test writes one row (§7): lesson `technique-test`,
  session `testSessionId('voice', true)`, written at VoiceLevelTest's `onDone` only, `xp` 0, `total` = min(takes, 50),
  no `durationMs`; `testsDone.voice` from it; the `drillStart` branch of `levelTested` stays for legacy. Replaces "The
  voice level test writes no row". Fixture `tv-voice-test-row` (= `lt-voice-test-row`).
- **A-LT-B-1 (SPEC-BADGES D8, §2.4's "Level test" row, §3.5 B6 (d), A-PM-3 step 5):** "The voice test writes no row" → "one `test`
  row (SPEC-LEVEL-TEST §7)"; B6 (d) asserts one `test` row and its `test-xp`, and still no badge.
- **A-LT-H2-1 (SPEC-HOLISTIC-2 §1.3):** "Entry falls only through the placedTier over-placement correction" → "…or a
  lower re-test result (SPEC-LEVEL-TEST §5.1; SPEC-PLACEMENT §9.4)".
- **A-LT-SM-1 (SPEC-SKILL-MAP §4.8):** the `placedTier` record gains `src` per area (§4.5).
- **PM:** the pointer lines in the report for this round.

## 15. Open questions

- **Q1 Self-report tiers.** `SELF_REPORT_TIER` new 0, bit 1, well 2. Recommendation: keep; with the one-step-below rule
  "well" starts a section one step under its T2 step, close to v1's default.
- **Q2 A section with nothing proven.** Counted as 0 in the area's median (§4.3). Recommendation: keep; it was tested
  and missed, which is evidence, and the start is always one step below what is known.
