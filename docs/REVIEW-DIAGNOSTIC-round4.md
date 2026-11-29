# Review: SPEC-DIAGNOSTIC-FEEDBACK v4, round 4 (2026-11-29)

An independent review of the spec only. It was checked against `redesign-v2` at 0808ad3d and SPEC-HOLISTIC-2 v18 on disk (the v19 10 % gate taken as given).

## Verdict: NOT CLEAN

v4 fixes round 3's S2, S3, S4, S5 and S7 and 11 of its 12 minor notes. S1 and S6 are fixed in structure, but each still leaves a gap:
- S1: the `sideLog` entry is not defined.
- S6: the channel has no mechanism behind it.

V12 (minor note 9) now contradicts both the code and the owner's continuous-practice decision. Three issues block CLEAN.

---

## Round 3 check

| # | Status |
|---|---|
| S1 | **Mostly fixed.** Credit never writes `cleanBpm` / `passLog`, `itemStatus` never reads `sideLog`, and `passedAt` is stamped only on a normal take. **Gap:** what goes into a `sideLog` entry, and what it anchors, is not defined (N3). |
| S2 | **Fixed.** `recordVoid` matches `recordDrillNow` (`progress.ts:1033-1057`): XP, `stats.days` / `xpByDay`, `takeCounts`, and the ledger via `book(…, q: 'edge', c: 0)` (`practice.ts:222-228`). `band: 'work'` is a real `Band` (`stretch.ts:14`). `noteTake`, together with `techResult` and `xpCounted: true`, avoids double counting (`App.tsx:2246-2257`). Small gaps are in minor notes 3–6. |
| S3 | **Fixed.** A void branch placed before `if (c0.ks)` (`coach.ts:421`) covers both coaches. `visitTakes` has no reader (`keyCoach.ts:737`), so holding everything else is safe. Leaving `ceiling` out keeps `withCeiling` from firing (`Drills.tsx` `coachNext`). |
| S4 | **Fixed.** (c) no readiness entry; (d) `toCell` reads as a void skip; amendment items 2 and 5. |
| S5 | **Fixed.** The `key` row is narrowed, the void-picker learner is added, and the 14-day rule has a fallback. One edge case is in minor note 1. |
| S6 | **Not fixed in mechanism (N2).** |
| S7 | **Fixed.** `genScale` keeps contrary for every type (`generate.ts:560-563`); `genArp` builds contrary (`:768-775`); the HT arpeggio level is at `:5905-5907`. The HT arpeggio slot count (12) adds up. |
| Minor 1–8, 10–12 | Fixed. The key-rotation gates re-derive: min(0.20, 0.35·0.45) = 0.157; 0.7·0.45 = 0.315; 0.5·0.45 = 0.225. |
| Minor 9 | **Regressed (N1).** |

---

## Substantive issues

### N1. V12 / B8 forbid the owner's auto-start on open briefs, and say the build agrees
V12 says: "A **full brief page never auto-counts-in** … In a flowing coach run, the **compact brief line** … auto-starts". B8 says: "full pages wait for Ready; the compact line in a flowing coach run auto-starts".

The code does the opposite. In a flowing run it is the **open** brief (the full card) that auto-starts:
- `briefAuto = !!briefAutoMs && autoStart && briefOpen …` (`DrillTake.tsx:859`), with the comment "Owner 2026-11-26: in a flowing run (the coach) a new task's brief is read, then the count-in starts by itself";
- the compact return auto-counts-in separately: `autoGo = autoStart && !briefOpen` (`:857`).

A builder who follows V12 would remove `briefAuto` and break the owner's 2026-11-26 decision. The coordinator's note says the opposite: keep the auto-start, and only the brief reopened after a void waits for Ready. The sentence "The Phase 0 build is consistent with this" is false.

**Fix.** Rewrite V12 and B8:
- "In a flowing coach run, an open brief auto-starts after `briefAutoMs`, and a compact return auto-counts-in, both as today (owner 2026-11-26).
- Outside a flowing run, an open brief waits for Ready.
- **Only the page reopened by `reopen(kind)` after a void never auto-starts.** That needs a per-brief no-auto flag on `BriefProp`, because `briefAuto` reads only the `briefAutoMs` prop."

§5.3's `useBriefGate` row and §6.1's hands-free bullet already say this.

### N2. The channel after a void or Show me has no mechanism, and a void alone already spoils "fresh"
- **`shownIds` does not change the channel.**
  - `takeChannel({ shown: true })` returns `defaultChannel(drill, st)` (`channelPlan.ts:134`).
  - `defaultChannel` decides `first = !st || !st.takes` (`channel.ts:22`).
  - A void writes no take, so after Show me the next take of a reading family is still `page-sight`, and that of an ear family is still `ear-fresh`.
  - `channelOf` passes `shown` only when `pres` exists (`Drills.tsx:1755`). Otherwise it calls `defaultChannel` directly.
  - `onHeard` (cited in §6.1) is the improvised-notes callback (`DrillTake.tsx:784`, `setHeard`), not a "heard" mark.
  - So `diag-show-channel` cannot pass as specified.
