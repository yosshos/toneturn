# SPEC-LH-FOUNDATIONS v0.1 (2026-12-17): every voicing written in Harmony before Comping and Solo use it; LH alone (and the two-hand grip alone) before hands together, in every Solo sub-area and in Comping

Doc status: draft — v0.1 for owner review: the owner's model of 2026-12-17 (Harmony = every voicing written on the staff, exact, in time, two-hand voicings too, taught before Comping or Solo use it; Comping and Solo apply voicings from chord symbols; LH alone, and in Comping the two-hand grip alone, before every hands-together step) checked against the catalogue; 5 audit findings verified in code; 18 new append-only step ids (2 more wait for Q2; no existing id moved or removed) plus the 6 LH-alone ids SOLO §1.5 reserved; the prep rule and the written-first rule as two sweep tests; the Bass RH-role waiver and the Harmonize LH-alone waiver stated; interplay with SPEC-VOICING-ENGINE (written vs free role, new voicing types); 4 owner questions; docs only (2026-12-17)

Docs only. This spec changes no app code. Code references are verified on commit `e8197b9f7` (0.215.0) plus `docs/SPEC-VOICING-ENGINE.md` v0.1. The catalogue dump used for the audit lists every shown piano step as `sub-area | content tier | step | title | items/hands`.

## תקציר בעברית

- **המודל של הבעלים (‏2026-12-17):** בהרמוניה כל פריסה כתובה על החמשה, מדויקת, ומתורגלת בקצב, גם פריסות לשתי ידיים. ההרמוניה מלמדת כל פריסה לפני שהליווי או הסולו משתמשים בה. בליווי ובסולו מנגנים את הפריסות מתוך סימני האקורדים. לפני כל שלב של שתי ידיים יש שלב של יד שמאל לבד, ובליווי גם שלב של הפריסה לשתי ידיים לבד.
- **מה מצאנו בקוד:** במנגינה באקורדים (רמות 5 עד 8) אין שלב של יד שמאל לבד. בליווי אין שלב של הפריסה לשתי ידיים לבד לפני רמה 7. פריסות בלי שורש, קוורטות ודרופ 2 משמשות רמה או שתיים לפני שההרמוניה מלמדת אותן. אין בהרמוניה שלב כתוב ל־‏⁨6/9⁩, לידיים נעולות, לידיים משותפות, לאוקטבות ממולאות ולדצימות ביד שמאל.
- **התיקון:** ‏18 שלבים חדשים, ועוד 2 אם תאשר את שאלה 2. נבנים גם 6 השלבים של יד שמאל לבד שכבר הוגדרו במפרט הסולו. אף מזהה קיים לא זז ולא נמחק. פער בסדר נסגר בשלב כתוב מוקדם יותר, לא בהזזת השלב הקיים.
- **שני מבחנים סורקים** שומרים על הכלל מעכשיו: כל פריסה שמנוגנת ברמה מסוימת נלמדה כתובה בהרמוניה עד אותה רמה, וכל תפקיד של יד שמאל בשתי ידיים תורגל קודם לבד.
- **4 שאלות לבעלים**, לכל אחת ברירת מחדל.

## 0. The owner's model and the decisions

**The owner's model (2026-12-17 [A]):**
1. **Harmony** = every voicing written on the staff, exact, practised in time, two-hand voicings included. Harmony teaches every voicing that Comping and Solo use, **before** they use it.
2. **Comping and Solo** apply those voicings freely, from chord symbols.
3. **Every Solo sub-area and Comping** has LH-alone practice of the exact LH role (and, in Comping, practice of the two-hand voicing alone) before its hands-together steps.

