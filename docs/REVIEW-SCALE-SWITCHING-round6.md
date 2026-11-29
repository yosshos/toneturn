# Review: SPEC-SCALE-SWITCHING v6, round 6 (2026-11-29)

**Reviewer.** An independent, spec-only review. I worked read-only against the working tree of `redesign-v2` (head `798fddaf`, uncommitted `src` edits).

**Method.**
- I read v6 in full, with round 5 and the §12 v6 entry.
- I re-ran `sw7/rot7.mjs` and `sw7/spell7.mjs`. They print what §6.1 and §2.1 quote: 0 flips in all six cases (v5 rule: 296), and 0 scale notes with a double accidental.
- I re-ran `sw5/hs3line5c.mjs`. Its figures match §2.1: 0 spans without an approach, 0 notes out of scale, steps in 57–92 % of HS3 spans and 32 % of twin spans, leaps of at most 5 semitones.
- I wrote my own probes in the scratchpad folder `sw8/`, outside the repo:
  - `span8.mjs` / `span8b.mjs`: the span ending implemented from the §2.1 text alone. They count ties, approaches outside the range, and first-target against global-nearest choices.
  - `gsw2.mjs`: GSW2's draw table checked against a model of the §3.1 SW2 line, in every CAGED window, key, partner side and direction, for all 5 guitar tunings in fretboard.ts.
  - `spell8.mjs`: the 1 2 ♭3 4 5 ♭6 6 7 spelling for all 12 `MINOR_NAMES` roots.
- I read the code behind the claims:
  - `keyLadderPicks`, including `all` (:836), `fresh` / `ranked` (:860–861) and `per` (:846);
  - `justPassed` (:752) and `KeyLadderOpts` (:795);
  - the rotation loop (stages.ts:470–482);
  - `applyTake` and its five callers;
  - the stage branch (Drills.tsx:2240, :2253);
  - `guitarItemId` and `cagedWindow` / `windowScale`;
  - `Progress`, sync.ts `rebuildProgress`, cloud.ts `syncProgress` and cloud/drillSync.ts;
  - `h1-linear` (generate.ts:1729);
  - `spellIn` / `vfSpelled` and VexFlow `applyAccidentals` (NoteViews.tsx);
  - the `LINES` rows and the search (levelTest.ts:63, :214–232, :695–760);
  - topLadder.ts:185–200, RESEARCH-TOP-TIERS:473, and BARRY-HARRIS-THEORY §2–§5.

Every `src` citation I checked sits at the stated line.

## Verdict: **CLEAN**

V1 and V2 are resolved, and all ten round-5 minor notes are folded in. I found no contradiction, undefined behaviour or citation error that needs a decision before the build.

The notes below can each be fixed with a sentence or a test during the build. **M1 must not be skipped**: as written, the spec stores `keyRotLast` where every cloud sync erases it, which would bring V1's flip back for signed-in players. The fix is one line.

---

## Status of round 5

