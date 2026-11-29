# Review round 15: SPEC-DIAGNOSTIC-FEEDBACK v12.3 (the exact-match fast path, §5.5)

I reviewed v12.3 (uncommitted in the working tree) against `redesign-v2` HEAD 061d9acc. The scope is §5.5 and how it touches R3, R6, R7, §5.3, the `diag-fast-path` rows (a)–(cc) and the change log.

**Verdict: CLEAN.** There are no substantive issues and 6 minor notes. None of the notes changes a void or a credit.
- Round 14's S1 and its 9 minor notes are all resolved as stated.
- The probe finds **0 false voids and 0 false credits** over 9385 fires (224 268 takes).
- Every v12.3 condition can be implemented as written. Two wording points (minor notes 1 and 2) should be tidied before the build.

**Method.** I extended the round 14 vitest probe in the scratchpad (`fast15.test.ts`, not committed). It uses the real `generate`, `candidates`, `subDrill`, `align`, `analyzeTake`, `oneVoiceOnly`, `axisDiff`, `g9Class`, `d4Class` and `catalog`. Everything from round 14 is kept (F1, F8‴, F6b, F3, F2, F4, F5, F8, F8′, the class rule). New in this round:
- **F8″ applies to voids only**, as l.459 now says.
- **The previous-item register test** (l.543–547): P is single-hand, P's hands differ from the sibling's, and the sibling's (beat, pitch) multiset equals P shifted by ±12 or ±24, with labels ignored.
  - When it holds, a `hands-*` case takes **no fast path**. Any other case keeps the line and the void, with no credit.
  - The probe also evaluates the test as a set rather than a multiset, and in P's raw units rather than `subDrill(P, per)`, to see whether the unstated details matter.
- **The credit target rules** (l.549–555):
  - The target must be a catalogue id. As a stand-in for "has an `ItemState`", I used every catalogue template × 12 keys (34 092 ids), a superset, so the credit count is an upper bound.
  - **Identical-content detection:** generate the target's other hand settings, compare multisets, and treat a match whose id is in the catalogue as ambiguous.
- **Credit** = void class, a catalogue target, not ambiguous, and the register test not met.
- **Intended items:** round 14's 684, plus the 144 k-sharm items in their **catalogue form**, with no `octaves`. Without these, no k-sharm credit target could ever be a catalogue id. Total 828.
- **Previous items:** for RL intended items there are three more (L, L in another key, RL parallel in another key). Previous-item takes are shifted by ±12 and ±24, and for an RL previous item each hand part is also played alone, shifted.
- **Row (c) search:** in a separate test, every k-sharm intended item (all six kinds, options 0 and 7, every hand setting, o1 / o2 / catalogue form) and a set of 2-octave scale items. The takes are each perfect sibling and each pairwise union of two siblings, run with and without F3.
- MIDI only. D4 is modelled through `d4Class` with the family only.