| # | Decision | Where |
|---|---|---|
| D1 | **The written-first rule (W):** every voicing type that sounds in a Solo or Comping item at content tier L is the subject of a written Harmony step (`build` or `connect`) at a tier ≤ L, placed before it on the path (lower rating) when the tiers are equal. | §1.2, §4.1, test LF2 |
| D2 | **The prep rule (P):** every Solo or Comping step with a hands-together item at tier L has its LH part's exact role (voicing type × rhythm class) practised LH alone in a step at tier ≤ L, placed before it; a Comping step in two-hand voicings (form b) has the two-hand grip practised in its comp rhythm, alone, in a step at tier ≤ L. | §1.3, §4.2–§4.3, test LF1 |
| D3 | **Fix by adding, never by moving.** Every gap is closed with a new append-only step at or below the first use. No existing step id, item id or tier changes (owner rule). | §4 |
| D4 | **One engine.** Every new step reuses a generator that exists today (the `hl-` ladder in `harmLadder.ts`, the chart cells of `k-cadlib`, `genComp`, `genLh`, `bossaLH`, the head-drill generators). One new general mechanism, the **part filter** (serve one hand's part of an existing two-hand item), replaces any per-module "LH version" code. | §3 |
| D5 | **Two waivers, stated and shown:** Bass's RH-role condition where a level has no Bass LH + RH item (the existing `rhWaived`), and Harmonize's LH-alone stage (its chords-alone counterpart is Harmony · `connect`). | §5 |
| D6 | **Written vs free (SPEC-VOICING-ENGINE §2 roles):** Harmony steps and the LH-part steps are role `written`; Comping and Solo steps from chord symbols are role `free`. The two sweep tests read voice types with `classifyVoicing`. | §6 |
| D7 | Pass rules frozen. Adding items to a tier changes that tier's item set, so levels are recomputed and the per-area change is shown to the owner before the switch (as SOLO §10.6 item 13). | §7 |

## 1. Definitions

### 1.1 Roles and stages

- **LH role** of an item: what the LH plays, as a pair (voicing type, rhythm class).
  - Voicing types are SPEC-VOICING-ENGINE §5 `VType`, plus the five this spec adds (§6.2): `six-nine`, `tenth`, `locked`, `filled-octave`, `shared`. A single bass note is type `bass`, a line is `line`.
  - Rhythm classes: `held` (one strike per chord), `in-2` (beats 1 and 3), `block-onsets` (struck with each melody block), `comp-rhythm` (a named comp rhythm: Charleston, reverse, anticipations, Red Garland, lead-ins, two-bar, waltz, Latin figures), `line` (a note per beat or 8th), `figure` (a written Latin figure).
- **Stages of one voicing type** (the order this spec enforces):
  1. **H-written** (Harmony): the type written on the staff, exact, in time; on every degree (`k-sharm` `hl-` ladder) and through progressions (`k-cadlib`, `voicings`).
  2. **H-written in rhythm** (Harmony · `connect`): the same, in a comp rhythm (the `k-cadlib` chart cells with a rhythm field, for example `~two-hand~charleston~`). Needed only for types that Comping uses in a comp rhythm.
  3. **Alone, from symbols** (Solo or Comping): one hand (or the two-hand grip) plays the role from the chart.
  4. **Together** (Solo or Comping): the hands-together step.

### 1.2 The written-first rule (W)

For every voicing type V and every Solo or Comping item at tier L that sounds V (read by `classifyVoicing`, §6): some Harmony step at tier ≤ L has V written. Same tier: the Harmony step's rating is lower (it comes first on the path).

### 1.3 The prep rule (P)

For every Solo (Bass, LH harmony, Chord melody) or Comping step S with a hands-together item at tier L:
- **P1:** each LH role of S's items is the role of an LH-alone item (hands `L`) at tier ≤ L, lower rating when the tier is equal.
- **P2 (Comping form b, two-hand voicings):** the two-hand grip of S in its comp rhythm is an item of a two-hand-alone step (the grip alone, no band and no texture beyond it) at tier ≤ L.
- **P3:** "exact" means the same type and rhythm class. The chord chart may differ (the LH-alone item may run the ii–V loop while S runs a head), except for rhythm class `block-onsets`, which only exists on the head's own melody rhythm, so its LH-alone item runs the same head phrase.
- **P4:** an LH that only doubles the RH (the montuno doubling, locked hands) has role `line` with the RH's rhythm; its alone item is the line in the LH.

## 2. The audit (each finding verified in code)

### 2.1 F1: Chord melody L5–L8 has no LH-alone stage

The dump lists 24 Chord-melody steps, all `RL` (tiers 5–8). The LH roles they hold, read from the generators:

| LH role | Steps (tier) | Code |
|---|---|---|
| a. one bass note (root or slash bass) struck with each RH block | `k-harm-13` (5), `k-harm-3, 4, 9` (7), `k-harm-5, 6, 7, 10, 11, 12` (8) | `headDrills.ts:340-346` (`genHarm`: `notes.push({ pitch: b, … hand: 'L' })`), `:285` (`genHarmWritten`) |
| b. bass in 2 | `k-tex-7, 9` (7) | `soloPianoDrills.ts:658-690` (shuttle, drape, melodic) |
| c. LH bass shell | `k-tex-6` (6) | `soloPianoDrills.ts:601-609` (`tx-under`: "an LH bass shell") |
| d. LH rootless voicing | `k-tex-8` (7) | `soloPianoDrills.ts:633-642` (`tx-oct`: "over an LH rootless voicing") |
| e. the melody doubled an octave below (locked hands) | `jazz-8` (7), `k-tex-10` (8), `k-tpair-10` (8) | `generate.ts:3643` `genLocked` (comment: "the LH doubles the melody an octave below"); `soloPianoDrills.ts:702-737` (`tx-closed`); `tpairDrills.ts` `genBlock` ("the LH doubling the melody an octave down") |
| f. So What's lower two, and root–5th where no block falls | `k-tex-12` (8) | `soloPianoDrills.ts:740-751` |
| g. shared hands: the bass and the two lowest shared notes | `k-harm-8`, `k-tex-14` (8); the ballad styles on the shared voicings `k-tex-15, 16, 19, 20` (8) | `headDrills.ts:320-330`; `soloPianoDrills.ts:758` ("on the shared-hands voicings") |

Roles c and d have LH-alone steps already (`k-lh-5, 6` tier 2; `k-comp-1` tier 3, `k-sharm-62` tier 5). Roles a, b (on the head), e, f and g have none.

**Not as the brief assumed:** `hm-drop2` and `hm-drop3` do not give the LH the dropped voice. The generator puts the whole block in the RH and only the bass in the LH (`headDrills.ts:334-346`: `const rh = [...v, …]` at `:339`). A drop 3 block spans more than an octave (its dropped voice sits an octave below its close position), so the RH part is out of reach for most hands. The drop-2 split (LH = the dropped voice) exists only in `tx-drop2`, row 11 of `k-tex`, which has no `STEP_SUB` row and is not shown. The split is how the sources teach it ("drop 2 / drop 3 split between the hands (the dropped voice in the LH)", `AUDIT-SCALES.md` [V-repo], cited in SOLO §1.5). This is owner question Q2.

### 2.2 F2: Comping has gaps in its alone stages

Verified:
- **No L2 LH-alone comp-rhythm step.** The LH comp-rhythm steps start at tier 3: `k-comp-1, 2` and `voicings-11` (all `lhharmony`, Solo, by SOLO §0 item 2). Comping's tier-2 jazz steps (`k-brazil-2, 3, 4`) put the comp rhythm in the RH over the bossa LH (`latinStyles.ts:360-393`).
- **Rootless voicings in the LH comp rhythms:** `compVoicings` (`soloPianoDrills.ts:875-883`) gives every `k-comp` step rootless A / B, from `k-comp-1` (tier 3). `voicings-11` is "Comping rhythms with rootless A / B voicings" (`generate.ts:2864`).
- **No two-hand-voicing-alone step in a comp rhythm in Comping.** The only items that strike two-hand A / B in a comp rhythm are Harmony · `connect` `k-cadlib-20, 21, 32, 35, 38, 41` (tier 7, written). Comping steps that use two-hand voicings (`k-gig-6, 8` tier 7, `k-ctx-13` tier 8, `k-tpair-12` tier 8 [check]) have no alone step.
- **No written-first, then from-symbols sequence** in Comping: Comping items are written on the staff as fixed voicings (the head comping `tn-*` items, `headDrills.ts:495-507`; the Latin figures), and nothing marks which Harmony step taught them.
- **§1.5 Solo forms unbuilt:** `k-montuno-30…39` and `k-harrisline-36…38` have no `STEP_SUB` row (`subAreas.ts:192` stops `k-montuno` at 20, `:166` stops `k-harrisline` at 35).
- **`k-pop-1, 2` (tier 2) before `accomp-7` (tier 4).** `k-pop-1` holds the LH root (`keysPop.ts:118-119`), covered by `k-lh-1` (tier 0). `k-pop-2` plays "LH root–5th–octave–5th in 8ths" (`keysPop.ts:130-131`); `accomp-7` is a different pattern (the 1-5-8-9-10 sweep, `subAreas.ts:150`). So `k-pop-2`'s LH role has no alone step at all.
- **`k-brazil-5` (tier 3) before `k-brazil-10` (tier 5):** `bz-pick` is the bossa LH with the surdo pickups (`bossaLH(…, 'pickups')`, `latinStyles.ts:377-381`) and a **rootless** RH. `k-brazil-10` is the samba surdo, a different pattern. The pickups LH has no alone step.
- **The montuno LH doubling:** `mt-hands`, `mt-ant`, `mt-band`, `mb-fast`, `mb-band`, `cc-hands`, `cc-band` double the RH line in the LH (`latinStyles.ts:483`): `k-montuno-6` (tier 4), `-7, 15` (5), `-8, 9, 16` (6), `-11, 17` (7), `-18` (8). No step plays that line LH alone.
- **Discrepancy to settle at build:** SOLO §1.5 row 10 says `k-harrisline-8` is `hands: 'RL'` [V]; the catalogue dump lists `hl-upbeat#0/R`, `hl-upbeat#1/R`. If it is RL, its LH (root + 7th on the upbeats) is covered by `k-harrisline-37` (§4.3).

### 2.3 F3: Harmony has no written step for five voicings

| Voicing | First use (tier) | Harmony written step today |
|---|---|---|
| 6/9 | `k-brazil-7` "6/9 and 4ths voicings" (3; `latinStyles.ts:389-393`, RH `'color'`) | none |
| Locked hands (Shearing) | `jazz-8` (7) | none (`jazz-8` itself is Chord melody since SOLO v0.6) |
| Shared hands (Siskind) | `k-harm-8`, `k-tex-14` (8) | none |
| Filled octaves | `k-tex-8` "Octave melody, filled" (7) | none |
| LH tenths (root + 10th; 1-7-10) | `k-lh-3` option 1 "root + 10th" (1; `soloPianoDrills.ts:290-296`), `k-lh-6` "1-7-10" (2), `k-lh-10`, `k-gig-2`, `accomp-4` (6), `accomp-11`, `k-gig-6` (7) | none |

### 2.4 F4: Order gaps (used before Harmony writes them)

| Voicing | Used at (tier) | First written in Harmony (tier) | Verified |
|---|---|---|---|
| Rootless A / B | `k-brazil-3` (2), `k-brazil-5` (3; `bz-pick` RH `'rootless'`), `voicings-11`, `k-comp-1, 2` (3) | `voicings-4`, `voicings-13`, `k-cadlib-6` (4); `k-sharm-62` (5) | `latinStyles.ts:379`, `:858`; `soloPianoDrills.ts:875` |
| Quartal (3 notes) | `k-brazil-7` (3) | `k-sharm-59`, `voicings-7` (5) | `latinStyles.ts:862` |
| Drop 2 | `k-souljazz-4` "Drop 2 with ♭9, ♯9 and ♭13" (4, LH alone) | `k-sharm-15`, `k-vl-6`, `k-cadlib-10` (5) | dump: `chart~set:sj-blues-alt~drop2~charleston~comp#0/L` |
| Three-note shells 1-3-7 / 1-7-3 | `k-lh-5` (2), `k-lh-6` 1-7-10 (2), `k-brazil-2` shells (2) | `k-sharm-57` (4). `voicings-3` (tier 2) is the **two-note** shell only (1-7 and 1-3: `generate.ts:2527-2545`) | the brief's "check": confirmed, a gap |

The altered tensions of `k-souljazz-4` are written earlier (`k-reharm-1` "Altered dominants in ii–V–I", tier 3): no gap there.

### 2.5 F5: Harmonize and Bass

- **Bass** has home LH + RH items only at tier 2 (`k-tex-1`) and tier 5 (`k-pop-6`). Tiers 3, 4, 6, 7, 8 have none; the RH-role condition (SOLO §10.2 item 2, `axisRank.ts:234-240`) is already waived there by `rhWaived`, but no spec states it per level.
- **Harmonize:** every item in the dump is `RL` (the learner plays the melody from L0, `rbTop` is true at every level, `rbrDrills.ts:37`). So Harmonize has hands-together items at every tier; what it has none of is an **LH-alone** stage. The brief's wording ("no hands-together item") fits Bass, not Harmonize; §5 states both waivers.

## 3. The one mechanism this spec adds: the part filter

- `DrillSpec.part?: 'L' | 'R'` [P]. Applied once, in the one drill pipeline after any generator: keep the notes of that hand; keep each `chordSets` entry's pcs that the kept notes hold; set `hands` to the part. The other hand's notes are shown on the staff in grey and are not graded; the app may sound them as the accompaniment (decided at the mockup).
- The item id includes the hands (`generate.ts:409-410`), so a part item is a new item. It never shares a pass with its source item.
- Shared hands: a part item of `hm-shared` / `tx-shared` reads the source phrase but writes only its own new id. `sharedFrozen.ts` and every 0.214 id are untouched (VOICING-ENGINE D10).
- Every new LH-alone step of §4.2 for a role that exists only inside a two-hand texture uses the part filter. A role that has its own LH generator (`genLh`, `genComp`, `bossaLH`) uses that generator.

## 4. The new steps (append-only ids; confirmed free at build)

Ids continue each family: `k-sharm` ends at 64, `voicings` at 17, `k-cadlib` at 41, `k-tex` at 20, `k-comp` at 8, `k-pop` at 6, `k-brazil` at 14, `k-montuno` at 20 with 21–39 reserved by SOLO §1.5 (`subAreas.ts`, `harmLadder.ts:1049`, `generate.ts:7753-7770`, `latinStyles.ts:855-868`). Each new step's tier is a spec-set value in `TIER_OVERRIDE` (`contentTier.ts`, lookup step 1), and its path rating sits below the step it precedes. Tiers are per step (`contentTier(l.id)`), so an item shared with a later step (H3, H4, H5 reuse first items of `voicings-4`, `k-sharm-59`, `k-cadlib-10`) keeps each step's own tier. Every step uses its family's key set (all 12 keys by the key-set rules), starts untimed and then goes to tempo (`rubato.ts`, memory `rubato-then-tempo`), and has the count-in, the click and the now-cue (memory `timing-cue-always`).

### 4.1 Harmony: written steps (fix F3, F4)

| # | Id | Sub-area | Tier | Hands | Content | Generator reused | Precedes |
|---|---|---|---|---|---|---|---|
| H1 | `k-sharm-65` | build | 1 | L | Tenths: root + 10th on every degree (major), then 1-7-10 on ii–V–I | `hl-` ladder, new kind `hl-10` (the `bpShell(c, '10')` grip of `genLh`, `soloPianoDrills.ts:290-296`) | `k-lh-3` op 1 (1), `k-lh-6` (2), `k-lh-10`, `k-gig-2`, `accomp-4` (6), `accomp-11`, `k-gig-6` (7) |
| H2 | `k-sharm-66` | build | 2 | L | Shells 1-3-7 and 1-7-3 on every degree, major only, LH alone; then written in the Charleston through ii–V–I | `hl('sh', [0], { hands: 'L' })` (the major row of `k-sharm-57`, LH; a new item by its hands); chart cell `chart~lv:two-five-one~shell~charleston~comp` | `k-lh-5, 6`, `k-brazil-2` (2); `k-tex-3` (4) |
| H3 | `voicings-18` | build | 2 | L | Rootless A / B through ii–V–I in major, whole notes, then written in the Charleston | `generate.ts` kind `rootless`, option 0 (the first item of `voicings-4`); chart cell `chart~lv:two-five-one~rootless~charleston~comp` | `k-brazil-3` (2); `k-brazil-5`, `voicings-11`, `k-comp-1, 2` (3) |
| H4 | `k-sharm-67` | build | 3 | R | 6/9 and 4ths: 1-3-6-9 on I and IV, the 4ths grip 3-6-9-5 on I, the 3-note quartal stack on ii (dorian) | `hl-` ladder: new kind `hl-69`; `hl('q3', [1])` (dorian row of `k-sharm-59`) | `k-brazil-7` (3) |
| H5 | `k-cadlib-42` | connect | 4 | L | Drop 2 · ii–V–I in major and minor, whole notes, then written in the Charleston | chart cells `chart~cad:ii-v-i~drop2~whole~comp`, `chart~cad:m-ii-v-i~drop2~whole~comp` (the first two items of `k-cadlib-10`), `chart~cad:ii-v-i~drop2~charleston~comp` (the rhythm field as in `k-cadlib-20`) | `k-souljazz-4` (4) |
| H6 | `k-sharm-68` | build | 6 | RL | Filled octaves: the RH octave with 1–2 chord tones inside, over an LH rootless grip, through ii–V–I | `hl-` ladder, new kind `hl-fill` (the `tx-oct` cell rule, `soloPianoDrills.ts:633-655`, on a chart instead of a head) | `k-tex-8` (7) |
| H7 | `k-sharm-69` | build | 6 | RL | Locked hands on the 6th-diminished scale: a close block under each scale note, the LH doubling the top an octave below | `genLocked` (`generate.ts:3643`) on the scale (option: scale instead of a melody) | `jazz-8` (7); `k-tex-10`, `k-tpair-10` (8) |
| H8 | `k-sharm-70` | build | 7 | RL | Shared-hands voicings (Siskind's palette) through ii–V–I and I–vi–ii–V, written | the `voiceLead` `shared` type and `sharedHands` split (`headDrills.ts:320-330`) on a chart; new item ids | `k-harm-8`, `k-tex-14, 15, 16, 19, 20` (8) |

Verified theory only: tenths, three-note shells, rootless A / B, drop 2, locked hands and the 6th-diminished scale are already in the repo with sources (SOLO §1.5, `BARRY-HARRIS-THEORY.md`, PSJP-B). **[P] at build:** the 6/9 4ths grip (3-6-9-5) and filled-octave rule need one cited source each before H4 and H6 ship (Levine, *The Jazz Piano Book*, is the first to check).

### 4.2 Solo: LH-alone steps (fix F1, F2 Solo side)

| # | Id | Sub-area (Q1) | Tier | Hands | Role (type × rhythm) | Generator reused | Precedes |
|---|---|---|---|---|---|---|---|
| S1 | `k-tex-21` | chordmelody | 5 | L | bass × block-onsets, on the head phrase | part filter `L` of `hm-triad` and `hm-close` phrase items | `k-harm-13` (5); `k-harm-3, 4, 9` (7); `k-harm-5, 6, 7, 10, 11, 12` (8) |
| S2 | `k-tex-22` | chordmelody | 6 | L | bass × in-2, on the head | part filter `L` of `tx-shuttle`, `tx-drape` | `k-tex-7, 9` (7) |
| S3 | `k-tex-23` | chordmelody | 6 | L | line × the melody's rhythm, an octave below (locked hands' LH) | part filter `L` of `locked` and `tx-closed` | `jazz-8` (7); `k-tex-10`, `k-tpair-10` (8) |
| S4 | `k-tex-24` | chordmelody | 7 | L | So What lower two (a 4th) × block-onsets, root–5th where no block | part filter `L` of `tx-sowhat` | `k-tex-12` (8) |
| S5 | `k-tex-25` | chordmelody | 7 | L | shared LH (bass + two lowest shared notes) × block-onsets | part filter `L` of `hm-shared` (new ids, §3) | `k-harm-8`, `k-tex-14, 15, 16, 19, 20` (8) |
| S6 | `k-tex-26` | chordmelody | 7 | L | drop-2 dropped voice (+ bass) × block-onsets | part filter `L` of `hm-drop2` **after Q2** | `k-harm-4` (7); `k-harm-6` (8) |
| S7 | `k-tex-27` | chordmelody | 8 | L | drop-3 LH (bass + dropped voice) × block-onsets | part filter `L` of `hm-drop3` **after Q2** | `k-harm-5, 7` (8) |
| S8 | `k-comp-9` | lhharmony | 2 | L | shell × comp-rhythm (on 1 and 3; Charleston), from the chart | `genComp` with a voicing parameter: `compVoicings(cs, 'shell')` (today rootless only, `soloPianoDrills.ts:875`) | `k-comp-1, 2`, `voicings-11` (3); the shells-in-rhythm stage before rootless |
| S9 | `k-pop-7` | bass | 2 | L | line × 8ths (root–5th–octave–5th) | part filter `L` of `kp-broken` (`keysPop.ts:130-131`) | `k-pop-2` (2); `k-pop-3, 4` (3) [check their LH at build] |
| S10 | `k-brazil-15` | bass | 3 | L | bossa bass with the surdo pickups | `bossaLH(n, segs, bars, 'pickups')` alone, as `bz-lh` does with `'halves'` (`latinStyles.ts:360-381`) | `k-brazil-5, 6` (3) |
| S11 | `k-montuno-40` | comping (Q1) | 3 | L | line × figure (the montuno line an octave below) | part filter `L` of `mt-hands` | `k-montuno-6` (4) and every doubling step (§2.2) |
| S12 | `k-montuno-30…34`, `k-harrisline-37` | lhharmony | per SOLO §1.5 | L | the Latin figures and the upbeat shells in the LH | as SOLO §1.5 (ids reserved there) | `k-montuno-35…39`, `k-harrisline-38` |

Coverage of the roles the brief named: root / bass in 2 → S1, S2; drop-2 dropped voice → S6; drop 3 LH → S7; the 6-dim block's LH part → S1 (its LH is the bass, `hm-sixdim` is a `genHarm` style); closed lower voices → S3 (`tx-closed`'s LH doubles the melody, it does not take lower voices); So What lower voices → S4; shared-hands LH → S5. Roles c and d of §2.1 are already covered (§2.1).