| Item | Status | Note |
|---|---|---|
| V1 (rule (1) on `all`) | **Resolved** | Rule (1) now reads `all`, the list before the `justPassed` filter (keyIndex.ts:836, :860–861). That list holds every ready rung, mastered or passed today. Within a day it only grows: `ready` depends on established prerequisites, and the tier filter only adds rungs. So a stamped block cannot drop out of `all`. Two gaps in the wording remain (minor 2). `rot7.mjs`'s "0 flips" holds by construction: `left = rungs` is never empty. It confirms the rule, not the build; the argument above is the real proof |
| V2 (HS at T8) | **Resolved** | HS1–HS3 are T8, beside `harris-16/-17/-18/-21…-24` (topLadder.ts:196, :200; RESEARCH-TOP-TIERS:473). The prerequisites `harris-16`, `harris-18` (T8) and `harris-25` are at or below that tier. Along `LINES`, `harris` reads 2, 8, 8, 8, 10, 10 (the new `k-changes-4` row, which copies `k-bebop-1`), 12, 14, 15, 15, 15, 20, 22, 29, 29. That is non-decreasing. `k-harrisline-25` keeps 20 and `k-hlfast-1` keeps 22. The strand still has 15 rows, so round 5's path result stands, since the search depends only on `n`: `strandTakes` is 5, and every row and every `lo` is reachable |
| Minor 1 (scale spelling) | **Resolved** | See §4 below |
| Minor 2 (span ending) | **Resolved in substance** | Two clauses are still missing (minor 3) |
| Minor 3 (GSW2 table) | **Resolved for standard tuning** | It fails in three alternate tunings (minor 4) |
| Minor 4 (chord kinds with tables) | **Resolved** | The §4.2 N table is stale (minor 6) |
| Minor 5 (`opts.vary`) | **Resolved** | See §7 below |
| Minor 6 (`r(level, key, places, spec)`) | **Resolved** | |
| Minor 7 (lexicon remark) | **Resolved** | |
| Minor 8 (no key signature on HS) | **Resolved** | |
| Minor 9 (second key's block) | **Resolved** | |
| Minor 10 (`keyRotLast` home) | **Named, but the sync claim is wrong** | M1 |

## Checks requested

**4. Spelling of G♯m6's 7th as G.**
- `spell8.mjs` lists the 1 2 ♭3 4 5 ♭6 6 7 spelling for all 12 `MINOR_NAMES` roots. The only note that needs a double accidental is G♯m6's 7th (F𝄪), so the fallback fires for that one chord only.
- That chord appears in every tonic's twin, and in HS3 in C, E♭, F♯ and A. So "happens exactly once" means one chord, not one note.
- **It is defensible.**
  - BARRY-HARRIS-THEORY §4 names the m6 family's passing diminished **G° (= D♭°)**.
  - The app already writes "G♯m6 + G°7" in `harris-25`'s title (generate.ts:1736, `keyName(key + 11)`).
  - Pitch is graded by sound, and the app treats enharmonic spellings as the same note (memory: enharmonic-same-note).
  - Writing G after G♯ is readable: VexFlow's `applyAccidentals` (NoteViews.tsx:358) adds the natural sign inside a bar.
  - One caveat: only the root of G° matches the doc's name. The other dim tones are written A♯ C♯ E, not B♭ D♭ F♭. "The written note matches the doc's own name" is true of that one note only.
- **No code path breaks.**
  - `vfSpelled` (NoteViews.tsx:69–73) accepts `G`, `E♯`, `B♯` and `C♭` and gets the octave right.
  - The class (`classifyOption`) never reads note names.
  - The default speller `spellIn` / `spellMidi` never produces E♯, B♯ or C♭. So HS notes must carry `ExpNote.spell` (minor 7).
  - One inconsistency: `harris-25` writes G♯m6-dim with B major's signature, using the default speller. It therefore shows F where HS3 shows E♯ (minor 7).

**5. Span ending.** `span8.mjs` implements the §2.1 text with no access to the probe.
- 0 spans without an approach and 0 notes out of scale, in op 0–3 and the twin.
- Taking the first target that has a candidate gives the same choice as taking the globally nearest candidate (0 disagreements), so that reading is moot.
- Two clauses that the probe does run are not in the text (minor 3):
  - **Ties.** In 63–67 of 384 HS3 spans per option, one approach `a` is equally near two different targets. Example: from D going up into G♯m6, E can approach E♭ or F. The probe keeps the first one it finds (smaller `k`, then `t − 1`), and that choice decides the next span's start and direction.
  - **Range of `a`.** Only `t` is checked against the range, so `a = t ± 1` falls outside 55–86 in 3–7 spans per option. Requiring `a` in range too (`span8b.mjs`) keeps 0 failures and leaps of at most 5.

**6. GSW2 table, N = (W − 11) × 4.**
- In standard tuning (and half a step down), the CAGED windows have W = **16–17**, never 14. Every table start (indices 2 … W − 10) gives an SW2 line that fits both keys' ranges in every window, side and direction (`gsw2.mjs`: 0 failures). The table is a safe subset: at least 8 starts actually fit, and the table offers 5–6.
- In **drop D, DADGAD and open G**, it fails in 24, 24 and 36 of 120 window × side × direction cases. Guitar item ids carry the tuning (`tu`, guitar.ts:404–415), so these items exist. The partner key's in-window range is shifted against the anchor's. Example: open G, C, shape E, 5th down, up first: legal starts are 6–8, but the table offers 2–6. A legal set always exists (at least 3 starts, always contiguous). So "legal in every CAGED window" (§9) holds only for standard tuning (minor 4).

**7. `hasDrawTable` and the `vyN` increment.**
- There are exactly five `applyTake` callers: Drills.tsx:2095, :3150, :3215; LickTrainer.tsx:194; EncoreRun.tsx:114. `takes += 1` (ladder.ts:136) is the only increment.
- The rubato-only path returns at :2240 into `done` → :2095, so it advances once. The stage branch at :2253 advances once.
- `drill.spec` is available at both sites. `hasDrawTable` needs the option: `ch-vamp` has a table only for op 0, while `sw-pair` has one for every option. The spec implies this; state it in the helper's contract.
- `drawVary(itemId, vyN, open)` must rebuild a table that depends on the window from the id alone. For GSW2 that means key, `ps` and `tu`. Passing the spec is simpler (minor 5).

**8. `Progress.keyRotLast`.** See M1.

---

## Minor notes

**M1. `keyRotLast` storage and sync (SPEC:498). Must fix.**
- **The spec's claim does not match the code.** "It travels by the same store and sync path as `drillItems`" cannot hold. `drillItems` syncs as **one server row per item** (cloud/drillSync.ts, `portable` / `mergeItem`, an RPC with `base` versions). That path carries only `ItemState` records.
- **What happens to a new field.** `syncProgress` (cloud.ts:147) returns `rebuildProgress(...)` (sync.ts:34–80). That function rebuilds `Progress` from the lesson results and copies back only the local fields it lists by name (`drillItems`, `gameTiers`, `sessions` …). A new `Progress.keyRotLast` that is not on that list is **erased by every sync**. Rule (1) then finds no stamp, and rule (3) can pick another block for visit 2. That is V1's symptom, for every signed-in player.
- **Fix.**
  - State that `keyRotLast` is device-local in v1. Add it to `rebuildProgress`'s local fields (`keyRotLast: local.keyRotLast`, as `gameTiers`), plus a test that a sync keeps it.
  - Rule (2) then covers only a future cross-device sync; it stays harmless.
  - Optionally, move the write site from `ksTake`, which is pure, to the UI where a visit-2 take starts.

**M2. Rule (1)'s fallback rung (SPEC:496).**
- **A gap.** "If its **only** rung was passed today, visit 2 keeps that rung" leaves this case open: the stamped block has several rungs in `all` and none in `chosenR`. Example: SW0 passed earlier today in Train, and SW1 passed at visit 2; both are `justPassed`.
- **The rotation loop** (stages.ts:476) then finds no K rung and falls through to another block.
- **Fix.** Write: "if `chosenR` holds no rung of the stamped block, visit 2 is that block's rung played at visit 2 today (else its first rung in `all`)."
- **Also say two things:**
  - When the block still has a fresh rung, visit 2 shows that rung (§1c, as for C/D/E today).
  - `keyLadderPicks` must return `all`, or the fallback rung, to `keySessionLadder`, which today receives only `warm` and `chosenR`.
- **Test.** Extend the V1 test with that two-rung case.

**M3. The span-ending rule (SPEC:101).** Add two clauses and their tests:
- "a tie between two targets goes to the smaller `k` (then `t − 1`)", or a deliberate alternative. Preferring the target that keeps the direction would also cut the far-side approaches;
- "`a` inside the range too".

Also state the HS line's first note and direction. HS rungs have no `vary` table, and the text never says where the line starts. The probe starts on a chord tone at the range edge.

Also fix the wording "note 1 … so the even 8ths (beats)". With notes numbered from 1, the beats are the odd notes.

**M4. GSW2 in alternate tunings (SPEC:300, :637).**
- Define the legal starts as the indices whose SW2 line fits the anchor's **and** the partner's window range with no edge turn. The generator can find them by simulation; they are contiguous.
- Count per side and direction, so N = their sum, not (W − 11) × 4.
- Or keep `g-switch` to standard / half-down tuning.
- §3.3's "W ≥ 14" holds in all tunings (W = 14–17), but the W = 14 example applies only to DADGAD and open G.

**M5. `drawVary` signature.** Pass the spec, or state that it parses kind, option, key, `ps` and `tu` from the item id. GSW2's table depends on the window.

**M6. The §4.2 N table (SPEC:312–320).**
- Replace "CH rungs | 8" with `ch-river` / `ch-arps` (CH4, CH5, GCH5, GCH6, BCH3).
- Add `ch-vamp` op 0 = 14 and GSW2 = (W − 11) × 4, or per M4.
- D5's "which **every** sounding take advances" should read "every sounding take of a kind with a draw table", as §4.2 says.

**M7. HS spelling in the build.**
- Set `ExpNote.spell` on every HS note. The default speller cannot write E♯, B♯ or C♭.
- Note that `harris-25`, the prerequisite scale, writes G♯m6-dim with a B major signature, so it shows F, not E♯. Either align it, or record the difference as accepted.
- Coach lines that name a note should use the same spelling.

**M8. §6.5 wording.** "No existing row changes" contradicts the bullet that adds `k-changes` to every row after `k-bebop-1`. Say "no existing `harris` value changes".

---

## Verified as stated (no action)

- `keyLadderPicks` `all` (:836), `per` (:846), `fresh` / `ranked` (:860–861); `justPassed` (:752); `KeyLadderOpts` (:795); the rotation `find` (stages.ts:476).
- `applyTake` (ladder.ts:108, :136); Drills.tsx:2240, :2253; the five callers.
- `Progress` (:87), `drillItems` (:137), `drills` (:455).
- `LINES` (levelTest.ts:214–232), `r()` (:63), `strandTakes` (:705), `testStart` cap (:757–760).
- Harris tiers in topLadder.ts:196 / :200 and RESEARCH-TOP-TIERS:473.
- BARRY-HARRIS-THEORY §3 (A♭m6 = A♭ C♭ E♭ F), §4 (D♭° = G°), §5 (Cm6-dim spelling, "first a chording tool").
- `MINOR_NAMES` / `keyName` (generate.ts:94–99); `six-dim-m` (:74); `h1-linear` op 1 and `harris-25` (:1729, :6366).
- §2.1's step and leap figures, reproduced independently.

## Open questions

None new. Q1–Q7 stand as written.