**What counts as false:**
- **A false void** is a void-class fire whose sibling is register-related to the intended item (round 14's oracle: each hand dropped or shifted by 0, ±12 or ±24), or a fire on any take that is the intended item slipped (`intended-shift`, `prev+intended-shift`) or a prefix of a sibling.
- **A false credit** is the same, applied to credited fires. It also counts any credit where a single-hand previous item, shifted, equals the sibling (a leak past the register test), and any credit on a take whose hand is uncertain (every shifted kind of take).

---

## Round 14: resolved

| Round 14 | v12.3 | Status |
|---|---|---|
| S1: a previous item in the other hand, register-shifted, credits the twin | credit list l.543–547, row (bb) | **Resolved.** 0 credits on any `prev-shift` take. The register test removes 250 credits: key, `octaves-fewer`, `octaves-more` and kind, which keep the line and the void. 209 `hands-missing` takes stop under the `hands-*` rule (for example `scale:9:RL:third:o1` with previous `…:R:third:o1` played at −12). All three bullets of row (bb) behave as written. |
| Minor 1 (`hl-tb` / `hl-7b` R-only is G) | F8′ l.454–456, row (m) | Resolved. Probe: `perfect:hands-missing:graded` 48, never credited. |
| Minor 2 (F8″ scope, `relative`, dead text) | l.459–465, l.478 | Resolved. F8″ is void-only. The only two-axis fires are **396 `relative`, all graded + line with no credit**. No other two-axis case fires within the probe's model; see minor note 3 for D4 and G9. |
| Minor 3 (F8′ wording) | l.458 | Resolved. |
| Minor 4 (identical-content detection) | l.551–555 | Resolved. It is implementable and never triggers in the probe (0 ambiguous targets), matching "seldom suppresses credit". See minor note 4 on row (v). |
| Minor 5 (block-for-broken added LH) | l.466 | Resolved, accepted as cosmetic. |
| Minor 6 (`playedSpec`) | sink table l.516 | Resolved. `SiblingSpec` is at `src/engine/drills/taskBrief.ts:46`, and the mapping is a field pick, as stated. |
| Minor 7 ("Needed in 1b′") | l.563–564, sink credit row l.534 | Resolved. |
| Minor 8 (row (q)) | row (q) | Resolved. |
| Minor 9 (MIDI-only probe) | l.565 | Resolved as a build-phase mic probe. |

---

## Probe counts

**828 intended items, 7632 (intended, sibling) pairs, 224 268 takes.**

| Stop | Count |
|---|---|
| F1 | 15 628 |
| F8‴ | 88 795 |
| F2-none | 105 421 |
| F2-multi | **0** |
| F4 | 432 |
| F8 | 192 |
| F8′ | 1 464 |
| F8″ (void, two axes) | 2 742 |
| previous-item register test, `hands-*` (no fast path) | 209 |
| **FIRE** | **9 385** |

**What the fires got:**

| Result | Count |
|---|---|
| credited | 1 492 |
| no credit: G class | 2 668 |
| no credit: target not in the catalogue | 4 975 |
| no credit: previous-item register test | 250 |
| no credit: ambiguous identical content | 0 |

Only `perfect` and `prev` (perfect previous item) takes were credited. Every credit on a shifted, partial or one-hand-of-sibling take is 0.

| False-result check | Count |
|---|---|
| false voids (oracle, intended slips, prefixes) | **0** |
| false credits | **0** |
| credits leaking past the register test | **0** |
| credits where an RL previous item's one hand part, shifted, equals the sibling (outside the v12.3 test; reported for information) | 0 |
| outcome changes between set and multiset, or between `subDrill(P, per)` and raw units, in the register test | 0 |

**Row (c) search:** 9864 constructed takes.
- With F3 at 0.15: **0** reach F2 with two or more clean siblings.
- With F3 lifted: 80 do. All 80 are a one-hand take of an `hl-tb` / `hl-7b` RL item, where the R and L block siblings both re-grade clean, at D 0.000 and D 0.462 (chord-set absorption). See minor note 5.

---

## Substantive issues

None.

---

## Minor notes

1. **The `hands-*` exclusion sits outside F1–F10.**
   - l.432 says a take is a fast-path take "only if F1–F10 all hold". The new rule ("where the line would name a hand (`hands-*`), the case takes **no fast path**", l.547) lives in the credit list, but it is a fast-path exclusion, not a credit rule.
   - A builder who implements the definition list could miss it. Row (bb) would catch that, but only in a test.
   - **Fix:** move it into the definition, for example as a sentence under F8′ or as its own F-item, and keep a pointer in the credit list.

2. **"Multiset … (the same test as F8)" contradicts F8's "sets"** (l.544 vs l.453). The previous item's units are also unstated: "P's shifted", but P at which `per`?
   - The probe shows neither choice changes any outcome in these families: 0 differences across set / multiset × `subDrill(P, per)` / raw.
   - **Fix:** say "the same (beat, pitch) comparison as F8, in the re-grade's units (`subDrill(P, per)`)", and pick set or multiset once for F8, the register test and the identical-content check.

3. **"`previous-item` never takes the fast path" (l.462) and row (y) hold only while the case is void class.** Because F8″ is now void-only, a two-axis case that D4 or G9 turns into G passes F8″ and is graded + line:
   - `previous-item` in a D4 setting (a measured channel, an ear / memory take), or with `e < 0.25`;
   - an RL scale's R-only kind sibling in a D4 setting.

   This is safe: there is no void and no credit, and the line describes notes that were played exactly. But the text says "never", and row (cc) asserts "a two-axis previous item … takes no fast path" without a class qualifier. Either say "never as a void", or make F8″ strict for `previous-item` and for kind + hands. The probe models D4 by family only, so it did not reach these cases (two-axis fires: `relative` only).

4. **Row (v)'s identical-content half needs a constructed state.**
   - Under the v12.3 detection, a target is ambiguous only when its twin **has an `ItemState`**. Catalogue `hl-*` line forms are R-only (`harmLadder.ts:739`), so the RL twin never has a state in production.
   - As written, "`hl-3t` RL / R identical content: line and void, no credit (ambiguous)" is therefore only true if the test plants a state on the twin. Without one, the probe credits such targets as the spec intends: 16 credited targets have an identical-content twin that is not in the catalogue.
   - Also, when the intended item is `hl-3t` R, its RL twin is never a candidate at all: equal content hash, `notes.ts:453`.
   - **Fix:** state the row's setup ("with an `ItemState` on the twin"), and add the converse: twin without a state → credit.

5. **Row (c) is unreachable with real generators under the pinned F3.** 0 of 9864 constructed takes give two clean siblings within `D ≤ 0.15`.
   - Lifting F3 gives exactly one family of cases: a one-hand take on `hl-tb` / `hl-7b` RL, which re-grades clean against both the R sibling (D 0) and the L sibling (D 0.46, absorption).
   - So row (c) must inject a candidate set, for example a stubbed `candidates` returning two clean drills. That case is also the natural companion for row (k): with F3 at ≥ 0.47 the same take becomes F2-multi, which shows what the pin protects.
   - Say so in the row, so the test is not written against generators that can never produce the case.

6. **Small coverage gaps in `diag-fast-path`.**
   - F6b (the `e < 0.05` skip) has no row.
   - Neither row (bb) nor row (v) asserts a **positive** credit on the k-sharm side.
     - A scale's k-sharm kind siblings always carry `octaves` (`notes.ts:501`), so their ids (`…:R:o2:op0`) never match the catalogue's octave-less `hl-*` ids. They get no credit by the "never canonicalised" rule.
     - That is safe and consistent with l.550, but a builder may expect otherwise. One sentence beside the credit-target rule would prevent a "fix".

---

## Verified as stated

- **No register-only relation to the intended item survives,** including with a previous item set: 0 oracle hits over 9385 fires; `intended-shift` and `prev+intended-shift` fire 0 times.
- **The S1 composition is closed for credit.**
  - Every `prev-shift` fire is either uncredited (register test 250, not in the catalogue 682, G 24) or stops (`hands-*` 209).
  - The line and the void stay where the V\* condition holds on the notes alone (key 456, `octaves-fewer` 272, kind 72, `octaves-more` 80).
- **F8″ void-only** lets through only `relative` (396, G, no credit) in the modelled settings.
- **Credits only on certain takes:** 1492 credits, all on perfect sibling or perfect previous-item takes, all to catalogue ids, never G, and none ambiguous.
- **Every condition is implementable** from the re-grade, the candidate set, the previous item's drill, `axisDiff` and the catalogue / `ItemState` lookup, with only the wording points in minor notes 1 and 2.
- **Test rows (a)–(cc)** cover F1–F10, F8′, F8″, F8‴, the credit rules (R6, R7, the caps, Slower, challenge, G, no `ItemState`, non-catalogue, register test) and the sinks. The gaps are minor notes 4–6.
- **No contradiction with R3, R6 (a, b, i), R7, §5.3 or the 1b′ build row.** R6's "Applies to a void whose `to` item has an `ItemState`" and its never-credited list match §5.5's credit list.
