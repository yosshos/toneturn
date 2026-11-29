# Review round 14: SPEC-DIAGNOSTIC-FEEDBACK v12.2 (the exact-match fast path, §5.5 F1–F10, F8′, F8″, F8‴)

I reviewed v12.2 (uncommitted in the working tree) against `redesign-v2` HEAD 061d9acc. The scope is §5.5 and how it touches R3, R6, R7, §5.3, §6.1, §9, `diag-sounding`, `diag-fast-path` rows (a)–(aa), the 1b′ row and the change log.

**Verdict: NOT CLEAN.** There is 1 substantive issue and 9 minor notes.
- Round 13's S1–S3 and its 11 minor notes are all resolved as stated.
- The probe finds **no** remaining register-only relation to the intended item: 0 oracle hits over 7278 fires.
- S1 below is new. F8/F8′ compare the sibling with the **intended** item only. A register slip on a **previous item that used the other hand** gives a sibling that is not register-related to the intended item, so the fast path credits an item for a hand that may not have played. It is credit-only, since the void and the line hold either way. The fix is small.

**Method.** I ran a throwaway vitest probe in the scratchpad (not committed). It used the real `generate`, `candidates`, `subDrill`, `align`, `analyzeTake`, `oneVoiceOnly`, `axisDiff`, `g9Class` and `d4Class`, and implemented the conditions as written:
- F1: verdict `not`;
- F8‴: `m.octaveShift` defined;
- F6b: `e < 0.05` skip;
- F3: `D ≤ 0.15`;
- F2: exactly one `clean` re-grade of `subDrill(c, notesPerBeat(intended))` at the click tempo;
- F4: from `perNote` (exact pitch, each played object used once except unison twins, every played onset in `[−1, beats + 1]` used);
- F5: no onset after the last expected onset + ½ beat;
- F8: either part, or both, shifted ±12 / ±24, **or** one part shifted with the other unchanged, labels ignored;
- F8′: as written, with the RL exception;
- F8″: `axisDiff` length 1, read strictly. A void-only reading is reported separately.
- The class follows `matchNotes` (V\* conditions, then G9, then D4 for a technique family).
- MIDI only.

**Intended items (684):**
- scales: major and harmonic minor in keys A, C, F♯, B♭, D and G, hands R / L / RL, 1–3 octaves, with parallel, contrary, third, sixth and tenth motion;
- `arp-triad`: major and minor, R / L / RL, 1–3 octaves, parallel and contrary;
- the k-sharm forms `hl-3b`, `hl-3t`, `hl-ta`, `hl-tb`, `hl-7a` and `hl-7b`: options 0 and 7, keys A, C, F♯ and B♭, R / L / RL, 1–2 octaves.

**Takes (153 040)** over 6792 (intended, sibling) pairs:

| Take | Count |
|---|---|
| perfect sibling | 6 792 |
| sibling shifted ±12 / ±24 | 27 168 |
| sibling, first 60 % and 80 % | 13 584 |
| one hand of an RL sibling | 6 488 |
| one hand of an RL sibling, shifted | 25 952 |
| the intended item with hands shifted by (a, b) ∈ {0, ±12, ±24}², including different shifts per hand, and one hand dropped with the other shifted | 12 480 |
| 8 previous items per intended item (other hand; other hand and octaves; octaves; key; key and hand; RL contrary; the arpeggio or scale in the other hand), played perfectly | 5 472 |
| the same previous items, shifted ±12 | 10 944 |
| the intended register slips, with a previous item set | 44 160 |

**The oracle.** A fire is register-ambiguous when the sibling's (beat, pitch) set equals the intended item with each hand dropped or shifted by 0 / ±12 / ±24 (any pair except the identity and a plain dropped hand). That covers more than F8's forms, for example R −24 with L −12.

---

## Round 13: resolved