Several success items per stage (memory `curriculum-flow-rule`): S1–S7 take one item per served head phrase of their source step (two or more heads each, as the source steps do); S8–S11 two options each, as their families do.

### 4.3 Comping: two-hand-alone and the written-first sequence (fix F2 Comping side)

| # | Id | Sub-area | Tier | Hands | Content | Generator reused | Precedes |
|---|---|---|---|---|---|---|---|
| C1 | `k-comp-10` | comping | 7 | RL | Two-hand voicings A / B in the comp rhythms (Charleston, reverse, anticipations), from the chart, no band | `genComp` with `compVoicings(cs, 'two-hand')` (the grip of `k-sharm-61`) | `k-gig-6, 8` (7); `k-ctx-13`, `k-tpair-12` (8) |

The Comping sequence per voicing type, with today's and the new steps:

| Type | 1 H-written | 2 H-written in rhythm | 3 alone, from symbols | 4 together |
|---|---|---|---|---|
| shells | `voicings-3` (2, two-note), **H2** (2) | **H2** Charleston items (2) | **S8** `k-comp-9` (2) | `k-brazil-2` (2), `k-tune-3` (6) |
| rootless A / B | **H3** (2), `voicings-4` (4) | **H3** Charleston item (2), `voicings-14` (4) | `k-comp-1, 2` (3) | `k-brazil-3` (2) †, `k-tune-4` (7) |
| 6/9, 4ths | **H4** (3) | — | `k-brazil-7` is itself RH over the bossa LH | `k-brazil-7` (3) |
| drop 2 | **H5** (4), `k-sharm-15` (5) | **H5** Charleston item (4) | `k-souljazz-4` (4) | `k-tune-5` (7) |
| two-hand A / B | `k-sharm-61`, `voicings-9` (6) | `k-cadlib-20, 21` (7) | **C1** `k-comp-10` (7) | `k-gig-6, 8` (7), `k-ctx-13` (8) |
| RH four notes over a root | `k-sharm-63` block 9ths (6) [P: same grip family, check at build] | — | the LH is a root (`k-lh-1`, tier 0); the RH grip alone is not in the owner's model | `k-gig-4` (6) |

