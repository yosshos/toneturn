# SPEC-ETUDES v0.5 (2026-12-19): Études as a sub-area of Repertoire on the classical track; the variety rule; the board evidence; the L5–L7 catalogue fill; a track filter in Drills

Doc status: draft — owner accepted every default 2026-12-18; v0.4 applies the owner decisions of 2026-12-19 (the Repertoire-style variety rule, the shared next-need engine); v0.5 builds the later decision of 2026-12-19 (Études inside Repertoire, §14); spec-check (Steps 0–1) done in v0.3, red team pending (2026-12-19)

- **v0.5 (owner 2026-12-19, built)** supersedes "Études is an area" wherever this spec or v0.4 says it (§0, §2, §4, §8, §9, §13). Études is a sub-area of Repertoire on the piano's classical track (Repertoire › Pieces + Repertoire › Études); the Repertoire level needs both at each level; there is no Études area, no Études share, no Études card or topic in Drills. See **§14**.

- **v0.4 (owner 2026-12-19, built)** supersedes the two sub-areas wherever this spec names them (§0, §2.2, §3.1–§3.4, §5, §12). See **§13** for the rule as built:
  - Études is ONE area with no sub-areas (its one row has the area's own id, as Comping and Sight-reading). The Finger work and Chords & hands rows, their per-part levels and the family → part default table are deleted.
  - The variety rule, the Repertoire way: Levels 0–2 ask one learned étude per level (any kind); from Level 3 two per level, of contrasting kind (one 'fingers', one 'figures'). The étude's `part` stays only as the internal tag of that contrast check.
  - Pass counts and the frozen pass rules are unchanged: a clean whole run at target, like a piece; no round.
  - The next level's need is named by ONE engine shared with Repertoire (§13.2).
- **v0.2** made the owner's direction of 2026-12-18 the main proposal: Études is an area of its own on the classical track, separate from Repertoire and Technique, and it counts toward the classical course level. v0.1's "one of the 3 Repertoire pieces is an étude" stays as the fallback (§7). v0.2 also added the Drills track filter (§8).
- **v0.3** is the spec-check pass (§12). It fixed 13 holes from the checklist pass and the coordinator's 21 red-team findings (§12.7), each marked "(v0.3)". The four that would have broken the build:
  - `TierChecks.need = 1` alone never gives 1: the rank's fix 1 raises it to 2, and the keys union asks for 2 keys (§3.1);
  - `control` is not an étude family (§2.2);
  - a half-learned étude would have counted as a whole level (§3.1);
  - the old étude "learned" (two runs on two days) was still alive in `etudeTransfers` (§4.2).
- Board facts were checked against the official syllabus PDFs where marked [V].
- §12.6 lists 6 new owner questions, each with a default. Q-D (per-level latch), Q-E (Hanon head start) and Q-F (at target only) adjust accepted defaults.
- No app code.
- Build step 1 is a mockup (§5.6, §8.4).

Docs only. Code references are to commit `a7ba42e51` (redesign-v2):
- `src/engine/subAreas.ts` (`SUB_AREAS`, `SUB_SCOPE`, `areaInTrack`, `firstLevelOf`)
- `src/engine/areaMap.ts` (`AREA_ROWS`, `DA_SHARES`)
- `src/engine/progressModel.ts` (`isCounted`, `majorityLevel`, `majorityNeed`)
- `src/engine/axisRank.ts` (`tierTest`, `TierChecks.need`, `XFER_WEIGHT = 0.5`)
- `src/engine/repertoireArea.ts`
- `src/engine/library/transfer.ts`
- `src/engine/library/schema.ts` (`etudeFamilyOf`)
- `src/engine/styles.ts` (`TRACK_OF_FAMILY`, `TRACK_OF_LEVEL`, `trackOfLevel`, `trackOfTag`)
- `src/engine/tracks.ts` (`stepTrackTag`, `itemTrack`)
- `src/engine/registry/index.ts` (`TRACK_DEFS`)
- `src/ui/ClassicalLibrary.tsx`, `src/ui/EtudesCard.tsx`, `src/ui/Drills.tsx`
- `tests/trackTags.test.ts`

Inputs:
- SPEC-REPERTOIRE-READING v1.1 (§2.6, §2.9, D5)
- SPEC-TRACKS v0.7
- SPEC-PROGRESS-MODEL (§2.3)
- AUDIT-TECH-CANON §5–§6
- CLASSICAL-CATALOGUE-2026-12-01 §3

Markers: [V] = verified this session (source and quote given). [V2] = secondary source. [U] = unverified. [J] = my judgment.

## תקציר בעברית

- **ההצעה הראשית:** אטיודים הם תחום (area) נפרד במסלול הקלאסי. הוא נפרד מרפרטואר ומטכניקה, ונספר ברמת הקורס הקלאסי במקום ליווי ואלתור, שהם תחומי ג׳אז בלבד.
- **שני תת-תחומים:**
  - עבודת אצבעות, מרמה 0;
  - אקורדים וידיים, מרמה 3.
- **מה נדרש ברמה:** בכל רמה, אטיוד נלמד אחד בכל תת-תחום שנדרש. זה בדיוק "שני אטיודים מנוגדים טכנית" של RCM מרמה 3.
- **קשר לטכניקה:** האטיוד נותן גם קרדיט חלקי לטכניקה, בלי שער כפול.
- **ג׳אז ופופ:** התחום לא בסט שלהם.
- **מתי נספר:** רק אחרי שהקטלוג ממלא את רמות 5–7.
- **ב"תרגילים":** סינון לפי מסלול: הכול / קלאסי / ג׳אז / משותף.
- **פער:** במסלול הקלאסי יש רק 42 תרגילים ייחודיים. סולו·בס וסולו·מנגינה באקורדים כמעט ריקים לקלאסי.

## 0. Summary

1. **The area.** `etudes` ("Études", name open) is one piano area. It is **O-classical**, the mirror of Comping and Improvisation, which are O-jazz.
   - It has two sub-areas: **Finger work** (required from L0) and **Chords & hands** (required from L3).
   - Level t = one learned étude per required sub-area, credited at tier ≥ t.
   - So L0–L2 need 1 étude and L3–L8 need 2 technically contrasting études. This copies RCM's 1 → 2 step [V].
2. **Course level.**
   - Classical counts 8 areas today and 9 with Études. The strict majority stays 5 (⌊9/2⌋+1), so adding the area never makes a level harder.
   - Jazz counts 10 (need 6). Full symmetry needs a second classical-only area (§4.3, Q2).
3. **One home per item.**
   - In the classical track an étude is evidence of the **Études** area, not a Repertoire piece.
   - It also gives Technique the existing capped transfer credit (0.5, never alone). Neither area requires the other.
4. **Counted only when it can be fair.**
   - The area is counted once every level L0–L8 has ≥ 3 études per required sub-area.
   - Today L5–L7 have 0–2. The fill in §6 comes first.
5. **Jazz and pop** never see it in their area set. Études stay open in the library (no locks).
6. **Drills track filter:** All · Classical · Jazz · Shared, one engine over `stepTrackTag`. Every piano step is tagged: 1 023 steps; 0 untagged.
   - Classical-specific: 42.
   - Shared: 324.
   - Jazz: 643.
   - Classical Solo · bass and Solo · chord melody are nearly empty (§8.3).

## 1. Board evidence (add vs substitute)

| Board | Pieces per grade/level | Études | Add or substitute | Weight |
|---|---|---|---|---|
| **ABRSM** Piano 2021 & 2022 (G1–8) [V] | 3, one each from lists A, B, C | none required. Studies appear as **options inside List A** | substitute (optional) | each piece 30/150; scales 21/150 |
| **RCM** Piano Syllabus 2022 [V] | Prep A–B: 3. L1–7: 3. L8: 4. L9: 4 [V2]. L10: 5 | Prep: 0. **L1–2: 1. L3–10: 2, "technically contrasting"** | **add**, as their own section under Technical Requirements | repertoire 56/100 (memory included). Études 12/100 and technical tests 12/100 |
| **RCM ARCT** Performer [V] | 6 selections, lists A–F | 1 concert étude (List F) | inside the repertoire | 10/100; from memory |
| **Trinity** from 2023 [V] | 3 (22 each), or 4 on the repertoire-only digital pathway | none. Technical work = scales **plus 2 exercises from different groups** | exercises add, inside technical work | technical work 14/100 |
| **AMEB** Piano (Comprehensive, 2019) [V2] | Prelim–G4: 3 list works + 1 own choice. G5–8: 4 list works. Extra Lists at G2–7 | studies are part of "Studies and Pieces". **Which list, and whether a study is compulsory: [U]** | substitute | [U] |

### Quotes and sources (each quote is under 15 words)

**RCM** [V], Piano Syllabus 2022 (https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf):
- Level 1, p. 18: "Etudes: one etude from the Syllabus list". Technical Requirements are 24 marks, split 12 / 12.
- Level 3 and later: "Students must prepare two technically contrasting etudes from the following list."
- p. 7: "Etudes do not need to be memorized."
- Levels 1–10 may swap one étude for a popular selection.
- ARCT: "List F: Concert Etudes".
- L9 comes from Da Capo's guide [V2] (https://dacapomusic.ca/rcm-piano-exam-mark-guide/).

**ABRSM** [V] (https://www.abrsm.org/sites/default/files/2023-09/piano-2021-2022-syllabus-rev-sep-2020-final.pdf):
- "List A pieces are generally faster moving and require technical agility."
- Marks: 3 × 30, scales 21, total 150.
- Studies listed in List A include:
  - G4: Kabalevsky *Etude* Op. 27/3; Heller Op. 45/2.
  - G5: Heller Op. 47/15.
  - G6: Burgmüller Op. 109/10.
- The list each study belongs to was read from the order of the syllabus layout [J]. Later syllabi: [U].

**Trinity** [V] (https://trinitycollege.com/resource?id=9079):
- "Exercises are specially composed short pieces".
- "Candidates choose and perform two exercises (selected from different groups)."

**AMEB** [V2] (UWA notes, https://www.uwa.edu.au/schools/-/media/Faculties/FABLE/Docs/AMEB/NEW-Piano-Syllabus-notes-and-FAQS.docx):
- "Section Two: Studies and Pieces and Extra Lists".
- The AMEB grade pages refused automated access.

**What this means for the area.**
- RCM is the one board that gives études **their own section, beside repertoire and technical tests**. That is exactly an area of their own.
- Its per-level rule (1, then 2 technically contrasting) is the natural per-level count. It becomes the two sub-areas (§3).
- ABRSM and AMEB fold studies into the piece lists. That is the fallback model (§7).
- No board asks for more than 2 études a level.

## 2. The area in the one engine

### 2.1 Registry row (`AREA_ROWS.keys`)

`A('etudes', 'Études', 'Studies that train one technique inside real music', 'אטיודים: יצירות שמאמנות טכניקה אחת בתוך מוזיקה')`

- It sits between Technique and Touch in the display order.
- It has no drill families. Its exercises are library études: `type: 'etude'`, instrument piano.
- `PianoAreaId` gains `'etudes'`.

### 2.2 Sub-areas (`SUB_AREAS`, `SUB_SCOPE`)

| Sub-area | Hebrew | Families it takes (`etudeFamilyOf`) | first | keyKind | scope |
|---|---|---|---|---|---|
| `etfingers` "Finger work" | עבודת אצבעות | `fingers`, `scales`, `advanced` (velocity, scales, repeated notes, trills, double notes, octaves, leaps) | 0 | `outside` | `{ kind: 'O', track: 'classical' }` |
| `etfigures` "Chords & hands" | אקורדים וידיים | `arpeggios`, `k-indep` (broken chords, arpeggios, independence, counterpoint, cross-rhythm) | 3 | `outside` | `{ kind: 'O', track: 'classical' }` |

- The mapping is one table, `ETUDE_SUB: Record<EtudeFamily, 'etfingers' | 'etfigures'>`, keyed by `ETUDE_FAMILIES` and read through `etudeFamilyOf`. There is no second classifier. A test checks that every member of `ETUDE_FAMILIES` has exactly one row.
- **(v0.3) `control` is removed from the table.** `ETUDE_FAMILIES` (`schema.ts:120`) is `fingers, scales, arpeggios, advanced, k-indep`, so `etudeFamilyOf` can never return `control`. A voicing or cantabile study gets its family from its other tags. A study with only a voicing tag fails `metaErrors` today, so none is in the library. Adding `control` would move existing études between families; that waits for a reason.
- (v0.3, red team 5) **The part is explicit per étude, not derived from tag order.**
  - Each piano étude's library meta gets `part: 'fingers' | 'figures'` and an explicit `family`, set and hand-checked by the content agent. `ETUDE_SUB` only proposes the default part for a new étude.
  - `ETUDE_FAMILIES` gains `control` (cantabile, voicing) and `accomp` (Alberti, LH patterns). Their default part is Chords & hands.
  - `metaErrors` fails a piano étude with no `part`.
  - Because family and part are explicit, adding the two families moves no existing étude. A one-time diff lists the étude whose tag order would have changed its family.
  - The note above on `control` is superseded by this.
- (v0.3) Both rows set `gates: true`, `keyKind: 'outside'`. Rows are needed in:
  - `SUB_MODES` (`subAreas.ts:92`, presentation modes: the piece coach);
  - `levelReq.ts:145 COMBO_NA`: the parts are not a combination demand, so they go in the set beside `pieces`;
  - `ROW_CITE` / `levelReqTable`: the cite "RCM études 1 / 2".
  - `subAreaLevels.ts KNOWN_EMPTY` gets **no** rows: `requiredSubs` skips `keyKind 'outside'`, and the latch (§2.3) handles empty levels.
  - `tests/calibCells.test.ts` must list the two parts as outside the drill-cell check. Without it, `firstLevelOf` returns null and the sub-area is never required.
- Adding an O-classical row is new in kind. `areaInTrack` and `subInTrack` already read `SUB_SCOPE[sub].track`, so no special case is needed.
- `tests/trackTags.test.ts`'s "classical never O" check must allow O-classical rows. That is a deliberate change, recorded here.

### 2.3 Area status and counting

- `isCounted`: the area counts when the classical track is in the learner's set. Otherwise it is `outOfTrack` and never counted (the existing path).
- (v0.3, red team 7) **A per-level latch replaces the all-or-nothing "opens later" gate.** `opens-later` freezes the rank, hides the bar, and could flip back.
  - The area is counted from the build.
  - Its rank is capped at `ETUDE_OPEN_TOP`: the highest level L such that every level 0..L has held the choice floor (§3.3).
  - Counting a low area never lowers a course level: `majorityNeed(9) = 5 = majorityNeed(8)`, and `courseHW` / N_last hold the shown level.
  - **At the cap,** the bar reads "Level 4 études are being added" (one line, no number). The parts' progress below the cap shows normally.
  - Records above the cap are kept (sticky `rep:`), and they count the moment the latch rises.
  - Today `ETUDE_OPEN_TOP = 3` (§3.3).
- (v0.3) `isCounted` gets the same piece-source guard that Repertoire has: `etudes` counts only on a course where `pieceInstOfCourse` is set and the area is in `AREA_ROWS`. Today that is keys only.
- (v0.3) **No round.** `roundKindOf` returns null for `etudes` as for `repertoire`, and `promote()` runs with `noRound`. `tests/areaMeasure.test.ts am-one-round` must list it.

### 2.4 Daily allocation (`DA_SHARES.keys`)

- Add `etudes: [0, 10, 0]`: jazz 0, classical 10, pop 0.
- The classical column is re-based: Repertoire 25 → 18, Technique 22 → 19 [J]. The column total is unchanged (98 today; the shares are weights, not per cent).
- (v0.3, red team 6) **Allocation details.**
  - **From the build.** The share applies from the build, not from the latch: practising études is useful before every level counts. Only counting is latched.
  - **Floor.** The Études block is at least one piece-coach stage (the existing Repertoire block floor). With no étude started, the block offers the first étude in the §3.4 order.
  - **Two tracks.** A learner with both tracks gets the per-track weighting of SPEC-WORKOUT-SUBAREA §2.2, so Études = 10 × the classical weight. Jazz only: 0.
  - **No drill host.** `areaMap.ts:398` maps an area with no dose to `matrix`. `etudes` must be mapped explicitly, as below.
- (v0.3) The block's host is the piece coach. `dailyAllocation.ts` maps `id === 'repertoire' || id === 'etudes'` to `AxisHost` `'repertoire'`, so there is no new host.
  - The block serves the current étude: the first one in the §3.4 order, or a `refresh` étude (§12.1 item 5).
  - `daGolden` must be re-recorded once for this change, and the re-record noted in the commit (churn log).

## 3. Levels and steps inside each level

### 3.1 What counts at level t (one engine, one named option)

- **What counts.** At level t, one learned étude **per required part**, credited at tier ≥ t. There is no key condition: one étude has one key, and RCM asks for no key spread [J].
- **(v0.3, red team 1–2) The named rank option `TierChecks.parts`.** It is read by the one `tierTest`, beside `character`, `memory` and `solos`, and is not a second scorer.
  - **Why `need = 1` cannot do it.** `tierTest` runs with `RANK_FIX`, whose fix 1 (`minTwoExercises`, `axisRank.ts:194`, `sim/rank.ts:300–318, 379`) makes `need = max(2, …)`. `rankRange` groups tiers until it holds ≥ 2 exercises. `needKeys = min(2, keyUnion(avail))` asks for 2 keys. And the existing part checks are key-based (`keyState.ts`) or skip the piece kind (`levelBar.ts`), so they cannot enforce parts.
  - **The option.** `parts?: { of(exerciseId): string | null; requiredAt(t): string[] }`, with the condition `'parts'` in `AxisCondition`. When set, at tier t:
    - `need = requiredAt(t).length`: 1 at L0–L2, 2 at L3–L8;
    - `needKeys = 0`;
    - `rankRange` keeps the tier's own range (no ≥ 2 grouping; `rankRange` reads the same option);
    - `partsOk`: for each required part p, there is a non-transfer record r with `of(r) = p` and `r.tier ≥ t`;
    - `core` also needs `partsOk`;
    - `tierGaps` / `missing` gains `'part'` with the missing part's id. The bar then names it ("Next: Level 3 · an étude for chords & hands").
  - Absent means today's behaviour, so every other area is unchanged.
  - Tests:
    - one learned étude per required part ranks t;
    - two études of the same part do not rank L3;
    - the same pass set without `parts` behaves as today.
- **Credit flows down.** An étude credited at L5 also stands for L3 and L4 (`creditDown: true`, as Repertoire and tunes).
- **Learned** has the one definition (§2.5 / D5): one clean whole run. In code this is `repState.ts`:
  - `runOk` is coach.ts's predicate: 95 % clean, no stop, at most one restart (owner 2026-12-14);
  - `learnedU` takes the best single qualifying run that covers the whole span (bars 0..end).
  - Sections played as separate takes never make the run.
- **(v0.3, red team 12, 14) At target, whole, real.** The Études record `rep:<pieceKey>` (`repPassOf`) is built only when all three hold:
  1. **Whole.** `RepState.u !== null`: a whole-piece run, or a teacher's "Mark learned". `repStateOf`'s half-learned credit (λ ≥ `PARTIAL_MIN`, `repState.ts:83`) never counts here. With a verified label, round(L − 0.5) = L, so half an étude would be a free level.
  2. **At target.** u ≥ 1 (owner 2026-12-13: "one clean whole run at target = learned"). The credited tier is then `creditedTier(1)` = the label (− δ). A slower clean run is a coach step (§3.4), shown as progress, never a lower-tier Études record. Études is a 1–2-piece area, so it must not be the cheapest one.
  3. **Real.** The étude has ≥ `ETUDE_MIN_BARS` = 16 bars [guess] and ≥ `ETUDE_MIN_NOTES` = 150 notes [guess]. Its label is verified, or within 1 level of the piece model (`pieceDifficulty` `levelAtTarget`); otherwise it counts at min(label, model). The content agent lists every étude that fails.
- **No promotion round.** This is the same owner decision as Repertoire (2026-12-18): ready is the level.
- **No memory requirement** (RCM [V]).

### 3.2 The area row

`etudesRow(course, axis, src)` sits in `progressView.ts` beside `repertoireRow`, with the same pipeline and no scorer of its own:
1. **Inputs.** `repAreaInputs` gives the étude records (the §4.1 split, the §3.1 at-target filter).
2. **Rank.** One `axisRankStageA({ conditions: ['parts'], tierChecks: { parts }, creditDown: true, … })`, capped at `ETUDE_OPEN_TOP` (§2.3).
3. **Level.** `promote({ …, noRound: true })` → `promotedCore` → `instrumentAreaLevel`.

The parts' shown levels come from `subAreaCore` on one part's records with `parts` restricted to that part. `subLevelsOf` routes `etfingers` and `etfigures` there, as it routes `standards`.

| Level | Required | Études for the level | Board anchor |
|---|---|---|---|
| L0–L2 | Finger work | 1 | RCM L1–2: 1 étude [V] (RCM Prep has none; our L0 asks 1, [J]) |
| L3–L8 | Finger work + Chords & hands | 2, technically contrasting by construction | RCM L3–10: "two technically contrasting etudes" [V] |

### 3.3 Choice floor and the per-level latch

- **Choice floor.** At each level, each required part needs ≥ 3 études labelled at that tier (`ETUDE_CHOICE_MIN = 3` [J]), so the learner always chooses.
  - Only classical-track études count toward it: `period !== 'jazz-roots'`. That excludes Joplin's *School of Ragtime* (red team 4).
- **The latch, `ETUDE_OPEN_TOP`** (v0.3, replaces the v0.2 all-or-nothing gate; see §2.3). It is the highest L with the floor met at every level 0..L.
  - It is a catalogue constant that only rises.
  - Tests:
    - (a) the floor holds at every level ≤ `ETUDE_OPEN_TOP`;
    - (b) `ETUDE_OPEN_TOP` ≥ the value frozen in the test file. Lowering it fails CI, so a retired or relabelled score must be replaced before release.
  - The owner's "count only when every level holds ≥ 3" becomes "count each level once it holds ≥ 3". It is never harder for any learner (§2.3). **Owner check: §12.6 Q-D.**
- **Counts today**, exact (v0.3). One throwaway count file was run twice with the real `etudeFamilyOf` and the tiers from `repertoireArea.libraryExercises('piano')`, and then deleted.
  - Hanon is removed (20 items), and so are the 6 Joplin jazz-roots items.
  - Of the 107 non-Hanon piano études, 101 are in the classical periods.
  - Families (all 107): fingers 42, arpeggios 21, advanced 17, scales 14, k-indep 13.
  - v0.2's regex approximation was off at L2, L3, L4, L6 and L7.

| Level | Finger work | Chords & hands | Floor met? |
|---|---|---|---|
| L0 | 10 | 5 | yes (Chords & hands not required) |
| L1 | 27 | 3 | yes |
| L2 | 15 | 10 | yes |
| L3 | 9 | 8 | yes |
| **L4** | **0** | 3 | **no** (all 6 Finger work études at L4 were Joplin) |
| **L5** | **0** | **1** | no |
| **L6** | 3 | **1** | no (Chords & hands) |
| **L7** | **0** | **0** | no |
| L8 | 3 | 3 | yes (exactly) |

- So `ETUDE_OPEN_TOP = 3` today.
- The minimum fill (§6) is:
  - L4: Finger work +3;
  - L5: Finger work +3, Chords & hands +2;
  - L6: Chords & hands +2;
  - L7: +3 in each.
- With the §6 margin of 5 per part and +2 where a level sits exactly on 3 (L4 and L8 Chords & hands), that is about 27 études.
- The counts above use today's tag-order families. After the explicit per-étude part (§2.2, red team 5), the content agent recounts.

### 3.4 Steps inside a level (the one coach)

1. **Choose.** The level's études are offered in this order:
   - the part still missing first;
   - (v0.3) start level: max(area level + 1, course level − 1) for a placed learner [J]. Above `ETUDE_OPEN_TOP` the études are still offered; their records wait for the latch;
   - inside it, the family where the learner's Technique is weakest (`needOf`);
   - then easiest first (`pieceFacts.d` at the label tier).
2. **Learn.** The staged piece coach runs untimed first, then up the tempo ladder (rubato-then-tempo; tempo-step inputs). This is unchanged.
3. **Steps.** The tempo rungs are the steps inside the level: progress shown as "clean at 80 % of the target tempo". (v0.3, red team 12) In Études a slower run credits nothing: only a whole clean run at target counts (§3.1). The Technique `xfer:` cells still credit the passages at their tempo, as today.
4. **Learned.** One clean whole run at target counts the étude for its sub-area. Its `xfer:` cell counts for Technique (§4.2).

## 4. Relations: Repertoire, Technique, course level

### 4.1 Repertoire

- In the classical track, `repertoireArea.libraryExercises` and `repAreaInputs` skip `type: 'etude'`. An étude has one home, the Études area (SM §3.0, "one area per family").
- (v0.3) The skip applies **on the keys course only**. Guitar études (Carcassi, Sor, Kníže, Mertz) stay Repertoire pieces until guitar has its own Études area (§12.2 item 7). `etudeFamilyOf` returns no family for guitar.
- (v0.3, red team 10) **Piano only.** `libraryExercises` caches by instrument (`LIB_EX`, `repertoireArea.ts:56`). With a track-dependent skip, the cache key becomes `${inst}|${track ?? '-'}`.
- (v0.3, red team 19) **Touch and Time.** An étude remains a piece for `pieceTouchUnits` (Touch) and for the piece's Time evidence, as today: one take feeding several areas is the §2.9 (b) precedent. Only the Repertoire record moves.
- (v0.3) In the jazz track nothing changes: a classical étude was never a jazz Repertoire piece (`repIn` keeps periods for classical only).
- (v0.3) **Stored records.** Learned études already have `rep:` records stored under the `repertoire` axis.
  - `etudesRow` reads them from there: a stored `rep:` record whose library item is an étude.
  - `repertoireRow` drops them in the classical track (the M8 rule: a record counts only in the area it counts in now).
  - No record is rewritten.
- (Owner decision 2026-12-19, closed) **Does a learned classical étude also count in Repertoire? No.** One home per piece (like ABRSM): a learned étude counts only in Études. The Repertoire level stops counting it; the "My pieces" list still shows it. The temporary switch `REPERTOIRE_KEEPS_ETUDES` is removed; `repertoireSkipsEtudes` is the only behaviour.
- Repertoire stays: 3 pieces, ≥ 2 keys, character from L2, periods from L4, no round.

### 4.2 Technique: one path, no double gate

1. **Single source.** The étude's Technique credit is the existing §2.9 (b) transfer record. Its main span gets a hand-checked `techSpans` entry tagged with its `etudeFamily`, and its clean takes make the `xfer:<family>:<tier>` cell.
2. **Weight and limits are unchanged.**
   - The weight is `XFER_WEIGHT = 0.5`.
   - It never stands alone at a tier (`atT` / `drillIn`).
   - One cell per family per tier.
   - So an étude can never raise Technique by itself.
3. **No gate either way.**
   - Technique never requires an étude.
   - Études never require a Technique level or a drill pass.
   - One take feeding two areas is the existing precedent (§2.9 b: the piece, the transfer cell, and Time).
4. **Retire the second layer.** `etudeTransfers` and `transferOf` go. `EtudesCard` reads the `xfer:` records.
   - (v0.3) This matters for more than tidiness. `EtudeTransfer.learned` is `plan.done`, which its own comment calls "two clean full runs on different days". That is the "learned" rule the owner retired on 2026-12-13, still alive.
   - After the change, the card's "carries into the technique" line reads `transferPasses` for the étude's family. Its learned state reads `repStateOf`.
   - §12.4 lists the full delete list.

### 4.3 Course level (strict majority, `majorityLevel`)

- **Classical:** counted areas go from 8 (Technique, Touch, Time, Harmony, Solo, By ear, Sight-reading, Repertoire) to 9. `majorityNeed(9) = 5 = majorityNeed(8)`, so the course level is never harder. An Études level at or above the others can lift it.
- **Jazz:** 10 areas; need 6. No change.
- **Symmetry.** The jazz-only areas are 2 (Comping, Improvisation). The classical-only area is 1. Exact symmetry (10 and 10) needs a second classical-only area. Q2 offers the choices.
- **High-water.** `courseHW` and `N_last` keep a shown course level from falling when N grows (`nextCourseHW` holds L under both N values).

## 5. What each learner sees

1. **Classical (alone, or with jazz).**
   - Études appears in the area list, with its two sub-areas.
   - It is counted from the build, its level capped at `ETUDE_OPEN_TOP` (§2.3). At the cap, the bar line reads "Level 4 études are being added".
2. **Jazz only.** (v0.3, red team 20: the piano has no pop track; the DA's third column is unused on keys.)
   - The area is not in their set (`areaInTrack` false). It is not in their level list and not counted.
   - Études stay open in the library (no locks). They earn XP and the Technique transfer only.
3. **Library (`ClassicalLibrary`).**
   - The Pieces / Études type filter stays.
   - An étude row shows a text tag: "Étude · Finger work" / "אטיוד · עבודת אצבעות".
   - The legend gets one line: "Étude: a study for one technique; it counts in Études and helps that technique".
4. **Level bar.** It names what is missing in one line: "Next: Level 3 · an étude for chords & hands". Never "0 études".
5. **`EtudesCard`** (Drills → Technique) becomes the area's list, grouped by sub-area. Fix: it currently labels `e.level` with "שלב / Stage". It must use "רמה / Level".
   - (v0.3) It **moves out of the Technique slot.** `Drills.tsx` mounts it at `afterArea === 'technique'` (lines 1846 and 1862), which would give études two homes on screen.
   - In the classical track it renders in the Études area's own slot.
   - In the jazz track it stays a plain list under Technique, titled "Études (technique in real music)", because there the étude feeds only the Technique transfer.
   - The card shows only piano études (`etudeFamily` set), as today.
6. **Mockup and screenshots.** Build from a mockup, `docs/mock-etudes.html`: the area card, the library rows, the legend, the bar, at 390 and 1280 px, Hebrew and English. Each set gets critical screenshot review.

## 6. Catalogue plan: fill L4–L7 (raises the latch)

- **Target.** At least 5 per sub-area at L5, L6 and L7 (floor 3, plus margin). (v0.3) Also +2 Chords & hands at L4 and at L8, which sit exactly on the floor (§3.3 exact counts).
- (v0.3) The owner's "stop the piece hunt; the current list is the list" (2026-12-14) is superseded for études by the owner decision of 2026-12-18 (the fill is accepted). Pieces stay closed.
- **Rights.** US public domain only, under the owner rule: published before 1929 in the US, or otherwise US PD.
- **Composition.** No Claude-composed music.
- **Pipeline.** `imslpOmr.ts` / `scanChecked.ts`. Mutopia has no Heller.

| Set | First publication | Likely levels | Sub-area | Status |
|---|---|---|---|---|
| **Czerny Op. 299**, Nos. 4–40 | "1833 or earlier (Nos.1–30)", Schlesinger / Diabelli; Nos. 31–40 1838, Diabelli [V IMSLP] | L5–L8 | mostly Finger work; some Chords & hands | first choice |
| Burgmüller Op. 109, 18 Études | 1858 [V IMSLP] | L5–L7 | both (velocity, tremolo, legato) | No. 10 on ABRSM G6 2021–22 [V] |
| Burgmüller Op. 105, 12 Études | 1854, Schott [V IMSLP] | L4–L6 | both | |
| Heller Op. 47 | **1849**, Schlesinger [V IMSLP]. Catalogue §3 says 1844 [M]: correct it | L4–L6 | Chords & hands (cantabile, rhythm) | No. 15 is in the library |
| Heller Op. 46 | earliest scan ca. 1845 [V scan date; first publication U] | L4–L6 | Chords & hands | 19th century: US PD |
| Heller Op. 45 | IMSLP "1845?" [V field; date U] | L3–L5 | Chords & hands | No. 2 on ABRSM G4 [V] |
| Czerny Op. 849 | 1856, Leduc [V IMSLP] | L4–L6 | Finger work | |
| Czerny Op. 740 | 1844, Mechetti [V IMSLP] | L7–L8+ | both | |
| Cramer–Bülow, 60 Studies | US editions: ca. 1880 Schuberth; 1889 Kunkel [V IMSLP scans]. Originals [U] | L7–L8 | Chords & hands (independence) | |
| Moszkowski Op. 72 | 1903, Enoch [V2] | beyond L8 | | SPEC-BEYOND-L8 |
| Clementi *Gradus* | [U] | L7–L8+ | | verify first |

- **Labels.** Each new étude takes its level from the model (`pieceDifficulty`, hint − δ) until checked, or from a board list where it is listed [V].
- **Order of work.** First Op. 299 Nos. 4–20 and Op. 109 (L5–L6, both sub-areas). Then Heller Op. 46/47 for Chords & hands at L5–L6. Then Op. 299 Nos. 21–40, Op. 740 and Cramer for L7.
- **Hanon** (20 items, L2–L3) leaves the library for Drills (owner 2026-12-18).
- **Joplin *School of Ragtime*** (6 items, L4) is reviewed (Q8).

## 7. Fallback (v0.1 model b), if the owner prefers no new area

- One of the 3 Repertoire pieces is an étude, from L2. This is a `conditions` entry `'etude'` in `tierTest`.
- It is waived where fewer than 6 études exist at the level.
- It keeps the same Technique transfer (§4.2).
- It needs no area, no DA change and no symmetry question. But études then never get their own level, and RCM's separate étude section has no counterpart.

## 8. Drills: filter by track

### 8.1 Audit: track tags on piano drill steps

The counts come from `catalog()` over `shownFamilies({})` with `trackOfLevel` → `trackOfTag`. I ran one throwaway count file in UTC and deleted it.

**Totals:** 1 023 shown steps; **0 untagged**. `tests/trackTags.test.ts` already fails on any untagged step.

| Tag | Steps | Tier 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|---|
| shared | 324 | 24 | 24 | 51 | 37 | 33 | 29 | 42 | 30 | 54 |
| **classical-specific** | **42** | 3 | 2 | 4 | **1** | 6 | 7 | 7 | 9 | 3 |
| jazz (with Latin and electives) | 643 | 6 | 11 | 35 | 49 | 54 | 86 | 113 | 108 | 181 |

**Families:**
- **Classical (2):** `cadences` (16), `k-classic` (9).
- **Shared (15):**
  - `k-first`, `scales` (40), `arpeggios` (23), `fingers` (18), `control` (24), `advanced` (13);
  - `k-rhythm` (25), `k-indep` (14), `k-phrase`, `k-keyx`, `k-odd`, `k-pedal`;
  - `k-modes`, `k-mmhm` (26), `k-switch`.
- **Jazz (27):**
  - `k-sixdim`, `k-reharm`, `k-theory`, `k-bebop`, `k-keys`, `k-harm`, `k-tune`;
  - `k-solo`, `k-ctx`, `k-harrisline`, `k-hlfast`, `k-mediant`, `k-organ`, `k-tpair`;
  - `k-dimcol`, `k-keylick`, `k-lh`, `k-tex`, `k-comp`, `k-impro`, `k-istage`;
  - `k-brazil`, `k-montuno`, `k-souljazz`, `k-nola`, `k-gig`, `k-cadlib`.
- **Mixed, tagged per step (13):**

| Family | Shared | Jazz | Classical |
|---|---|---|---|
| `k-rbr` | 12 | 27 | 12 |
| `k-ear` | 13 | 6 | 4 |
| `accomp` | 0 | 19 | 1 (the Alberti step) |
| `k-sharm` | 24 | 52 | 0 |
| `harris` | 3 | 26 | 0 |
| `voicings` | 4 | 14 | 0 |
| `jazz` | 2 | 8 | 0 |
| `k-vl` | 5 | 3 | 0 |
| `k-vocab` | 2 | 8 | 0 |
| `k-ctone` | 1 | 6 | 0 |
| `k-read` | 14 | 1 | 0 |
| `k-pop` | 3 | 4 | 0 |
| `k-gospel` | 1 | 13 | 0 |

(v0.3, red team 15) The tag rows add to 1 009, not 1 023. The other **14 steps are tagged `pop`**, and the piano has no pop track. The filter shows them under "All" only. They get no chip; Q9 keeps four chips.

### 8.2 The filter (one engine)

1. **The one function.** `trackFilterOf(levelId, f: 'all' | 'classical' | 'jazz' | 'shared'): boolean`, over `tracks.stepTrackTag` → `trackOfTag`:
   - `classical`: tag `classical` or `shared` (v0.3, red team 11: one definition by tag, `trackOfTag(stepTrackTag(id))`. Not `itemInTrack`, which reads the learner's level);
   - `jazz`: jazz, `jazz:*` or shared;
   - `shared`: shared only;
   - `all`: everything.
   - No second tag table.
2. **Where it applies.** The same function filters:
   - the **By topic** picker: a sub-area row is hidden when the filter leaves it no step;
   - the **drill list**: families, and the steps inside a mixed family;
   - the By key ladder's optional rows. The key round's owed items are never hidden; the filter only narrows what is offered.
3. **The control.** One chip row under the Drills head: "All · Classical · Jazz · Shared" / "הכול · קלאסי · ג׳אז · משותף".
   - It shows on a course with tracks (`hasTracks`).
   - It defaults to "All". The choice is per device and per session view (never lose progress).
   - It sets no lock and no level: out-of-filter items stay reachable through "All".
4. **Marks.**
   - Track-specific steps carry a small text tag ("Classical" / "Jazz").
   - Shared steps carry none.
   - The Drills legend gets one line per tag (symbol-legend rule).
5. **Phrase.** "Only classical today" is the Classical chip. Q9 asks whether the owner also wants "classical-specific only" (42 steps).

### 8.3 Tracks with too few drills

| Gap | Detail |
|---|---|
| **Classical-specific overall** | Only 42 steps, and 1 at tier 3. The Classical chip still shows 366 (shared + classical), which is enough. "Classical-specific only" would be thin at every tier |
| **Solo · bass (V)** | 24 jazz, 1 shared, 0 classical. A classical learner has almost nothing here, though it is required from L0 |
| **Solo · chord melody (V)** | 42 jazz, 0 shared, 0 classical. Required from L5 |
| **Solo · LH harmony (V)** | 73 jazz, 1 classical (Alberti), 0 shared |
| **Harmony by ear (V)** | 4 classical, 6 jazz |
| Comping, Lines, Vocabulary | jazz only, as designed (O-jazz) |

- The Solo rows are a known gap (SPEC-TRACKS §0 item 5: classical LH material is thin).
- They need either classical material or an O/waiver decision for the classical track (Q10). Without one, classical Solo cannot climb on classical material.

## 9. Migration (no one loses a level)

1. **Repertoire** (v0.3, red team 3: no double lift).
   - **Never lowered.** Removing études from classical Repertoire cannot lower a shown level: `rankHW` and `shownHW` are sticky.
   - **New climbs.** They need 3 non-étude pieces. `repertoireRow` drops étude records in the keys classical track from both inputs:
     - the live `inp.passes` (`progressView.ts:1181`);
     - the stored `storedPasses` (`progressView.ts:1169`).
   - **One area per étude at migration.** Let `ETUDES_FROM` be the release time of this build, a constant. A learned étude whose record is dated before it and whose tier ≤ the learner's Repertoire `rankHW` was already paid out in Repertoire.
     - It counts in Études only after one new clean whole run at target after `ETUDES_FROM`. That is a refresh-style run the coach offers first.
     - Learned études above the Repertoire level, or learned after `ETUDES_FROM`, count in Études at once.
     - This is derived from the record date and the stored `rankHW`. Nothing new is stored.
     - So no learner gets an instant double lift, and no one loses a level.
   - **Stored records.** No record is rewritten. Études reads `rep:` records whose library item is an étude from the `repertoire` axis store and from the live piece logs.
2. **Course level.**
   - N goes from 8 to 9 with the same majority need (5).
   - `courseHW` (with N_last) keeps the shown level.
   - The Études level is capped by the latch.
3. **Hanon** (v0.3, red team 8–9).
   - **Retired-item map.** Removing the 20 Hanon library items must not turn stored pieces into level-less uploads. `classicalLibrary.ts:116 libraryItem` returns undefined, and `repCtxOf` would then fall to the upload branch.
     - So the library gets `RETIRED_LIBRARY: Record<id, Pick<LibraryMeta, 'id' | 'type' | 'instrument' | 'composer' | 'title' | 'level' | 'technique' | 'period'> & { movedTo: string }>`. It is the frozen metadata of each retired item plus its new home (a drill step id).
     - `libraryItem(id)` falls back to it for lookups (label, family, title), and `repCtxOf` takes the library branch.
     - Retired items are never listed, offered or counted in a floor.
     - A test checks that every id ever shipped is either in `LIBRARY_ALL` or in `RETIRED_LIBRARY`. The builder moving Hanon now owns the map; this spec fixes its shape.
   - **Levels.** Learned Hanon pieces keep the Repertoire level already reached (sticky). They count for neither Études nor Repertoire in new climbs.
   - **No double credit, no burst (Q7, made precise).** A Drills Hanon step bundles several numbers in 12 keys (`generate.ts:7533`, `fingers-15…18`: Nos. 2–5, 6–10, 11–15, 16–20). The library item was one number in C. The piece's passages already credit Technique through `xfer:` cells. So the learned Hanon piece writes **no drill pass**. It gives the step a head start:
     - the step's C item starts its tempo ladder at the learned tempo (tempo-step inputs);
     - the step shows "learned as a piece in C".
     - Nothing ranks until the step's own takes pass, so there is no level-up burst at migration.
     - **Owner check: §12.6 Q-E** (Q7 said "credits").

## 10. Open questions for the owner (each with a recommended default)

1. **Name.** "Études / אטיודים" or "Studies / לימודים"?
   - *Default: Études / אטיודים* (the library already uses it).
2. **Symmetry: 9 vs 10 counted areas.**
   - *Default:* accept 9 now. The majority rule gives the same 5 as today, and a second classical-only area needs its own research and spec.
   - The alternative is a second O-classical area, for example "Polyphony & style" (Bach inventions, ornaments, voicing of fugal lines). Not specified here.
3. **Two sub-areas, with Chords & hands from L3?** *Default: yes*, from RCM's 1 → 2.
4. **L0 needs 1 étude** (RCM Prep needs none)? *Default: yes.* L0 has 15 short Czerny études.
5. **Choice floor of 3 per sub-area per level, and the counting gate?** *Default: yes.* (v0.3: proposed as a per-level latch, §12.6 Q-D.)
6. **Daily share: Études 10 % of the classical plan** (Repertoire 25 → 18, Technique 22 → 19)? *Default: yes.*
7. **Learned Hanon** credits the Drills Hanon steps and keeps reached levels? *Default: yes.*
8. **Joplin *School of Ragtime* 1–6.**
   - *Default:* test each for a complete musical form (melody, an ending, not a pattern moved through registers). Those that fail move to Drills.
9. **Drills filter.** Four chips (All / Classical / Jazz / Shared), with Classical = classical + shared?
   - *Default: yes.* "Classical-specific only" waits until there are more than 42 steps.
10. **Classical Solo gaps** (bass, chord melody, LH harmony).
    - *Default:* a content task for classical LH roles (Alberti variants, waltz bass, broken-chord LH from PD methods).
    - Until it lands, Solo · bass and chord melody are waived in the classical track by the existing "no source" rule.
    - Also: should guitar get the same area later? *Default: yes, once its études reach the floor.*

## 11. Build order (after approval)

1. Mockup (§5.6), then owner approval.
2. Catalogue fill for L4–L7 (§6). It raises `ETUDE_OPEN_TOP` and can run in parallel with step 3.
3. Engine:
   - the `etudes` area row and two sub-areas with O-classical scope;
   - `ETUDE_SUB`;
   - `TierChecks.need = 1` with keys waived;
   - Repertoire skips études in classical;
   - DA row;
   - retire `etudeTransfers`;
   - `isCounted` with the piece-source guard, and the rank capped by the latch;
   - update `trackTags.test.ts` for O-classical.
   - (v0.3) `TierChecks.single` in `axisRank.ts` and `rankRange` (§3.1);
   - `etudesRow` and the `subLevelsOf` routing (§3.2);
   - whole études only (§3.1);
   - `isCounted` piece-source guard, `roundKindOf` null, the DA host (§2.3, §2.4);
   - stored-record re-homing (§4.1);
   - `ETUDE_OPEN_TOP`, `ETUDES_FROM`, the floor and latch tests (§3.3, §9);
   - `TierChecks.parts` (§3.1);
   - `RETIRED_LIBRARY` (§9.3);
   - explicit `part` and `family` per étude (§2.2);
   - the `LIB_EX` cache key (§4.1);
   - the delete list (§12.4).
   - Tests run in UTC and in local time, on the related files only.
4. Drills filter (§8.2) with its legend and mockup.
5. UI: the area card, the library tag, the legend, the bar line, and `EtudesCard` (level word). Hebrew and English screenshots at 390 px and 1280 px.
6. Principle sweep: every classical level names a reachable étude per required sub-area, and no jazz or pop learner sees the area in their set.
7. (v0.3) The course-level check in §12.5 (one deterministic replay; no grid).
8. (v0.3) A lesson "What an étude is" before the first étude, with skip (lessons pass, owner 2026-12-18), through the one lesson model.

## 12. Spec-check (v0.3, 2026-12-18; `.claude/skills/spec-check` Steps 0–2)

Code read at `a7ba42e51`:
- `piece/repState.ts`, `piece/coach.ts`, `measureSession.ts`;
- `axisRank.ts`, `measure/sim/rank.ts`, `promotion.ts`;
- `progressView.ts` (`subAreaCore`, `subCore`, `tunesRank`, `repertoireRow`, the drill row), `progressModel.ts`;
- `repertoireArea.ts`, `library/transfer.ts`, `library/schema.ts`;
- `subAreas.ts`, `areaMap.ts`, `dailyAllocation.ts`;
- `levelTest/run.ts`, `testPlacement.ts`;
- `ui/EtudesCard.tsx`, `ui/Drills.tsx`.

### 12.0 Step 0, the resolution gate

`python -I .claude/tools/churn.py 7`:
- no constant was re-tuned twice;
- 11 of 942 commits re-opened an earlier rule;
- 32 commits re-ran sims or goldens;
- verdict: "diminishing returns likely".

This spec re-opens **no** frozen rule. "Learned", `runOk`, the credited tier and the refresh constants are reused as they are. It adds an area and a per-level catalogue latch. The three numbers:

1. **Learner-facing delta.**
   - For a classical learner: the majority need stays 5 (of 9 instead of 8), so no level gets harder.
   - It gets faster only when Études is the learner's 5th area at L. Then the course level comes as soon as 1–2 études are learned at L, not when a 5th other area reaches L. That is at most the difference between learning 2 études and finishing another area's level. Size it in the §12.5 replay before claiming a number.
2. **Cost.**
   - Engine: about 5 agent-hours. UI and mockup: about 4. Catalogue fill: about 10–12 (about 27 études through OMR and a note check, §3.3). About 6 h of the fill can run in parallel.
   - About 9 test files touched: `axisRank` / `repertoireReading` rank tests, `trackTags`, `areaMeasure` (am-one-round), `classicalWorkout`, `classicalLibrary`, `progressModel`, `daGolden` (one re-record), `specsIndex`, and a new `etudesArea.test.ts`.
3. **Safety net.**
   - The strict majority: one area never moves the course level alone.
   - Sticky `rankHW` and `courseHW`.
   - Piece maintenance (`MAINT_DAYS`) and the `refresh` state.
   - So the area-counting condition does not need sim precision, and the learned rule is frozen.

Tests reference the constants (`ETUDE_CHOICE_MIN`, `PARTIAL_MIN`, `XFER_WEIGHT`, the `firstLevelOf` values), never their numbers.

### 12.1 Measurement (items 1–6)

1. **Evidence unit and clean.**
   - The unit is one library étude, learned whole: one take covering bars 0..end, with `runOk`: ≥ 95 % clean at the piece profile, no stop, at most one restart, whatever the level (owner 2026-12-14; `piece-learned-95`).
   - At target only (u ≥ 1, red team 12). The credited tier is `creditedTier(1)` = L* − δ, rounded and clamped 0–8.
   - Minimum size: `ETUDE_MIN_BARS` 16 and `ETUDE_MIN_NOTES` 150. The label must agree with the model within 1 level, else it counts at the lower of the two (§3.1).
   - The numbers are the same at every level.
   - Partial (λ) credit does not count here (§3.1, v0.3).
   - Per level, the étude count is: L0–L2 one (Finger work); L3–L8 two (one per part).
2. **Pass rule, in sessions.**
   - Learned needs one run: no session count, no calendar.
   - `isColdAt` (local day plus `COLD_GAP_H`) only dates "kept" and refresh. That is forgetting, which may use calendar time.
   - Ready is the level (no round), so no retry wait applies.
   - The old two-runs-on-two-days "learned" in `etudeTransfers` is deleted (§4.2).
3. **Memory vs skill.**
   - Repeating the same étude is how a piece is learned. It earns no extra Études credit: one record per étude, its high-water tier.
   - Its Technique transfer is capped: one `xfer:` cell per family, tier, key and hand, at weight 0.5, never alone at a tier.
   - So the SPEC-AREA-MEASURE §1.2 freshness decay has nothing to decay. n/a, as for Repertoire. Memorised play is not required and not rewarded (`takeRole` "memory" counts nowhere here; RCM: études need not be memorised [V]).
4. **One engine.** The engine functions that compute the Études level:
   - `repStateOf` → `repPassOf` (records);
   - `subAreaCore` → `axisRankStageA` → `tierTest` (per part, with `creditDown` and `single`);
   - `etudesRow` (§3.2 composition only);
   - `promote(noRound)` → `promotedCore` → `instrumentAreaLevel`;
   - then `isCounted` and `majorityLevel`.

   There is no second scorer, and `etudeTransfers` goes.
5. **Ready, round, level, refresh.**
   - Ready is the level at once (no round, the owner's Repertoire decision of 2026-12-18 applied to Études). No retry wait.
   - Refresh is per étude: `REFRESH_DAYS` 56 with no clean cold whole run, or retention `REFRESH_R` < 0.7. It marks the étude "refresh" and the existing maintenance schedule serves it. One clean whole run makes it "kept".
   - The area level never falls (`rankHW` sticky, P1).
   - (v0.3) The daily Études block serves at most one `refresh` étude per session, before a new one [J], through the coach's existing maintenance stage. This adds no new rule.
6. **Challenge rises while the shown level lags.**
   - Above `ETUDE_OPEN_TOP`, the latch caps the shown level, but the parts' progress shows and the choice order (§3.4) keeps offering harder études. Their records count when the latch rises.
   - Inside a level, the tempo ladder (u → tier) is the step.
   - At the top (L8 with both parts), the "beyond" zone (8+ content label, SPEC-BEYOND-L8; Moszkowski Op. 72) keeps offering harder études as records only.

### 12.2 Coverage (items 7–9)

7. **Courses.**

| Course | Applies? | Why / how |
|---|---|---|
| keys | yes, classical track | this spec |
| guitar | **later** | It needs: (a) a guitar `ETUDE_FAMILIES` map (`etudeFamilyOf` returns none for guitar today); (b) an `etudes` row in `AREA_ROWS.guitar` with two parts over `techSubOf('guitar', …)`; (c) the same `etudesRow`, made course-generic; (d) its own floor at every level. Until then, guitar études stay Repertoire pieces (§4.1). Owner default Q10: yes, once its études reach the floor |
| bass, drums | n/a | no étude library. Upright "bowed study" steps are drills |
| voice | n/a | vocalises are drills (voice infra) |
| ear | n/a | no instrument |

8. **Modules × area.**

| Module | Études? | How |
|---|---|---|
| Key session (by key) | no | an étude is one piece in one key. The key session rotates drills. Études never enter key coverage (keys waived, §3.1) |
| By topic | link only | the parts are listed as By-topic rows (they have no drill steps). Tapping one opens the étude list for that part. The §8.2 filter hides them under "Jazz" |
| Daily workout | yes | the Études block at 10 % of the classical plan, host = piece coach (§2.4). Cross-module credit: Études time in the piece coach credits the block |
| Licks, Encore | n/a | no étude content |
| Piece coach | yes, the engine | staged, untimed first, then the tempo ladder (rubato-then-tempo) |
| Level test | not tested | like Repertoire (`levelTest/run.ts isTested` excludes `repertoire` units; `testPlacement` skips piece areas). The area is **unplaced**: it starts at "not started" whatever the test says, and the strong player's path is §12.3 item 12. A test cannot place it fairly: one take is not one clean whole étude |
| Rounds | none | `roundKindOf` is null (§2.3) |
| My song | n/a | an upload is never an étude (type comes from the library). An uploaded study counts in Repertoire as an own piece |
| Games | n/a | games never tick levels (zoom-out decisions) |
| XP, streak, leagues, Path, skill map | yes | étude takes are piece takes: XP and streak as pieces. The area's level-up feeds the course level, the skill map row, badges ("area level" families) and the level-up moment at session end (SPEC-REPERTOIRE 2026-12-18) |

(v0.3, red team 16) **Hebrew text.**
- The Hebrew UI uses the Hebrew names: אטיודים, עבודת אצבעות, אקורדים וידיים. No English isolate is needed.
- Composer and opus in Latin script inside Hebrew text go in their own `<bdi>`, one name each. A list ("Op. 299, Op. 740") is never one isolate.

9. **Inputs.**
   - **MIDI:** full.
   - **Mic:** measured as Repertoire is (`judgeTake` `mic: true`, looser onsets; recovery not judged). Risk of a mic learner being held back: §12.3 item 16.
   - **No input:** pieces cannot be played or judged. The area shows "not measured" and is not counted. It is never a guessed level.

### 12.3 Learner journeys and adversarial (items 10–16)

10. **Beginner, day 1 (classical).**
    - The Études row reads "Not started · Next: Level 0 · a finger-work étude", and a one-tap link to the easiest L0 Finger work étude.
    - Never "0 études", never an empty list (L0 has 10 Finger work).
11. **Returner.**
    - After 2 weeks: nothing changes. The études are "learned"; the next étude is offered.
    - After 3 months: learned études older than 56 days with no clean cold run show "refresh". The area level stands. The daily block serves one refresh run per session (§12.1 item 5).
12. **Strong player placed high** (course L5 by test).
    - (v0.3, red team 13) **Level-test placement: none, by decision.** `levelTest/run.ts isTested` excludes piece units, and `testPlacement` skips piece areas (`isRankedAxis`, lines 215 and 315).
      - An étude is one whole clean run at target. A test take (one probe, a few bars) cannot show that, and a placed Études level would be a guessed level.
      - So `placedTier` stays null.
      - The course level is unaffected (5 of 9 = 5 of 8).
      - The placed learner sees "Not started · Next: Level 5 · an étude for finger work", never a zero.
    - The choice order starts at max(part level + 1, course level − 1) [J], never at L0, so the learner is not held back (heart of the app).
    - Credit flows down: one L6 étude in each part gives Études L6 at once.
13. **Teacher view.**
    - The class view shows the Études row with its two parts.
    - The teacher's "Mark learned" / "Confirm level" (§2.10, `RepCache.teacher`) work on études unchanged. They are read live and never cached, so an undo removes them. "Mark learned" makes `u` non-null, so the étude counts (§3.1).
    - A teacher can assign an étude like any library piece.
14. **Offline, reload, device switch.**
    - The piece log is the source. `withRep` caches and `mergeRep` joins two devices' high-waters.
    - The coach resumes after Back or reload (never lose progress).
    - The Drills filter chip is stored per device.
    - The latch is a catalogue constant, so it is the same on every device.
15. **Gaming.**
    - (a) **The easiest étude per part.** This is allowed by design: one étude at its label is the RCM rule. The guard is the label: a hint-only label is discounted by δ = 0.5.
      - Observation, outside this spec: `Math.round(L − 0.5)` = L for integer L, so δ never lowers an integer hint label in `creditedTier` or `libTier`. This affects Repertoire too. Reported to the owner (§12.6 Q-A); not changed here.
    - (b) **Half an étude.** Closed (whole études only, §3.1).
    - (c) **Excerpt and full piece of the same étude** (`excerptOf`): one record per music. The Études record keys by `excerptOf(id) ?? id` and keeps the higher tier.
    - (d) **Farming Technique by replaying.** Capped by the `xfer:` caps.
    - (e) **Tiny sessions, warm-ups.** No session count to farm. A warm-up run of a section never covers the whole span.
    - (f) **A lucky take.** One whole étude at ≥ 95 % with no stop. A p = 0.3–0.5 learner almost never gets one over hundreds of notes, and it is the owner's frozen one-performance rule.
    - (g) **Both parts from one étude.** Impossible: one étude has one family, so one part.
16. **Wrongly held back.**
    - (a) **The ≥ 3 catalogue floor.** The per-level latch caps the area, not the learner: the course level is never lower (majority 5 of 9 = 5 of 8), the parts' progress shows, and records count the moment the latch rises. The latch never falls (§3.3).
    - (b) **A level that sits exactly on the floor** (L4 and L8 Chords & hands are exactly 3). Credit flows down, so a higher étude also counts. The floor test in CI keeps ≥ 3.
    - (c) **A mic learner.** Dense Chords & hands études (broken chords in both hands, independence) can be under-judged by the mic.
      - Default [J]: count mic exactly as Repertoire does (no waiver).
      - The principle sweep (build step 6) also checks that each level holds ≥ 1 étude per part that the mic judge passes in a simulated perfect mic take. A level that fails is listed for the content fill.
      - §12.6 Q-B asks the owner.
    - (d) **`single` missing.** Every learner would need 2 études per part and 2 keys (fix 1 and the keys union). Closed by §3.1.
    - (e) **A learner who skips études.** Not held back: Études is 1 of 9 and the majority needs 5.
    - (f) **Jazz-and-classical learner.** Counted in the classical view only (`areaInTrack`).

### 12.4 Constants, display, consistency (items 17–22)

17. **Constants.**

| Constant | Value | Reason |
|---|---|---|
| études per level | 1 (L0–L2), 2 (L3–L8) | RCM 2022 [V]; L0 = 1 is the owner's choice (2026-12-18) |
| `etfigures` first | L3 | RCM "two technically contrasting" from Level 3 [V]; Level = Grade (owner) |
| `ETUDE_CHOICE_MIN` | 3 | **guess** [J], owner-accepted. No calibration needed: it is a catalogue floor, checked by a test |
| fill target | 5 per part at L5–L7 | **guess** [J]: floor + margin for relabels |
| DA share | 10 (classical) | owner-accepted **guess**. Calibrate from the daily-plan minutes of the two calibration accounts after 2 weeks |
| ETUDE_SUB map | §2.2 | [J], from the family meanings. `advanced` (leaps, octaves, double notes) goes with Finger work because the family is one |
| start offset for a placed learner | course level − 1 | **guess** [J]. Check on the calibration accounts |
| `runOk` 95 %, `LOWEST_FLOOR` 0.3, `PARTIAL_MIN`, `REFRESH_DAYS` 56, `REFRESH_R` 0.7, `XFER_WEIGHT` 0.5, δ 0.5 | existing | frozen (SPEC-REPERTOIRE-READING) |

18. **Screenshots.** Hebrew and English at 390 px and 1280 px, plus 320 px for the Drills chip row:
    - the area card (below the latch and at it, "Level 4 études are being added");
    - the library rows with tag and legend;
    - the level bar;
    - `EtudesCard` grouped by part;
    - the filter chips.
    - Reviewed critically: truncation, RTL order, contrast, stray content.
19. **One screen, text fits.**
    - The étude itself runs in the piece coach (existing frame).
    - The chips "הכול · קלאסי · ג׳אז · משותף" must fit in one row at 320 px, else they wrap to 2 rows, never scroll.
    - The level word is רמה, never שלב.
    - The English composer and opus in Hebrew go in their own `<bdi>`; no isolate holds a list.
    - Only design-kit components.
19a. **Long data.** Use the longest real strings:
    - "Czerny · The School of Velocity, Op. 299 No. 40" (Hebrew title too);
    - the bar line "Next: Level 7 · an étude for chords & hands";
    - a list with 40+ études in one part;
    - a level-8 learner.

    No mid-word breaks, and no `overflow-wrap: anywhere` on a flex-row label.
20. **No two layers: delete list.**
    - `library/transfer.ts`: `EtudeTransfer`, `StoredLike`, `etudeTransfers`, `transferOf`, and the file-head paragraph "Études as transfer". The passage transfer stays.
    - `ui/EtudesCard.tsx`: the `etudeTransfers` read, and "שלב / Stage" → "רמה / Level". It moves slot (§5.5).
    - `tests/classicalWorkout.test.ts` lines 7 and 35–47: rewritten on `transferPasses` and `repStateOf`.
    - `content/classicalLibrary.ts etudesFor`: its only reader is `tests/classicalLibrary.test.ts:116`. Replace it with `etudesOfSub` over `ETUDE_SUB` (one reader), or delete it.
    - In the classical track, études leave `repertoireArea.libraryExercises` and `repAreaInputs`.
    - Hanon leaves the library (owner 2026-12-18).
    - The old Hebrew card blurb ("ניגון נקי בטמפו מראה שהטכניקה עוברת") is rewritten to the area's line.
21. **Amendments.**

| Spec | Amendment |
|---|---|
| SPEC-REPERTOIRE-READING v1.1 | §2.6: in the keys classical track, études are not Repertoire pieces. §2.9 (b): the étude transfer is the passage transfer only (`etudeTransfers` is gone). D5 unchanged |
| SPEC-AREA-MEASURE | area list gains `etudes` (keys, O-classical). Round registry: `etudes` has none. `TierChecks.single`. §1.2 freshness n/a for pieces (stated) |
| SPEC-PROGRESS-MODEL §2.3 | classical counted areas 8 → 9 from the build (rank capped by `ETUDE_OPEN_TOP`). `isCounted` piece-source guard for `etudes` |
| SPEC-TRACKS v0.7 | the first O-classical row. `trackTags.test.ts` "classical never O" changes |
| SPEC-DAILY-ALLOCATION | `DA_SHARES.keys.etudes = [0, 10, 0]`; Repertoire 25 → 18; Technique 22 → 19; host `repertoire` |
| SPEC-CONTENT-REGISTRY | études enter through the one registry descriptor. Their area and part are derived views (`type: 'etude'` + family → `ETUDE_SUB`), never a stored column ("one source, derived") |
| registry (`AREA_ROWS`, `SUB_AREAS`, `SUB_SCOPE`, `PianoAreaId`) | §2.1–§2.2 |
| **SPECS-INDEX** | **missing today.** `tests/specsIndex.test.ts` fails now on this file. v0.3 fixes its `Doc status:` line; the index row must be added by whoever may edit SPECS-INDEX.md: ``| `SPEC-ETUDES.md` | draft | v0.3 | Études area (classical track): two parts, one learned étude per part per level, catalogue gate, L5–L7 fill, Drills track filter | — | `SPEC-REPERTOIRE-READING.md` v1.1 |`` (and the counts line: drafts +1, specs +1) |

22. **Owner principles touched**, each checked:
    - one engine (§3.2, no second scorer);
    - no two layers (item 20);
    - learned = one 95 % run (`piece-learned-one-run`, `piece-learned-95`);
    - pass rule frozen (nothing re-tuned);
    - sessions, not days (item 2);
    - no promotion round for pieces (owner 2026-12-18);
    - never a bare not-yet (the bar names the missing part and level);
    - no discouraging zeros (item 10);
    - symbol legend (§5.3, §8.2 item 4);
    - Hebrew רמה and `<bdi>` (item 19);
    - text fits buttons;
    - exercise fits one screen;
    - rubato then tempo, and tempo step inputs (§3.4);
    - heart of the app / never hold back (item 12);
    - challenge rises without rank (item 6);
    - everything connects (item 8);
    - never lose progress (item 14);
    - US public domain and no Claude-composed music (§6);
    - "repertoire: no compromise" superseded for études by 2026-12-18 (§6);
    - one source, derived (item 21);
    - measure every item (item 1);
    - lessons pass (build step 8);
    - ornaments, two marks: an étude with ornaments is "learned" without them and "fully learned" with them, as for pieces; Études counts "learned";
    - syllabus 8+ (item 6);
    - universal app (English and Hebrew equal);
    - course priority order (piano first);
    - drills name ("Drills / תרגילים");
    - leaning ≠ decision (§12.6 questions stay open).

### 12.5 Step 2: simulation

- **The learned rule:** reused and frozen, so no sim (it was simulated when owner-approved).
- **The latch:** a deterministic catalogue check (a unit test over `libraryExercises` × each étude's `part`), not a learner sim.
- **One check the build agent runs** (light, one file, UTC and local; not a grid). It covers the only new learner-facing effect: Études as a possible 5th area in the course majority.
  - **Input.** The two calibration accounts' real piano logs (read-only export, as earlier course-level checks). Also one synthetic classical learner from the existing course-level sim harness (`measure/sim`), with its Repertoire pieces split: the études to Études, the rest to Repertoire.
  - **Run.** `courseView` twice per day of history:
    - (A) today's 8 areas;
    - (B) 9 areas with `etudesRow`, the latch at 8.
  - **Report.**
    - The first session at which each course level L is reached in A and in B.
    - The difference in sessions and in practice minutes.
    - Every day where B's course level is below A's. There must be none: `courseHW` and N_last hold it.
  - **Gates.** B is never below A. B reaches a level no more than about 1 level-step's practice earlier than A (≤ 10 % of the minutes between levels). A larger lift goes to the owner before the gate opens.
  - **Stop.** One run. No tuning loop: if the gate fails, report and stop.
- **(v0.3, red team 12) The lucky-learner check on the at-target rule.** One file uses the real `runOk` and `learnedU` over synthetic logs (no copies).
  - **Learners.** Each note is right with probability p ∈ {0.3, 0.5, 0.7, 0.95}, independent, and the learner stops on a wrong note with probability 0.3. Each takes 30 whole takes at u = 1 over 3 études: the shortest (`ETUDE_MIN_NOTES`, 150 notes), the median, and the longest at L3.
  - **Report.** The share of learners that log one counting run.
  - **Gates.** p = 0.3 → ≈ 0, p = 0.5 → ≈ 0. At 95 % over ≥ 150 notes, a learner needs per-note accuracy ≥ about 0.95 to pass in 30 takes, by the binomial tail. p = 0.95 passes at ≥ 0.4. A memoriser is no different from a learner: the run is the performance.
  - **Purpose.** The spec-check gates ("p = 0.5 passes ≥ 0.75") are written for drill items. Here the owner's one-performance rule sets the bar at 95 % of a whole piece, so the check only confirms that the minimum length makes luck negligible. If p = 0.7 passes more than 0.05, raise `ETUDE_MIN_NOTES` and report.

### 12.6 New owner questions (each with a default; the main line needs none)

- **Q-A, outside this spec: δ is a no-op on integer labels.** `Math.round(L − 0.5)` = L (half rounds up), so a hint-only library label is never discounted in `creditedTier` / `libTier`. That is unlike SPEC-REPERTOIRE-READING §2.10's intent, and it affects Repertoire too.
  - *Default:* treat it as a bug in a separate fixer task (floor the δ-discounted value, or round half down), with its own Step 0 numbers. It is not part of this build.
- **Q-B: mic learners and dense études.** *Default:* count mic as Repertoire does, plus the mic sweep (§12.3 item 16 c).
- **Q-C: a strong learner's first étude level** (course level − 1). *Default: yes.*
- **Q-D: the per-level latch** (red team 7). Each level counts as soon as it holds ≥ 3 études per part (today L0–L3), instead of the whole area waiting for all of L0–L8.
  - It is never harder for anyone: the majority need is 5 either way.
  - It does let Études count sooner, as one possible 5th area.
  - *Default: yes.* This changes the accepted default 5, so it needs the owner's word.
- **Q-E: learned Hanon** gives the Drills Hanon step a head start (its ladder starts at the learned tempo), not a pass (§9.3). Accepted Q7 said "credits". *Default: head start*, because one number in C is not a 4–5-number step in 12 keys.
- **Q-F: at target only** (red team 12). A slower clean whole run of an étude counts nothing in Études (it still counts in Technique transfer). This follows "one clean whole run at target = learned" (owner 2026-12-13). v0.2 credited lower tiers at lower tempos. *Default: at target only.*

### 12.7 Red-team round 1 (coordinator, 2026-12-18): every finding fixed in v0.3

| # | Fix | Section |
|---|---|---|
| 1 | The named rank option `TierChecks.parts` in the one `tierTest`: need = required parts, no key condition, no ≥ 2 grouping in `rankRange`. Absent = today | §3.1 |
| 2 | Parts are enforced by the condition `'parts'` (`partsOk`, `missing: 'part'`), like character and memory; the key-based gate and `levelBar` are not used | §3.1, §3.2 |
| 3 | No double count: `repertoireRow` drops étude records from both live and stored passes (1169, 1181). Repertoire is never lowered. A pre-`ETUDES_FROM` étude at or below the Repertoire `rankHW` counts in Études only after a new clean run | §9.1 |
| 4 | Joplin (jazz-roots) is out of the floor counts. Recount: L4 Finger work = 0, so `ETUDE_OPEN_TOP` = 3 | §3.3 |
| 5 | Explicit `part` and `family` per étude. `ETUDE_FAMILIES` gains `control` and `accomp`. `metaErrors` requires `part` | §2.2 |
| 6 | DA: host = piece coach (explicit, not `matrix`), block floor, share from the build, two-track weighting | §2.4 |
| 7 | "opens later" replaced by the per-level latch `ETUDE_OPEN_TOP` (counted from the build, rank capped, progress shown, never falls) | §2.3, §3.3, §5 |
| 8 | `RETIRED_LIBRARY` (frozen meta + `movedTo`), the `libraryItem` fallback, the all-ids-ever test | §9.3 |
| 9 | Hanon → Drills: a head start only, no pass, no burst; `xfer:` stays the only Technique credit | §9.3, Q-E |
| 10 | Piano only; `LIB_EX` cache key includes the track; guitar études stay Repertoire | §4.1 |
| 11 | The Classical chip is defined by tag (`trackOfTag`), not `itemInTrack` | §8.2 |
| 12 | At target only; minimum bars and notes; label/model sanity; the lucky-learner check (p = 0.3 / 0.5 / 0.7 / 0.95); Step-0 numbers | §3.1, §12.0, §12.5, Q-F |
| 13 | Level test: none, by decision (reason given). Rows in `SUB_MODES`, `COMBO_NA`, `ROW_CITE`, calibCells; no `KNOWN_EMPTY` | §2.2, §12.3 item 12 |
| 14 | Half-learned études never count: one clean whole run only | §3.1 |
| 15 | Audit sums: 14 pop-tagged steps explain 1 009 vs 1 023; "All" only | §8.1 |
| 16 | Hebrew names without isolates; Latin composer and opus in their own `<bdi>`, never a list | §12.2 |
| 17 | Études card: its own area slot in classical; under Technique only in jazz | §5.5 |
| 18 | Solo gaps: an owner decision already made (content task for classical LH, 2026-12-18); out of scope here | §8.3, §10 Q10 |
| 19 | Touch and Time still read études as pieces; only the Repertoire record moves | §4.1 |
| 20 | "Pop" is not a piano track (the third DA column is unused on keys) | §5.2 |
| 21 | Module × area, mic, teacher view and amendments are in §12.2–§12.4. Amendments add the content registry and DA | §12.2–§12.4 |

## Sources

- RCM Piano Syllabus 2022 Edition (official PDF, §1); Da Capo RCM mark guide (secondary).
- ABRSM Piano Syllabus 2021 & 2022 (official PDF, §1).
- Trinity College London Piano Syllabus, graded exams from 2023 (official PDF, §1).
- AMEB: UWA "NEW Piano Syllabus notes and FAQs" (§1); TopMusic, AMEB Series 18 FAQ (https://topmusic.co/the-new-ameb-series-18-piano-syllabus-frequently-asked-questions/).
- IMSLP work pages:
  - Czerny Op. 299: https://imslp.org/wiki/Die_Schule_der_Gel%C3%A4ufigkeit,_Op.299_(Czerny,_Carl)
  - Czerny Op. 740: https://imslp.org/wiki/Die_Kunst_der_Fingerfertigkeit,_Op.740_(Czerny,_Carl)
  - Czerny Op. 849: https://imslp.org/wiki/30_%C3%89tudes_de_m%C3%A9canisme,_Op.849_(Czerny,_Carl)
  - Burgmüller Op. 105: https://imslp.org/wiki/12_%C3%89tudes,_Op.105_(Burgm%C3%BCller,_Friedrich)
  - Burgmüller Op. 109: https://imslp.org/wiki/18_%C3%89tudes,_Op.109_(Burgm%C3%BCller,_Friedrich)
  - Heller Op. 45: https://imslp.org/wiki/25_Etudes_m%C3%A9lodiques,_Op.45_(Heller,_Stephen)
  - Heller Op. 46: https://imslp.org/wiki/30_Etudes_progressives,_Op.46_(Heller,_Stephen)
  - Heller Op. 47: https://imslp.org/wiki/25_Etudes,_Op.47_(Heller,_Stephen)
  - Cramer–Bülow: https://imslp.org/wiki/60_Studies_selected_by_B%C3%BClow_(Cramer,_Johann_Baptist)
  - Moszkowski Op. 72: https://imslp.org/wiki/15_Etudes_de_Virtuosité,_Op.72_(Moszkowski,_Moritz) (via search)

## Owner decisions 2026-12-18

All recommended defaults accepted: name Études / אטיודים; 9 areas (classical) vs 10 (jazz) for now, a second classical-only area to be proposed; two parts (Finger work from Level 0, Chords & hands from Level 3); the area counts only when every level holds ≥ 3 études per required part (fill L5–7 first: Czerny Op. 299 Nos. 4–40, Burgmüller Op. 109, Heller Op. 46/47, …); Études ≈ 10 % of the classical daily plan; the Classical drill filter includes shared items; classical left-hand content is added to Solo (bass, left-hand harmony, chord melody gaps); learned Hanon credits the Drills Hanon steps; each Joplin School of Ragtime exercise is tested for being a complete piece.

## Owner decisions 2026-12-18 (round 2)

- Q-D rejected: no per-level early counting. Instead FILL the catalogue at every level now (≥ 3 études per part per level, Levels 0–8), so the Études area is complete from its first release.
- Q-E accepted: learned Hanon gives the Drills step a head start, not a pass.
- Q-F accepted: an étude is treated like a classical piece — only a clean run at target counts.
- Q-B, Q-C: defaults stand (no objection).
- Q-A (half-level discount on hint labels) closed 2026-12-18 by evidence: fixing the rounding so hint labels credit one tier lower dropped level-reading accuracy in repReadSim (Spearman 0.94 → 0.78, bias −0.42 → −1.71; hint labels are not biased up, mean model error −0.03). The discount stays off (labels credit as stated); a decision under the frozen pass rules, reported to the owner.
- §9.1 amended at build (owner rule "never lose progress" / "études already learned count right away"): études learned before release count in Études at once, read from the stored Repertoire records too; the one-new-run wait (ETUDES_FROM) is removed. Accepted consequence: a pre-release étude may sit both under the frozen Repertoire high-water mark and in Études (a one-time overlap; from release on, the classical track counts each étude in Études only).

## 13. v0.4 as built (owner decisions 2026-12-19)

### 13.1 One area, the variety rule

- **No sub-areas.** `subAreas.ts` holds one row `etudes` (area `etudes`, from Level 0, `outside`, O-classical), as Comping (`comping`) and Sight-reading (`reading`) do. `etfingers` / `etfigures`, their `SUB_MODES` / `SUB_SCOPE` / `levelReq` rows, the per-part cores in `progressView` (`etudesCores().parts`, `subs.etfingers/etfigures`), the skill map's per-part list, the library card's part name, the Drills part lists (`EtudePartList`) and `schema.ts ETUDE_SUB` are gone.
- **What counts at level t** (`etudes.ts etudeNeedAt`, read by the one tier test's `parts` condition):

| Level | Asks | Board anchor |
|---|---|---|
| L0–L2 | 1 learned étude, any kind (`*`) | RCM L1–2: one étude [V] |
| L3–L8 | 2 learned études of contrasting kind: one 'fingers', one 'figures' | RCM L3–10: "two technically contrasting etudes" [V] |

- `axisRank.partsMissing` reads the any-kind token `PARTS_ANY` (a record fills one token; concrete kinds first). Two études of one kind never make Level 3; one étude of either kind makes Levels 0–2.
- **Unchanged:** a record is one clean whole run at target (§3.1 "whole, at target, real"), credited at tier ≥ t and down, no keys, no round, the stored-record migration (§9.1), the catalogue latch (§3.3; the floor now asks ≥ 3 études for each kind a level asks, any kind at L0–L2), the daily share (§2.4).
- The kind (`part`) is never shown as a row or a level. It appears only in the need line ("one more étude of finger work") and in a pick's "Fills" words.

### 13.2 The next need, one engine with Repertoire

- `repLadder.ts shelfOf` is the one shelf engine of every piece-fed area. Its rule argument (`PieceAreaRule`: conditions, tier checks, first level) is `REP_RULE` (character) for Repertoire and `etudeRule` (`parts`) for Études. A pick fills a condition when adding it removes that condition from the same tier test; for Études a pick can fill the missing kind.
- `pieceNeedOf(shelf)` names the ONE thing the next level misses: a named condition first (period, character, key, the missing kind), else one more piece at the level; with up to 3 picks of that kind near that level (`progressView.pieceNeed(course, src, area)`). Rows carry the need without picks (`AreaRow.need`).
- Words (one module, `ui/pieceNeed.tsx`): "Toward Level 3: one more étude of chords and moving between hands", "Toward Level 4: a piece from another period". Hebrew: לקראת רמה 3: עוד אטיוד של אקורדים ומעבר בין הידיים.
- Shown on: the skill-map row (Études always; Repertoire's piano row in place of its gap line when the need is a named condition: with three pieces learned and a period missing, the bar keeps one open slot for the piece that fills it, never a "Level N check", since Repertoire has no round), the Progress card's area row, the Études area page (Drills → By topic → Études: the need, 2–3 études that fill it, then the one list), Repertoire's shelf caption, and the "My pieces" header (one line per piece-fed area, the area name in its own isolate).

## Owner decision 2026-12-19 (Études inside Repertoire)
- Études become a SUB-AREA of Repertoire (Repertoire › Pieces + Repertoire › Études), classical track only; no separate Études area (symmetry is not a reason). Per level: Pieces keep their count and variety rules; Études: one at L0–2, two of contrasting kind from L3. A learned étude counts only in Études, never toward the pieces. Navigation: Practice = Drills + Repertoire; the Études card/page leave Drills; Repertoire › Classical shows Pieces / Études per level. Mockup docs/mock-repertoire-etudes.html approved.

## 14. v0.5 as built (owner decision 2026-12-19: Études inside Repertoire)

Mockup: `docs/mock-repertoire-etudes.html` (approved with all its choices).

### 14.1 Measurement

- **No Études area.** `areaMap.ts` has no `etudes` row; `subAreas.ts` holds `etudes` as a sub-area of `repertoire` (beside `pieces`, `standards`, `memory`), O-classical (`SUB_SCOPE`), from Level 0, `outside`. The keys course has ten areas on every track again (classical: nine counted, Improvisation out of track).
- **The Repertoire level on the classical track** = the lower of its two sub-areas, once Études holds the level:
  - Repertoire › Pieces: the classical piece rules unchanged (3 learned pieces at the tier, 2 keys, character from L2, periods from L4); `libraryExercises(piano, classical)` keeps skipping études, so a learned étude never counts as a piece.
  - Repertoire › Études: the v0.4 variety rule unchanged (one étude at L0–2; two of contrasting kind from L3, the `part` tag), one clean whole run at target, credited down, no keys, no round.
  - **Catalogue latch kept (owner round 2, Q-D rejected):** Études holds the Repertoire level only once every level 0–8 holds its études (`etudesComplete()`; the open top is Level 3 today). Until then Repertoire = Pieces, and the Études line shows its level, its need and "Counts once every level has its études (now to Level N)". Reported to the owner as the one judgement call of this build.
  - **The latch opened (2026-12-21).** Czerny Op. 740 No. 2 filled the last gap (figures L7), so every level 0–8 holds its floor and `etudesComplete()` is true: Études now holds the Repertoire level on the classical track (the lower of Pieces and Études). Catalogue counts by level 0–8: fingers 10, 27, 15, 9, 3, 3, 4, 3, 3; figures 5, 3, 10, 8, 3, 7, 3, 3, 3. Repertoire's stored high-water and the course high-water are untouched, so a shown level never falls (tests/repertoireArea.test.ts, "the latch opening never lowers a shown level").
  - The jazz track: Repertoire › Standards (and Pieces) unchanged; no Études line, no étude slot.
- **One engine.** `progressView.repertoireRow` runs the one `axisRankStageA` → `promote` → `instrumentAreaLevel` path twice (Pieces; Études with `etudeRule`) and takes the lower core when Études counts. The row carries `pieceSubs` (`PieceSubLine`: level, next, cells, need, counts) and `subs = {pieces, etudes}`. The bar to the next Repertoire level holds the piece slots and the étude slots (`repertoireBarOf`).
- **Next need per sub-area.** `pieceNeed(course, src, 'pieces' | 'etudes')` and `pieceAreaNeeds` (Pieces first, Études second) over the one `repLadder.shelfOf`; `ui/pieceNeed.tsx` words unchanged ("Toward Level 3: one more étude of chords and moving between hands"). The Repertoire row's one need line is the sub-area that holds the level.
- **Never lose progress.** Étude records are written with Repertoire's (`row.area`), read back from `repertoire` and from the 0.232 store key `etudes` (read only). The owner's learned Czerny étude counts in Repertoire › Études; Repertoire's high-water (Level 1) stays.
- **Deleted:** the Études area row, its DA share (its 10 folded into Repertoire: classical 28, jazz 0), `isCounted`/`roundKindOf`/`testUnits` special cases (testUnits marks every Repertoire sub-area as a repertoire unit), the `subTree` Études extra, `levelLabel.etudesStarts`, the `AreaRow.etudes` field, `dailyPlan.currentEtude`.

### 14.2 Navigation (per the mockup)

- Practice: Drills and Repertoire. Drills has no Études chip, topic page or card (`EtudesCard.tsx` deleted; no pointer).
- Repertoire › Classical: My pieces (a learned étude says "Étude" in place of its catalogue number), then the need lines (Pieces, then Études), each with its 2 first picks tagged "Fills it: …"; then the levels under one fold rule (only the current level open), each split into Pieces / Études sub-lists with their counts, 4 rows each and their own "Show all N"; a folded level names both counts. A legend under the list explains Fills it, Learned and the percent. Desktop 1280: the left column holds search and composers.
- Skill map: one Repertoire tile with two sub-area lines (Pieces, Études), each with its level, its cells and its need; the hint "Pieces and études both count toward the next level" shows only when both count.
- A jazz-only learner sees no étude anywhere.
