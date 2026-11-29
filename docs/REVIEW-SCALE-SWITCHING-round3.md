# Review: SPEC-SCALE-SWITCHING v3, round 3 (2026-11-29)

**Reviewer.** An independent, spec-only review. I worked read-only against `redesign-v2` at `798fddaf`. No `src` file has changed since `061d9acc`; only two test files have.

**Method.**
- I read v3 in full, together with rounds 1 and 2 and the §12 change log.
- I re-ran `sw2/lrs.mjs` and `sw2/seam.mjs`.
- I wrote new probes in the scratchpad `sw3/` folder, outside the repo:
  - `lrs2.mjs`: 5,000 random K-availability patterns of 200 days each, the guitar case with no C rungs, and two ladder builds on one day;
  - `bass.mjs`: v3's `next` rule with the toward-the-longer-run turn, swept over every 4 × 5 bass position (frets 0–12) × 12 keys × 7 degrees × 2 directions × both 5th partners, at 2-bar and 1-bar segments, with a stay line built under the same rule;
  - `mono.test.ts`: placement monotonicity over every level-test strand, run with vitest against the repo.
- I checked every claim named in the brief against the code.

## Verdict: **NOT CLEAN**

The design now holds together. N4, N5 (for partners a step, m3 or tritone above) and N6 are resolved, and so is N2's rotation as an algorithm. Eight substantive issues remain:
- **New, from code the spec touches:** R1 drops the rotation's fall-through and leaves "today's block" unstable within a day. R2's monotonicity test fails on today's data. R3 misses `comfortKey`'s twin, `comfortOfId`. R4: the diagnosis siblings collide in the `gen()` cache.
- **Left over from round 2's fixes:** R5 (`acc` on forms with no switches), R6 (which set defines a switch on the arpeggio rungs), R7 (a stale `drawVary(itemId, takes)`), R8 (the partner side for SW4 pairs).

All eight are local. None needs a redesign.

---

## Status of round 2

| Item | Status | Note |
|---|---|---|
| N1 switch vs change | **Mostly** | Pitch-set rule, `kind: 'change'`, `no-ct`, CH4's next-chord-tone entry and the +C tags are consistent across D4, §2, §3.3, §3.4 and §5.2. Two gaps remain: R5 and R6 |
| N2 rotation | **Algorithm resolved; wiring open (R1)** | `lrs.mjs` reproduces the §6.1 table exactly. 5,000 random patterns: the largest C/D/E gap is 4, and K is never skipped on a day it is open and oldest. The lemma is sound |
| N3 `vyN`, `withDiagTrace`, `DiagTrace.vy` | **Mostly** | `Math.max(t.v, 5)` is right (the only `v` reader is `evidenceEligible`, `t.v < 4`, evidence.ts:43). `DiagTrace` `v: 5 \| 6` is fine. A stale level-test line and the result-screen draw remain (R7) |
| N4 bass lemma | **Resolved** (wording: minor 1) | `bass.mjs`, 2-bar: 30,576 switches, 0 without a tell, 6,656 with both sides short, tell at note index ≤ 11 (bound 13) |
| N5 spelling | **Resolved for up-partners**; down-partners open (R8) | `seam.mjs` re-run: every chosen partner has ≤ 7 accidentals and none has a double accidental (B → C♯ 7♯, A♭ → C♭ 7♭, G → C♯ 7♯). Cycles: 1 seam per start, B (4ths) and G♭ (5ths) 0, as stated |
| N6 F1 | **Resolved** | All seven sites sit at the cited lines (generate.ts:3883, :3927, :3963, :4947, :6351, :6353, :6437). `TONALITY_DECIDED` keys are `${kind}:${option}` (tonality.ts:152), so `'rh-chains:1'` matches. It is checked before the tonic-chord and lexicon rules |
| N7 level test | **Partly** (R2) | The rule is right; the assertion as written fails on existing strands |
| Minor 1–19 | **Folded** | Versions: SKILL-MAP v7, HOLISTIC-2 v20, DIAGNOSTIC v12.4 and DAILY-ALLOCATION v2 (whose §7 names K) all match the files. Residue is in minors 1–4 and 8–9 below |