† `k-brazil-3` (tier 2) puts rootless voicings in a comp rhythm one tier before their alone stage (`k-comp-1`, tier 3). H3 closes the written gap at tier 2; the alone gap is closed by S8 only for shells. Closing it for rootless at tier 2 would need a rootless copy of S8 at tier 2. **Not added:** the RH of `k-brazil-3` is the bossa figure, not an LH comp rhythm, so its exact alone role is the RH figure; RH-alone prep is not part of the owner's model. Listed as a known exception in LF1's allow-list (§8) until the owner says otherwise.

### 4.4 Counts

| Group | Ids | New ids |
|---|---|---|
| Harmony written (H1–H8) | `k-sharm-65…70`, `voicings-18`, `k-cadlib-42` | 8 |
| Solo LH alone (S1–S5, S8–S11) | `k-tex-21…25`, `k-comp-9`, `k-pop-7`, `k-brazil-15`, `k-montuno-40` | 9 |
| Comping two-hand alone (C1) | `k-comp-10` | 1 |
| Reserved by this spec, built only after Q2 (S6, S7) | `k-tex-26, 27` | 2 |
| **Total new ids** | | **18 now + 2 after Q2** |
| Built here, reserved earlier by SOLO §1.5 (S12) | `k-montuno-30…34`, `k-harrisline-37` | 6 (not new) |