- **A void without Show me has the same leak.**
  - A voided first take of an ear or reading family has already given a full hearing or a full read.
  - The retake is still recorded `ear-fresh` / `page-sight`, because `takes` is unchanged.
  - Today a failed take moves the channel to `-known`. A void must do so too.
- **The level test re-offers the same material.**
  - Reading rungs are fixed level, key and spec (`levelTest.ts:63`, `READING` at `:191`). R9's re-offer is a second read of the same piece, and it is graded as sight-reading.
  - The cases that can void on a sight-read (`hands-missing` / `hands-other` on a two-hand piece) also fail D3(1). Reading only one staff at sight is a reading limit, not a misread task.

**Fix:**
- Add a "looked" mark: a per-run set, or `ItemState.lookedAt` written by `recordVoid`. Set it on **every void** and on Show me / Listen.
- `defaultChannel` takes `first = !st?.takes && !looked`.
- In reading families (`READ_FAMILIES`), on `page-sight` / `ear-fresh` first takes, and in the level test's reading section, every case is **G**. So there is no void and no re-offer of seen material.
- Extend `diag-show-channel`: after a void, with no Show me, the retake channel is `-known`.

### N3. The `sideLog` entry is undefined: verdict, anchors, readers
- **Verdict.** R6(a) re-grades, then (b) "credit appends `{ at, bpm }`", with no condition on the re-grade.
  - v1's rule ("toward the warm half, if the grader's verdict is clean at ≥ 95 % of the sibling's target") has been lost.
  - The trace carries `credited.verdict`, but the log does not.
  - A builder may append `almost` / `not` re-grades, which the H9 evaluator then counts as "counted clean takes".
- **Anchors.** HOLISTIC's cold half keys off the first clean take at ≥ 95 % of target (`firstTargetAt` / `firstTargetDay`, ≥ 8 h, later day, v18 l.179). The spec does not say whether a side entry at target sets that anchor.
  - If it does, credit starts due-check offers, which is planner movement and against R6(f).
  - If it does not, say so.
- **Readers.** R6(e) displays "also played (side)" from `sideLog`. That is a second reader, so `diag-credit-side`'s "exactly one reader" grep fails once (e) is built.

**Fix:**
- Append only when the re-grade is `clean` (store `v: 'clean'`, or append clean entries only), in the sibling's units, and never after "Slower".
- Side entries never set `firstTargetAt` / `firstTargetDay` / `established`. The cold-half clock starts only on a normal take.
- The test checks one **measurement** reader plus the display.
- Cap `sideLog` like `PASS_CAP` (`drillMerge.ts`).

---

## Minor notes
1. **One take can make two void skips (the intended cell and `toCell`) in one area.** The second then reads as warm-first under §5.4(g), so the honest learner's first misread costs a miss, against "keeps the free first misread". Count the 14-day allowance **per diagnosed take** (it covers every skip that take creates), and state the order.
2. **`toCell` sounding in Phase 1b.**
   - R3 is in 1b, but `recordVoid` comes in 1c, and graded + line takes go through `recordDrill`. Name the write that sets `toCell`'s `lastSoundAt` (for example `store.markSound(ids, at)`).
   - Also state that a graded + line case may spend another cell's due check only once it meets the void stage's precision. At the line stage, up to 10 % of fires can be false.
3. **`recordVoid` for an intended item with no `ItemState`** (a first take): skip `lastSoundAt` / `activeMs` (no `takes: 0` state). Take `skill` / `key` for `book` from `drill.spec`.
4. **`activeMs` without `takes`** skews `keyMatrix.ts:83` (`activeMs / takes`, seconds per take). Keep void time in the ledger and `bandMs` only, or add a `voidMs`.
5. **`techResult`** counts voids in `total` with no clean, so the session's first-try share (teacher view) drops. Pass voids separately, or leave them out of `total`.
6. **`BandReason`** (`stretch.ts:17`) needs a `'void'` member, since the spec's `reason: …` is unspecified.
7. **R9:** read `voided ?? []` so that a level test saved before the build resumes ("never lose progress").
8. **The key session after a void:** `probe` / `warmLeft` are held, so the retake is labelled a cold open or probe although the cell was just sounded. Mark the take kind as warm (the trace's `cold` is already correct through `fgDay.sounded`).
9. **R6(a) outside the key session:** define `per = notesPerBeat(intended)` so the one formula covers both paths.
10. **The generic coach void** returns `end: false` even when `timeUp`. Return `end: timeUp`.

## Answers to the brief
- **Can every guard test be met?**
  - `diag-show-channel` cannot be met (N2).
  - `diag-credit-side`'s one-reader grep conflicts with R6(e) (N3).
  - Everything else, yes.
- **Gaming or leaks:**
  - non-clean side entries in the warm half (N3);
  - fresh channels after a void, and a second sight-read in the level test (N2).
  - Void gaming is bounded by the 14-day rule and the harness.
- **Legitimate loss:**
  - the auto-start of open briefs (N1);
  - the honest first misread when one take makes two skips (minor note 1).
- **Buildable without guessing:** after N1–N3, yes.