**Brief items checked.**
- **RC1.** Over the `MENUS` modes (rotation.ts:221–244), only harmonic minor and Phrygian dominant have a 3-semitone step between adjacent degrees. Altered, Locrian ♯2, Mixolydian ♭6, bebop, minor-6th-diminished and whole-half have none. "Nothing else" holds. Rule `steps` (improvRules.ts:515–517) has `scaleAt` in scope (:394), so RC1 is implementable there.
- **80th percentile.** Correct for 7 switches under nearest rank, but not for 10 or more (minor 3).
- **No-quarters rationale for K.** The conclusion stands, but one step is wrong (minor 4).
- **HS1 / HS2 comfort keys.** The intent is right, but the fix is incomplete (R3).
- **Fingering exclusion.** `CLASSED_FAMILIES` = scales, arpeggios, control (tendency.ts:220). `evidenceEligible` needs `fs` and `xs` (evidence.ts:48). Free-stage takes return no `TakeTrace` at all (tendency.ts:228). Correct.

---

## Substantive issues

### R1. The least-recently-served rotation drops the fall-through and has no rule for when "today's block" is fixed (SPEC:461, :603)

**a. Empty blocks.**
- Today the loop at stages.ts:473–482 tries C, D and E in turn and takes the first block with an unused rung.
- v3 sets `avail = ROTATION.filter(b => b !== 'K' || …)`, so C, D and E always count as available, and says the rule "replaces … the fall-through loop".
- Block C rows exist only for the piano (`k-keylick`, keyIndex.ts:437–476), but `keySessionLadder` also runs for guitar and bass (`frettedScale`, stages.ts:458).
- Probe (`lrs2.mjs`): on guitar, 10 of 30 days pick C and get no visit 2. The same happens on the piano when a block has nothing open at a low tier.

**b. Stability within a day.**
- `keySessionLadder` is pure, and it is rebuilt at App.tsx:3509, Drills.tsx:559 and :853, PracticeKeys.tsx:367, and on every resume (memory: never-lose-progress).
- Today `dayNo % 3` gives the same block all day. Under v3, "then `rotLast[b] = dayNo`" has no stated write point. If it is written when a block is picked, the second build that day picks the next block. Probe: `CD EC DC EC`, so visit 2 changes under a resumed session.
- Undefined cases:
  - two key sessions in different keys on one day, where K is open in the first and closed in the second;
  - two devices that each served a different block today, which after the `max` merge leaves two blocks stamped "today".

**Fix.**
- `avail` = the blocks of `ROTATION` that have an unused candidate rung (the same `find` as stages.ts:476), K included.
- Pass `rotLast` in `KeyLadderOpts`, so the builder stays pure.
- Today's block:
  - the block with `rotLast[b] === today`, if it is available in this key;
  - if two blocks carry today's day (after a merge), the first in `ROTATION` order;
  - otherwise least-recently-served over `avail`.
- Write `rotLast` once, when the visit-2 take starts, never at build time.
- A second key the same day whose sticky block is unavailable picks least-recently-served among the rest and writes nothing.
- Tests:
  - a guitar session never gets an empty visit 2;
  - rebuilding the ladder 3 times a day gives the same block;
  - two keys in one day;
  - a merge that leaves two blocks at today.

### R2. The new level-test assertion fails on existing strands (SPEC:517, :608)

**What the assertion meets.**
- "Along each strand, every family's placement is non-decreasing" was run as written over `strandsFor` for every instrument and emphasis (`sw3/mono.test.ts`). It finds **391 violations in today's data**.
- They fall in piano `comp` (74 per emphasis) and `chords` (8), guitar `jazz` (34), `rhythm` (12) and `chords` (8), bass `walk` (16) and `chords` (6), and drums.
- They include **`B_HANDS` itself**: `b-first` is 4 at row 0 and 1 at rows 1–10.
- Piano `HANDS`, `LINES` and guitar `lead` are monotone today.

**Why it matters.**
- Some of these may be the same gap N7 describes: placement reads only the highest passed row (levelTest.ts:752), and `mergePlaces` across strands may or may not cover them.
- Either way the assertion cannot land in P2 as written.

**Fix.**
- Scope the assertion to the new families (`k-switch`, `k-changes`, `g-switch`, `g-changes`, `b-switch`) on the four strands they join.
- List the pre-existing drops (b-first on `B_HANDS`, piano `comp`, guitar `jazz`) as a separate level-test audit item, checking whether `mergePlaces` covers them.

### R3. `comfortKey` gains the option, but its twin `comfortOfId` does not (SPEC:288)

**How the twin works.**
- stages.ts:109 builds the key from a drill.
- stages.ts:111–114 (`comfortOfId`) rebuilds it from an **item id** as `family:kind:hands` (`p[0]:p[1]:p[3]`).
- `ofComfort` matches the two (:115), and it feeds `lastCleanNps` (:126), the stage lookup (:153) and :159.