## 5. The two waivers

- **W1, Bass (the RH-role condition, SOLO §10.2 item 2):** a Bass level L ≥ 2 needs one clean LH + RH item at ≥ L, **waived where the learner's track has no Bass LH + RH item in range**. Today that is jazz tiers 3, 4, 6, 7, 8 (home items: `k-tex-1` at 2, `k-pop-6` at 5), and any tier of a track whose Bass items are all LH alone [check the classical track tags at build]. The waiver is computed (`rhWaived`, `axisRank.ts:240`), never silent: the level card shows the line "No item with the right hand at this level yet" / "עדיין אין ברמה הזאת תרגיל עם יד ימין". Each SOLO §10.5 V6 fill (a head over walking bass, L5–L8) removes the waiver for its level.
- **W2, Harmonize (the prep rule's LH-alone stage):** Harmonize has no LH-alone stage by design. The chords the learner chooses are a rule, not a fixed LH part, so there is no exact LH role to practise alone. Its alone stage is Harmony · `connect` (the progression's chords written, no melody) and the S0 scaffold (the app plays the melody, SOLO §10.2). LF1 skips `reharm`.
- **Chord melody below L5:** empty by design (first gating level 5). S1 sits at tier 5, so the sub-area starts with its LH-alone stage.
- **A sub-area pass never comes from LH-alone items alone** where a hands-together item exists at the level (Chord melody included; same shape as the RH-role condition).