| Round 13 | v12.2 | Status |
|---|---|---|
| S1: a previous item that changes hand | F8′ (l.454), F8″ (l.455), row (l′) | **Resolved.** 1080 perfect previous-item takes stop at F8′ and 1234 at F8″. No hand-changing previous item fires when it is played in its own register. The register-shifted composition is S1 below. |
| S2: one hand an octave off (tenths ↔ thirds, F♯ sixths) | F8 third form (l.453), row (t) | **Resolved.** 16 perfect-sibling takes and 16 intended-shift takes stop at F8. The oracle (every per-hand shift pair, including different shifts per hand) finds **0** remaining register-related fires. |
| S3: `playedFull` set to the sibling | Sink table (l.505), row (u) | **Resolved.** `playedFull` stays `drill.spec` (`Drills.tsx:2029`, read at `:2220`). See minor note 6 on "may". |
| Minor 1 (R3, `diag-sounding`) | l.293, l.296, l.747 | Resolved. |
| Minor 2 (looked mark in the level test) | l.487, row (z) | Resolved. |
| Minor 3 (credit, void class only) | l.484, l.531, row (aa) | Resolved. |
| Minor 4 / 4b (non-catalogue ids, identical content) | l.533–535, row (v) | Resolved as policy. Implementability is minor note 4. |
| Minor 5 (F4's source) | l.440, l.542 | Resolved. It is implementable as written; the probe does exactly this. |
| Minor 6 (F5's window) | l.443 | Resolved. |
| Minor 7 (score-informed mic) | F7 (l.448), row (x) | Resolved. |
| Minor 8 (`octaveShift`) | F8‴ (l.456), row (w) | Resolved. It pre-empts most whole-take and one-hand shifts: 10 128 of 12 480 intended-shift takes stop there. |
| Minor 9 (two-axis kind) | F8″ (l.455), row (y) | Resolved, with a wording point in minor note 2. |
| Minor 10 (rows) | rows (l′), (t)–(aa), (e) | Resolved. |
| Minor 11 (one HEAD) | status line (l.3) | Resolved. |

---

## Substantive issue

### S1. A register slip on a previous item that used the other hand credits the intended hand's twin item

F8 (l.449–453) and F8′ (l.454) relate the sibling only to the **intended** item. Take a previous item P that is single-hand, uses the **other** hand, and differs from the intended item on one more axis (key, octaves or kind). Play P an octave toward the intended hand's register. The notes are then exactly P's twin in the intended hand, which is a one-axis sibling of the intended item:
- its hands equal the intended item's, so F8′ does not apply;
- it is no transposition of the intended item, so F8 does not apply;
- it differs on one axis, so it passes F8″.

It fires, and the twin is credited. MIDI cannot tell whether the right hand played D major or the left hand repeated the previous item an octave up. That is the same "register is not hand" premise as round 12 S1 and round 13 S1, reached through the previous item.

**Probe:** 559 `prev-shift` fires, all class void.

| Count | Intended | Previous | Take | Fires as, credited to |
|---|---|---|---|---|
| 224 | `scales:scale:9:R:o1` | `scales:scale:2:L:o1` | P +12 | `key` (the previous key, V\*), credited to `scales:scale:2:R:o1` |
| 192 | `scales:scale:9:R:o2` | `…:9:L:o1` | P +12 | `octaves-fewer` (complete, V\*), credited to `…:9:R:o1` |
| 48 | `scales:scale:9:R:o1` | `arpeggios:arp-triad:9:L:o1` | P +12 | `kind`, credited to `arp-triad:9:R:o1` |
| 32 | `hl-tb:9:R:o1` | `hl-tb:9:L:o2` | P +12 | `octaves-more`, credited to `hl-tb:9:R:o2` |
| 63 | `scales:scale:9:RL:third:o1` | `…:R:third:o1` | P −12 | `hands-missing`, with "right hand missing" named on an L-register take; the target `…:L:third:o1` is not in the catalogue, so there is no credit |

Each pattern also appears mirrored (L ↔ R). The cases are reachable: in a key session or list run the previous item is often the other hand's item in a neighbouring key or octave count.

**What is wrong, and what is not.**
- **The void is still justified.** Whichever hand played, the take is the previous key, a complete fewer-octave run, a kind sibling, and so on. Each V\* condition holds on the notes alone.
- **The line is still true.** "You played D major" and "one octave" describe the notes.
- **The `sideLog` credit is not certain.** An R item gets warm-half evidence that the left hand may have produced. R6's measurement reader counts it once H2 lands.

**Fix (credit only).** Add to the credit list (l.525–531) and to F8:
- **No credit** when the previous item P is a single-hand drill whose hands differ from the sibling's, and the sibling's (beat, pitch) set equals P's set shifted by ±12 or ±24 (labels ignored, the same test as F8).
- The line and the minimal void stay.
- For `hands-missing` under the same composition, either keep the line, or apply F8″'s logic: no fast path when the line names a hand that P's register shift could explain. The credit target there is already non-catalogue.
- Add row (bb): intended `scale:9:R:o1`, previous `scale:2:L:o1`, a perfect D-major take an octave up (R register). It gets the line and the void, with **no** `sideLog`. Likewise for intended R o2 with previous L o1 (the `octaves-fewer` form).

---

## Minor notes

1. **`hl-tb` / `hl-7b` R-only `hands-missing` is G on the fast path, not V.**
   - F8′ (l.454) says the exception "keeps the deterministic R-only `hands-missing` cases: contrary, and `hl-tb` / `hl-7b` via F4", which reads as void plus credit. The V\* condition is evaluated by `oneVoiceOnly` (`notes.ts:730`, `:246-250`). On block chords, the Viterbi split puts about half the notes in the L voice: on a perfect `hl-tb` R take in A, 23 of 45 notes (o1) and 45 of 87 (o2), and likewise for `hl-7b` in every key tested.
   - So these takes are **graded + line** (probe: `perfect:hands-missing:graded` 32).
   - It is safe, but it contradicts l.454 and row (m)'s implied class.
   - Either state that on the fast path the V\* condition "absent throughout" is decided by exactness (F4 already proves that the take equals a one-hand drill), or say that these cases are G and amend l.454 and row (m).
2. **F8″'s scope is ambiguous, and `relative` is silently excluded.**
   - l.455 says "A fast-path **void** needs … `axisDiff` length 1", then "takes **no fast path**".
   - `relative` siblings are always two axes by `axisDiff`: key plus mode (`notes.ts:347-349`, `:519-522`).
   - Read strictly, `relative` never takes the fast path. Read as void-only, 396 `relative` G fires go live (probe).
   - Say which reading is meant. If strict, say "never `relative`" beside F6a's list (l.479).
   - Also, the class paragraph (l.467: "or `previous-item` for two or more axes") and F7's mention of `previous-item` are dead text under F8″. Trim them or mark them as such.
3. **F8′'s coverage claim (l.454).** "F8′ covers … every previous item that changes R ↔ L or RL → one hand together with another axis." RL → one hand is let **through** by F8′'s RL exception. It is F8″ that stops it. Reword.
4. **The identical-content rule needs a detection procedure (l.535).**
   - It is broader than `hl-3t`. `genHarmPiano` adds an LH only to chord events (`harmLadder.ts:474-482`), so **every** line form (`hl-3b`, `hl-3t`, `hl-ta`, `hl-7a`) has RL ≡ R.
   - State how a builder detects "two catalogue items": for example, generate the credit target's other hand settings, and treat any with an equal content hash **that has an `ItemState`** as making the target ambiguous.
   - Catalogue `hl-*` templates are `hands: 'R'` (`harmLadder.ts:739`), so in practice the ambiguity may never arise. Say so, or the rule may suppress credit needlessly.
5. **The block-for-broken line hides an added LH.** For intended `hl-ta` RL (content R-only), the kind sibling `hl-tb` RL carries LH roots. That is one axis by `axisDiff` but two in content, and it voids with "block chords" and does not name the extra hand. The intent is certain, since the exact `hl-tb` RL notes were played, so this is cosmetic. Either note it under F8″ or accept it.
6. **"May" vs a test (l.505 vs row u).** The sink table says `playedSpec` "**may** take the sibling's spec", while row (u) asserts "`playedSpec` is the sibling's". Pick one. Also note that `playedSpec` is typed `SiblingSpec` (`Drills.tsx:1976`), so the sibling's `DrillSpec` needs mapping.
7. **"Needed in 1b′" omissions (l.537–542).**
   - `count.current.voids` (l.516) is a new counter field.
   - `wv.fast` is a new trace field.
   - The credit write path is not named in §5.5. §5.3 says `credit.ts` → `store.setDrillItem` / `onItem`. Repeat it in the sink table's credit row (l.523).
8. **Row (q) and credit.** Row (q) (a challenge or probe take) asserts the void and no `ceil`, but not "no `sideLog`". The credit list (l.528) forbids credit there, so add it to the row.
9. **The probe covers MIDI only.** F7's mic path is unchanged from round 13 and was not re-probed. Combined with S1's fix, a mic single-hand take never needs the hand, because F8′ already removes `hands-other`.

---

## Verified as stated

- **No register-only relation to the intended item survives.** Of 7278 fires, 0 hit the oracle (every per-hand shift pair, including different shifts per hand, and one hand dropped with the other shifted).
- **Prefixes and time.** 0 of 13 584 partial takes fire, and no whole-take shift of the intended item fires.
  - F8‴ stops most whole-take and one-hand shifts (10 128). F2, F4 and F8 stop the rest.
  - No take reached F2 with two or more clean siblings (F2-multi: 0), so uniqueness is never tested by these families. Row (c) needs a constructed case.
- **Shifted siblings and one-hand takes.** All 172 sibling-shift fires and 362 one-hand-shift fires are content-identical to a perfect single-hand sibling of an RL item (for example, the parallel sibling's L part +12 is the plain R scale on a contrary item). They are `hands-missing` under F8′'s RL exception, with no register relation to the intended item.
  - The contrary and `third` targets carry `motion` in their id, so they get no credit (l.534).
- **F4 and F5 are implementable** from the re-grade alone (`perNote` plus the played onsets), exactly as l.440–443 and l.542 say.
- **The minimal void is still safe.** Nothing in the app reads due checks, the skip log, `ev.cold` or `lastSound` before H2 step 1. R7 and the per-sibling cap bound farming. The fallback (l.492) covers both cells. A void writes no pass evidence. S1 touches credit only.
- **The sink table is complete** against `done()` at 061d9acc (`Drills.tsx:2022-2134`):
  - `cTraces.push` and `recordFingerEvidence` are both gated by `poolable` (`:2066-2067`), which the `wv.fast` rule covers;
  - `local.current[itemId] = lad.state` (`:2105`) goes with the skipped `applyTake`;
  - the drum and `DiagTrace` branches are outside the note-matcher scope;
  - only the omissions in minor note 7 remain.
- **R3, R6, §6.1, §9 and `diag-sounding`** agree with §5.5 after round 13's edits.