**Effect.** If only `comfortKey` appends `:op${option}`, no stored item ever matches the switch families or `h16-chains`:
- every key starts at `FRESH_NPS`;
- stage passes are not found by comfort.

**Fix.**
- Extend `comfortOfId` for the same families: read the `op<n>` token that `itemIdOf` writes (generate.ts:404).
- Use `option ?? 0` in `comfortKey`, so `harris-16`'s specs without an option do not become `opundefined`.
- Test: `comfortKey(d) === comfortOfId(d.itemId)` for every generated item of these families.

### R4. The diagnosis siblings cannot pass through `gen()` as specified (SPEC:543, :286)

**What `gen()` keys on.**
- `gen(s: DrillSpec)` (diagnose/notes.ts:324) takes only a spec. Its key is `itemIdOf(s) + tempo`, plus `vary` under v3.
- `genSwitch(spec, { stay | restart | root })` carries the sibling mode in a second argument.

**Effect.**
- The stay and restart siblings share the intended line's cache key, so whichever is generated first is returned for all of them.
- The `root` sibling is expressible: it is a `vary` with degree 1.

**Fix.**
- Add a spec field outside `itemIdOf`, for example `DrillSpec.sib?: 'stay' | 'restart'`.
- Key the cache on `'|' + (s.vary ?? 0) + '|' + (s.sib ?? '')`.
- Build `root` as `vary` with degree 1, same direction.
- The `diag-switch` test should check that the three siblings differ.

### R5. `acc` and the verdict are undefined on forms with no switches, and the change rate is not in the verdict (SPEC:344, :360, :383–390)

**The gaps.**
- CH4 op 0–1, CH5, GCH5 op 0, GCH6, BCH2 op 1 and BCH3 have **0 switches** (§3.3 table, last row). `acc = right / switches` is 0/0 there, and "almost" requires `acc ≥ 0.75`.
- `chg` and `change-miss` are defined (§5.2), but the verdict table (§5.4) names neither.
- `TakeMetrics.switch = { ok, total, hes, misses }` has no field for the change rate.
- `switchMeasure.test.ts` checks `no-ct` but not the verdict on a change-only form.

**Fix.**
- Define `acc = 1` when `total = 0`.
- Add `chg ≥ 0.75` to the "almost" row (a clean take already implies `chg` = 1).
- Record `{ chg: { ok, total } }` in `TakeMetrics.switch`.
- Put change misses in step 2 of the coach line.
- Test: CH4 op 0 with one `no-ct` in 4 changes gives "almost".

### R6. Which pitch-class set decides "switch" vs "change" on the arpeggio rungs (D4 SPEC:26; §3.3 :211–213; CH5 :84; BCH3 :131)

**The conflict.**
- D4 and §3.3 say a switch is a change of the pitch-class set, and that "a real set change inside a chord rung … is a switch".
- On CH5, GCH6 and BCH3 the line plays **chord tones**. Dm7 (D F A C) → G7 (G B D F) changes that set at every chord, yet the rungs are tagged D+C.
- The rule only works if "set" means the **chord-scale** set from `menuFor`, but the spec never says so.

**A related gap.** On CH4 op 2 the bar note of a real switch also lands on a chord tone, but `no-ct` is defined only for `kind: 'change'`.

**Fix.**
- State that on every chord rung, `kind` is computed from the chord-scale sets (`menuFor`, rotation.ts:305), whatever notes the line uses.
- Apply `no-ct` at the bar note of every chord change, switch or change.

### R7. `vary` has a leftover `takes`-based draw, and the take's drill is not frozen (SPEC:283–284, :600)

- **Stale line.** Line 284 still reads "Level test: `drawVary(itemId, takes)`". Line 283 says every draw uses `vyN`, and that level-test takes advance it. The level test does call `applyTake` (Drills.tsx:3150), so `vyN` is available there.
- **The take's drill.** `vyN` advances when the take ends. If the screen re-derives the drill from the item state, the result screen, "Why?", replay, the diagnosis ask and "Again" show **the next line**, not the one just played.
- **Where to advance.** A free take reached through `oneFree` skips `withStageTake` (Drills.tsx:2253), and a rubato-only item goes through `done` (:2240). If the increment is put inside `withStageTake`, as §4.2's citation suggests, those takes never advance it.