## 6. Interplay with SPEC-VOICING-ENGINE

### 6.1 Written vs free

| This spec's stage | VOICING-ENGINE role | Rhythm | Verdict |
|---|---|---|---|
| H-written, H-written in rhythm (Harmony) | `written` | `written` | the written voicing is the demand; the engine reports the type played |
| S1–S7, S11 (part items) | `written` | `written` | the part's written notes are the demand |
| S8–S10, C1 and every existing Solo / Comping step from the chart | `free` | `written` (comp rhythm named) or `free` (`k-comp-7` free comping) | tensions in context, time model, verdict classes; the named type per Q4 |

Every voicing taught in Harmony is therefore a `written` item before any `free` item uses it, which is the owner's model in engine terms.

### 6.2 What VOICING-ENGINE needs from this spec (amendment for its v0.2, not applied here)

- `VType` gains `six-nine` (1-3-6-9 and 3-6-9-5), `tenth` (root + 10th, 1-7-10), `locked` (a close block with the top doubled an octave below), `filled-octave` (an octave with 1–2 chord tones inside) and `shared` (Siskind's two-hand palette: the 0.214 shared ids keep their demand). Without them LF2 cannot tell these types apart from `close` / `spread` / `other`.
- A slow-rolled 10th is one voicing event (VOICING-ENGINE §6.1), so a learner who cannot stretch a 10th can roll it. No new rule.
- LF1 and LF2 call `classifyVoicing(pitches, chord)` on generated items only (no take), so they can run before the engine grades anything.

## 7. Effects and what stays

- **Ids:** no existing step, item or level id changes or is removed. Every new step is append-only. Item ids of part items differ by their hands.
- **Levels:** adding items to a tier changes its item set; pass rules are frozen, but a tier's outcome can move. Before switching, levels are recomputed for the owner's accounts and the per-area change is shown (the SOLO §10.6 item 13 procedure).
- **Offers:** the new prerequisites are **offers** through the one offer gate (PM §15 `canOffer`), never locks. An earlier clean take of a step counts when its prerequisite opens (SOLO §10.2 item 5).
- **No old layer:** no "LH version" generator per module; the part filter is the one mechanism. The retired `lefthand` / `melodychords` stay retired.
- **Display:** showing chord symbols instead of notes in `free` steps (Q3) is a display change. It needs an approved mockup before it is built (CLAUDE.md), and Hebrew and English screenshots at 390 and 1280 px.

## 8. Build list and tests (none of it is in this commit)

Build:
1. `DrillSpec.part` and the part filter in the drill pipeline (§3).
2. `compVoicings(cs, type)`: types `rootless` (today), `shell`, `two-hand`.
3. `hl-` ladder kinds `hl-10`, `hl-69`, `hl-fill`; `genLocked` scale option; the shared-hands chart option.
4. The rows of §4 in their families and in `STEP_SUB` (homes per Q1); their tiers in `TIER_OVERRIDE`; ratings below the step each precedes; track tags copied from the source step (S1–S7 and S11 run jazz heads and Latin figures, so they are jazz; H1–H2 are shared core); no other row moves.
5. SOLO §1.5's `k-montuno-30…34`, `k-harrisline-37` (S12) with their `melodychords`-era ids now homed in LH harmony (SOLO §10.3 last row).
6. VOICING-ENGINE v0.2 `VType` additions (§6.2).
7. Recompute and show the owner's level changes (§7).

Tests (run the related files in UTC and in local time):
- **LF1 prep sweep** (a principle sweep, memory `principle-sweep-tests`): for every step homed in `bass`, `lhharmony`, `chordmelody` or `comping` with an RL item at tier L, every LH role of its items (type by `classifyVoicing`, rhythm class from onsets) is the role of an L item in a step at tier ≤ L with a lower rating when equal (P1, P3, P4); a Comping step in two-hand voicings has its grip × rhythm in a two-hand-alone step at ≤ L (P2). `reharm` is skipped (W2). An allow-list holds today's exceptions with a reason each (`k-brazil-3` §4.3 †; the steps marked [check]) and can only shrink.
- **LF2 written-first sweep:** every voicing type sounding in a Solo or Comping item at tier L appears in a Harmony (`build` / `connect`) item at tier ≤ L, lower rating when equal.
- **LF3 append-only:** a snapshot of every step id, level id and tier before this build; after it, all old entries are equal and every new id is new.
- **LF4 timing and keys:** each new step starts untimed, then tempo; has count-in, click and now-cue; uses its family's key set.
- **LF5 shared ids:** `sharedFrozen.ts` unchanged; S5's items have new ids; no 0.214 item's notes change.
- **LF6 part filter:** a part item grades only its hand's notes, through the one scorer; its id differs from its source; its source item is unchanged.
- **LF7 waivers:** a Bass level with no LH + RH item in range passes on LH-alone items with the waiver line shown; a Chord melody level with a hands-together item in range does not pass on S1–S7 alone.

## 9. Owner questions (each with a default)

**Q1. Where do LH-alone steps live when the LH part exists only inside a two-hand texture** (S1–S7: chord melody's LH; S11: the montuno doubling)?
- (a) In the sub-area of the step they prepare (Chord melody; Comping for S11), each sub-area holding its own LH-alone stage, as the owner's model says "every Solo sub-area and Comping"; Chord melody's also-credit Bass by the bass part (SOLO §10.2 item 3).
- (b) In Bass or LH harmony by the SOLO §10.3 rule (a single bass note or a line → Bass), with the prerequisite as an offer link only.
- *Default: (a).* An LH part played alone is not yet the sub-area's skill, but it is its first stage, and (a) keeps every ladder complete in one place.
- מנגינה באקורדים ומונטונו: שלב יד שמאל לבד נמצא באותו תחום של התרגיל לשתי ידיים? ברירת מחדל: כן.

**Q2. Drop 2 and drop 3 under the melody** (`k-harm-4…7`): today the RH plays the whole block (over an octave for drop 3) and the LH only the bass. Switch to the split the sources teach (LH = the bass and the dropped voice; RH = the upper three with the melody) and add S6, S7?
- *Default: yes.* Item ids stay; their notes change, so earlier passes stay recorded but the item content is new (shown to the owner before the switch).
- דרופ 2 ודרופ 3 מתחת למנגינה: להעביר את הקול שירד ליד שמאל, כמו במקורות? ברירת מחדל: כן.

**Q3. Comping and Solo steps from chord symbols:** show the chart only, with a "show notes" switch that starts off once the type's Harmony step is clean? Or keep the notes written as today?
- *Default: chart only, with the switch.* This is the owner's model ("apply them freely from chord symbols"). Needs a mockup first.
- ליווי וסולו: להציג רק סימני אקורדים, עם מתג ״הצג תווים״? ברירת מחדל: כן.

**Q4. A from-symbols step that names a voicing type** ("rootless", "shells"): must the learner play that type (any position, any inversion), or does any correct voicing pass?
- *Default: the named type, in any position.* Any other correct voicing is not marked wrong; it gets the line "you played shells; this step asks for rootless" and that event does not count as clean. This keeps today's demand, so no pass rule moves. Changing verdicts beyond that is VOICING-ENGINE Q1–Q6.
- תרגיל מסימני אקורדים שמבקש סוג פריסה: חייבים לנגן את הסוג הזה? ברירת מחדל: כן, בכל מיקום.

## 10. Self-review

### 10.1 Round 1: holes

| Hole found | Fix in this version |
|---|---|
| The brief's "drop-2 dropped voice" and "drop 3 LH" roles do not exist in the shown steps (`hm-drop2/3` give the LH only the bass). Building S6, S7 as written would drill a role no step uses. | §2.1 states the code; S6, S7 wait for Q2. |
| An LH-alone copy of a shared-hands item could collide with the frozen 0.214 ids. | Part items have new ids by their hands (`generate.ts:409-410`); LF5. |
| Adding steps to a tier can change a level without any rule changing. | D7, §7: recompute and show before the switch. |
| The prep rule as first drafted ("same role") was untestable: role was undefined. | §1.1 defines role = type × rhythm class; LF1 reads it from generated items. |
| `k-brazil-3` would fail LF1 even after all fixes (its alone role is an RH figure). | Named exception in LF1's allow-list, with the reason (§4.3 †). |
| Harmonize would fail LF1 by construction. | W2 states why; LF1 skips `reharm`. |
| `classifyVoicing` has no type for 6/9, tenths, locked, filled octaves, shared. | §6.2 amendment for VOICING-ENGINE v0.2. |
| Two sources (6/9 4ths grip, filled-octave rule) were not opened. | Marked [P]; H4 and H6 do not ship before a source is cited. |

### 10.2 Round 2: a re-read, then the adversarial learner

Re-read of v0.1's first draft:

| Hole found | Fix |
|---|---|
| The Comping sequence ran backwards for shells, rootless and drop 2: the written-in-rhythm stage (`k-cadlib-1` tier 3, `voicings-14` tier 4, `k-cadlib-10` tier 5) came after the alone stage (S8 tier 2, `k-comp-1, 2` tier 3, `k-souljazz-4` tier 4). | H2, H3 and H5 each gain a written Charleston item (the chart-cell rhythm field `k-cadlib-20` already uses), so stage 2 sits at the same tier as stage 1, before stage 3. |
| A draft step C2 (the RH grip of `k-gig-4` alone) went beyond the owner's model, which asks for LH alone and the two-hand grip alone, not RH alone. | Removed. |
| W1 claimed "no classical Bass step is built" without checking track tags. | Reworded to the rule; tags read at build. |
| New steps had no track tags. | Build item 4: tags copied from the source step. |

The adversarial learner:


| Learner | What happens | Holds? |
|---|---|---|
| Skips Harmony, goes straight to Comping | The new prerequisites are offers; access stays open; the learner can play. Earlier clean takes count once the Harmony step opens (§7). | yes |
| Small hand, cannot stretch a 10th (H1 at tier 1) | A rolled 10th is one voicing event (VOICING-ENGINE §6.1); the roll passes. | yes, if VOICING-ENGINE lands first; until then H1 grades by chord sets in a window, which already tolerates a short roll [check the window at build] |
| Plays only the LH-alone steps of Chord melody to get the level | §5 last bullet and LF7: no Chord melody pass from S1–S7 alone. | yes |
| Plays shells in a "rootless" step and complains it counts as wrong | Q4 default: not wrong, named, not clean for that step; the line says what the step asks. | yes (never a bare not-yet) |
| Farms one shared-hands phrase for two credits (S5 + `k-harm-8`) | Different items, different ids; E4 needs two sources per level; S5's credit is Chord melody's LH-alone stage only. | yes |
| A tier-2 jazz learner meets rootless voicings (H3) one tier earlier than before | H3 is a written step on the ii–V–I loop, one option, untimed first; it was already demanded at tier 2 by `k-brazil-3`, so the load is not new, only taught first. | yes; flagged for the owner's level-change review (§7) |
| A classical-only learner | Every new step is jazz except H1 (tenths), H2 (shells) and the part filter; H1 and H2 sit in the shared core (`build` S scope). A classical learner meets H1 at tier 1 as a written grip, no jazz content. | check `SUB_SCOPE` at build: if `build` items are track-tagged, H1–H2 are tagged S |

## 11. Spec-check checklist (`.claude/skills/spec-check`)

- **Step 0 (resolution gate):** n/a. No rule, threshold or sim target changes; pass rules are frozen. The only effect on levels is the item set of a tier (§7), shown to the owner before the switch.
- **1–6 Measurement:** the evidence unit, clean, the pass (sessions ≥ 2 h apart), freshness, `creditOf` / `axisRankStageA` / `promote()` and the round are unchanged; the new steps feed them as any step does. The one new condition shape (no pass from LH-alone items alone, §5) is the existing `rh` condition's shape, read by `axisRank.ts`, no second scorer. Challenge keeps rising: the new steps sit below the steps they precede, never above.
- **7 Courses:** piano only. Guitar, bass and voice have no LH-alone notion; the part filter is general, and guitar comping gets the written-first rule when its voicing ladder is specified (VOICING-ENGINE D1 lists guitar comping).
- **8 Modules:** the new steps enter every module that serves steps by sub-area (key session, by topic, daily workout, level test sections by sub-area, rounds) through `STEP_SUB`; licks, Encore, the piece coach, My song and games serve no LH roles: n/a.
- **9 Inputs:** MIDI grades everything. On the mic, `classifyVoicing` reads no type (VOICING-ENGINE §5): LF1 / LF2 run on generated items, not takes; a mic take of a type-named step shows "type not measured" for Q4, never a guessed fail.
- **10–14 Journeys:** a beginner sees H1 (tenths) at Level 1 only as one more written grip, rolled allowed; no zeros, no empty cells added (Chord melody L0–L4 stay empty by design). A returner and a placed strong player keep every pass (ids unchanged); new steps open as offers. Teacher view lists the new steps like any other. Never lose progress: no flow is added.
- **15–16 Adversarial:** §10.2.
- **17 Constants:** no new numbers. Tiers of new steps are placements against the steps they precede, each named in §4.
- **18–19a Display:** Q3 is the only display change; mockup first, then Hebrew and English screenshots at 390 and 1280 px with the longest titles. Not in this commit.
- **20 No two layers:** no per-module LH copy; the part filter is the one mechanism; `compVoicings` gains a type parameter instead of a second function.
- **21 Amendments:** SPEC-VOICING-ENGINE v0.2 (§6.2 `VType`s); SPEC-SOLO-PIANO §10.2 item 1 (LH alone also first in Chord melody, per Q1) and §1.5 (S12 built here); SPECS-INDEX row added.
- **22 Owner principles checked:** one shared engine, no two layers, curriculum flow (no gaps, several items per stage), all 12 keys, rubato then tempo, timing cue always, verified theory only (H4, H6 sources [P]), pass rules frozen, never a bare not-yet (Q4 line, W1 line), exercise fits one screen (part items are one hand of an item that already fits).
- **Adversarial simulation (§2 of the skill):** n/a, no rule that moves a level or a tempo changes.
- **Red team (§3 of the skill):** not run in this pass (the brief asked for two self-review rounds); due before the build starts.