**Fix.**
- Line 284: `drawVary(itemId, vyN, all sides)`. Say which sides count as open in the level test: all of them.
- Freeze the take's drill, with its `vary`, from take start until the next take starts.
- Advance `vyN` at the take-completion sites, not inside `withStageTake`.
- Test: after a free take, the result screen shows the played line.

### R8. The partner side for SW4 pairs (a step, a minor 3rd, a tritone) is undefined, and the down sides overflow the spelling (SPEC:252, :280, :292–299)

**The gaps.**
- `vary` encodes "the partner side (5th up / down) for `sw-pair`", but `sw-pair` op 1–3 are the step, minor-3rd and tritone pairs.
- §3.6 spells only upward partners, and the N table has no row for op 1–3.
- If op 1–3 get a down side, the letter rule overflows:
  - a step down from G♭ gives F♭ major (8 flats);
  - a minor 3rd down from B gives G♯ major (8 sharps);
  - a minor 3rd down from E gives C♯ (7 sharps, which is legal).
- The tritone is symmetric, so a side means nothing there.

**Fix.**
- Give op 1–3 one side only (up), so N = 14 per item, and add the row to the §4.2 table.
- Alternatively, define the down spellings with their exceptions: G♭ → E (letter − 2) is a diminished 3rd, which is awkward. Up-only is simpler.

---

## Minor notes

1. **Lemma case 2 wording (SPEC:198).**
   - "The first leg goes toward the longer run, at most ⌈W/2⌉ notes" is false in general. With both sides short, the first leg is ≤ k − 1. With W = 8, sides of 6 and 1 are possible, which exceeds ⌈8/2⌉ = 4.
   - The general sufficient bound is n ≥ 2k − 1, which is 13 for a major scale, the same number the spec uses for the bass.
   - The bass window holds **W = 11 or 12**, depending on position and key (`bass.mjs`), not "W = 12".
2. **§3.3 table (SPEC:224).** The BSW1 row is still labelled "v2 rule" (266 both-short cases).
   - Re-run it under v3's toward-the-longer-run turn. Across all 13 positions: 0 switches without a tell; tells by the 12th note.
   - 1-bar bass pairs also showed 0 switches without a tell in the sweep. The lemma is sufficient, not necessary, so keep the refusal, worded as "not guaranteed".
3. **80th percentile (SPEC:369).**
   - Say "nearest rank".
   - With n counted switches it is the (n − ⌈0.8n⌉ + 1)-th largest value: the 2nd for n = 5–9, but the 3rd for n = 10–14.
   - So on 12-key cycles (11 switches) and long charts, waits at only 2 switches are **not** caught. Either state this or use a "≥ 2 delays over 0.15" rule.
4. **K without a quarters stage (SPEC:405).** 8ths at ♩40 are 1.33 notes per second, **33 % faster** than quarters at ♩60 (1.0), not "as slow". The conclusion still holds, because the free stage comes first and the gate requires both keys' scales. Reword the rationale.
5. **`turn` on fixed-direction forms (SPEC:350).** On SW2 and CH4 op 1 the written line turns at every change.
   - If the player keeps going, the bar note is on the wrong side of the written line, and the coach says "you turned back. Keep going up", which is wrong.
   - Define `turn` relative to the new segment's written direction, and give these forms their own line: "Turn down into G here."
6. **"≥ 5 switches" (SPEC:313).** SW0, GSW0 and BSW0 have one segment and no switches, and the GP and BP rungs have none either. Say "every SW / GSW / BSW rung with a partner".
7. **The SW5 wrap (SPEC:78).** Each sequence runs twice, so the wrap switch changes 2 notes: Mixolydian → Lydian (B♭ → B, F → F♯), harmonic minor → Ionian, Phrygian → Dorian. "1 note each" holds only inside a run.
8. **Trace version.**
   - Say that `takeTrace` writes `v: 6` when `vy` is present, else 4, as `DiagTrace` does.
   - `Math.max(t.v, 5)` returns `number`, so it needs a cast to the union.
   - `DiagTrace`s are written only when a diagnosis fires (Drills.tsx:2245). "The only record of stage takes" therefore means diagnosed stage takes; say so.
9. **`open` changing under `drawVary`.** When a partner side opens, N changes and `vyN mod N` re-indexes, so one line can repeat once. This is harmless; state it next to the cross-device note.
10. **Stay siblings.**
    - §9 expects "stay-in-B" to give `switch-stayed`, but `genSwitch(spec, { stay })` defines one sibling.
    - A player who switches once and stays in B gets 3 of 7 tells `stayed`, which is under 75 %.
    - Define the siblings (stay in A from the start; stay after the first switch), or drop stay-in-B from the test.
11. **The stay line on chord rungs (CH4 op 2 switches).** Say what the stay line enters on: the new chord's next chord tone, with the old chord-scale.
12. **"Bar note" on chord spans shorter than a bar** (op 2's ii–Vs at 2 beats). Use "the first note at the change", as `Drill.switches[].beat` already does.
13. **Key signature for distant pairs (SPEC:255).** With the anchor's signature, a G♭ ↔ A pair puts an accidental on every note of A, and a tritone pair on 6 of 7 notes. Consider "no signature, every alteration written" for SW4 pairs, as for the cycles.
14. **CH rungs' N (SPEC:299).** In "the chart's start chord form × the start degree of the first chord (4 × 2 = 8)" it is not clear what the 4 and the 2 are.
15. **CH7 entries (SPEC:440).** CH7 serves "only 7-note menu entries", while RC1 says "≥ 7". The bebop entries (8 notes) are then excluded from CH7, and `MENUS.dim` (whole-half only) has no CH7 entry. This is fine for the ii–V–I chart; say so.
16. **Citations.**
    - `quartersDrill` is at rubato.ts:67, not :66 (§5.5, and the App evidence table).
    - The F1 "Unchanged" list omits other correct minor-3rd uses: reharmColor.ts:214, coach.ts:254, depthMaps.ts:34, Arcade.tsx:664, WhichBrother.tsx:1. These are harmless, but the F1 test "no title calls a chromatic chain 'the family of dominants'" should be concrete: assert that h16 op 0 and `rh-chains` op 1 titles lack the phrase.
17. **`comfortKey` for `h16-chains`.** `harris-16`'s two options now climb separately. That changes existing behaviour, which is acceptable with no users. Say it is intended.

---

## Verified as stated (no action)

- **Rotation.**
  - `ROTATION` (stages.ts:412) and `dayNo` (:433).
  - The 84-day table in §6.1 matches `lrs.mjs` exactly.
  - The lemma (an always-available block is served within `|avail|` days) holds over 5,000 random patterns.
  - `WEEK_VISITS` 2 (keyIndex.ts:710), `rungNeed` s = 2 (:484), `cadPrereqOf` (:659, used at :828).
  - `rowAdmitsSpec` (:530) runs K rows through `classifyOption`, so the `TONALITY_DECIDED` `sw-*` entries are what admit them.
- **Stages.** `hasQuarters` excludes swing (rubato.ts:41), `withStageTake` (:58), `analyzeFree` (:107), `subDrill` (stages.ts:241), `runLevel` (:424), `FRESH_NPS` (:81), `MIN_BPM` 40 (keyCoach.ts:36), `canTrip` needs `s.sub` (:696).
- **Measurement.** `extras` (analyze.ts:545, :1246), the IOI ratio, hesitation and glitch rules (:600–605), `analyzeTake` (:522).
- **Diagnosis.**
  - The notes timeout blocks rhythm (diagnose/index.ts:147).
  - `matchRhythm` reads `aI` / `dI` (:149).
  - The `gen()` key (notes.ts:324), apart from R4.
- **Ids and merge.** `itemIdOf` writes `op<n>` and no `vary` (generate.ts:393–407). `mergeItem` takes `max(takes)` (drillMerge.ts:76). `MAJOR_NAMES` (generate.ts:94).
- **Tonality.**
  - h16 titles keep "→ C6", so they classify `major`.
  - `rh-chains:1` is `neutral` today through the lexicon (tonality.ts:44), so the F1 entry is needed and correctly keyed.
- **Harris.** `H16_ROOTS` (generate.ts:3884–3887) and `opOf(s, 1)` (:3942). HS2's roots E7 D♭7 B♭7 G7 → C6 are the minor-3rd family.
- **Sections.** courseSections.ts :26, :31, :36, :39, :44; bass Improvisation at :47 ("likewise" holds).
- **Spec versions.** SKILL-MAP v7, HOLISTIC-2 v20, DIAGNOSTIC v12.4, DAILY-ALLOCATION v2 (§7 already places K inside Technique).

## Open questions

| # | My view |
|---|---|
| Q1 | A 4th block, least recently served: **agree**, with R1's availability and stickiness rules |
| Q2 | Descending E7 D♭7 B♭7 G7 → C6: **agree**; the one-line owner question is right |
| Q3–Q7 | **Agree** as written |
