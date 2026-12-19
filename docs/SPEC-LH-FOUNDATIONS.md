# SPEC-LH-FOUNDATIONS v0.2 (2026-12-18): every voicing written in Harmony before Comping and Solo use it; LH alone (and the two-hand grip alone) before hands together; in Solo piano a right-hand ladder over every new LH pattern; balance and explicit prerequisites across Harmony, Comping and Solo piano

Doc status: canonical — approved by the owner 2026-12-18 (every recommendation; Q2, Q5 compressed, Q7, Q8, Q9 by their defaults; Harmony prerequisites close a step, §7) and built; §15 lists where the build differs. Q6 (the other hand greyed), the per-chord A / B tag, the faded instruction and the closed look wait for their mockups (2026-12-18)

Docs only. This spec changes no app code. Code references are verified on commit `e8197b9f7` (0.215.0) plus `docs/SPEC-VOICING-ENGINE.md` v0.1. The catalogue dump used for the audit lists every shown piano step as `sub-area | content tier | step | title | items/hands`.

## תקציר בעברית

- **המודל של הבעלים (‏2026-12-17):** בהרמוניה כל פריסה כתובה על החמשה, מדויקת, ומתורגלת בקצב, גם פריסות לשתי ידיים. ההרמוניה מלמדת כל פריסה לפני שהליווי או הסולו משתמשים בה. בליווי ובסולו מנגנים את הפריסות מתוך סימני האקורדים. לפני כל שלב של שתי ידיים יש שלב של יד שמאל לבד, ובליווי גם שלב של הפריסה לשתי ידיים לבד.
- **מה מצאנו בקוד:** במנגינה באקורדים (רמות 5 עד 8) אין שלב של יד שמאל לבד. בליווי אין שלב של הפריסה לשתי ידיים לבד לפני רמה 7. פריסות בלי שורש, קוורטות ודרופ 2 משמשות רמה או שתיים לפני שההרמוניה מלמדת אותן. אין בהרמוניה שלב כתוב ל־‏⁨6/9⁩, לידיים נעולות, לידיים משותפות, לאוקטבות ממולאות ולדצימות ביד שמאל.
- **התיקון:** ‏18 שלבים חדשים, ועוד 2 אם תאשר את שאלה 2. נבנים גם 6 השלבים של יד שמאל לבד שכבר הוגדרו במפרט הסולו. אף מזהה קיים לא זז ולא נמחק. פער בסדר נסגר בשלב כתוב מוקדם יותר, לא בהזזת השלב הקיים.
- **שני מבחנים סורקים** שומרים על הכלל מעכשיו: כל פריסה שמנוגנת ברמה מסוימת נלמדה כתובה בהרמוניה עד אותה רמה, וכל תפקיד של יד שמאל בשתי ידיים תורגל קודם לבד.
- **4 שאלות לבעלים**, לכל אחת ברירת מחדל.
- **גרסה ‏⁨0.2⁩ (‏⁨2026-12-18⁩): הכלל החדש שלך.** בסולו פסנתר כל דפוס חדש של יד שמאל מתחיל לבד. אחר כך מוסיפים מעליו יד ימין פשוטה, שמתקדמת בשלבים: צליל אקורד אחד מוחזק, צלילי אקורד בקצב פשוט, קו קצר, ורק אז מנגינה או אלתור.
- **מה יש היום:** לכל ‏⁨19⁩ הדפוסים שיש מעליהם מנגינה או אלתור יש שלב של יד שמאל לבד. השלבים שבאמצע כמעט לא קיימים.
- **התיקון:** ‏⁨23⁩ שלבים חדשים (ברירת המחדל, רמפה מקוצרת), או ‏⁨39⁩ ברמפה מלאה. אף מזהה קיים לא משתנה.
- **איזון:** הליווי דל ברמה ‏⁨5⁩, הבס ריק ברמה ‏⁨7⁩, והמנגינה באקורדים קופצת חזק ברמות ‏⁨7⁩–‏⁨8⁩. מוצעים שלבים חדשים.
- **דרישות קדם:** טבלה אחת שנוצרת אוטומטית אומרת לכל שלב איזה שלב בהרמוניה מלמד קודם את מה שהוא דורש. נמצאה הפרה אמיתית אחת: שלדים בשני צלילים מופיעים לפני שההרמוניה מלמדת אותם. התיקון הוא שלב הרמוניה חדש ברמה ‏⁨1⁩. בכרטיס התרגיל תופיע שורה קצרה ״צריך: …״.
- **מודל שלושת התחומים (אישרת):** בהרמוניה לומדים כל פריסה מהתווים. בליווי מנגנים אותה מסימני אקורדים ומהנחיה שאומרת איזה סוג פריסה. בסולו יד שמאל עושה אותו דבר, ואחר כך מצטרפת יד ימין בהדרגה. חסר היום: תווית ‏⁨A⁩/‏⁨B⁩ מעל כל אקורד. זה צריך סקיצה.
- **6 שאלות פתוחות:** רמפה מלאה או מקוצרת, דרופ 2/3, יד ימין באפור בתרגילי יד שמאל, ‏⁨7⁩ החריגים, האם ההנחיה מתרופפת עם הרמה, ואילו סולמות פתוחים בתרגילים מסימני אקורדים. לכל אחת ברירת מחדל.
- **אושר ונבנה (‏⁨2026-12-18⁩):** כל ההמלצות אושרו. שלב בליווי או בסולו נסגר עד שעוברים את השלב בהרמוניה שהוא צריך. לחיצה עליו פותחת את השלב בהרמוניה. טייק נקי אחד מספיק כדי לפתוח. המראה של שלב סגור, התגיות A/B וההנחיה המתרופפת מחכים לסקיצה. ההבדלים מהמפרט בסעיף ‏⁨15⁩.

## The three-area model (owner 2026-12-18 [A]; the opening rule of this spec)

| Area | What the learner does | How the voicing is given |
|---|---|---|
| **Harmony** | Learns every voicing **from the staff**, written and exact: single chords and progressions with voicings, LH, RH and two-hand voicings. Rubato first, then rising tempos. | Notes on the staff. |
| **Comping** | Plays the same voicings and progressions **from chord symbols plus an instruction naming the voicing type**, for example "ii–V–I in C♯ minor, two-hand voicings". The learner recalls the shape learned in Harmony; there is no staff. Slowly, with rhythm. | Chord symbols + the type instruction. |
| **Solo piano** | The LH plays, from chord symbols plus the instruction, what it first saw written in Harmony (a voicing type or an accompaniment type). Then the RH is added step by step (the RH ladder, §12). | Chord symbols + the type instruction; the RH by its rung. |

**Rules that follow from it** (checked at build by LF8, §14.4):
- **M1 counterpart:** every voicing or progression type written in Harmony has a Comping counterpart and a Solo-from-symbols counterpart, unless it is marked as one area's texture only (locked hands and filled octaves are solo textures; two-hand voicings have no LH-alone Solo form).
- **M2 instruction:** every from-symbols item names its voicing type. When the type alternates by chord (rootless A → B, two-hand A → B), the instruction says so **per chord**: a small "A" / "B" tag over each chord symbol.
- **M3 bridge:** the first from-symbols step of a type in an area is a bridge step. It runs the same progression from symbols with the approved Show notes switch **on** (`docs/mock-from-symbols.html`), before the steps where the notes are hidden.

**The catalogue against the model** (first level where each type sounds, read by `classifyVoicing` on `6b6b49fa2`; "from symbols" = today a chart or comp step, still shown with notes until Q3 is built):

| Type | Harmony (staff) | Comping | Solo LH | Gap |
|---|---|---|---|---|
| close triads / 7ths | L0 `cadences-1` | L2 `k-gospel-1` | L2 `k-nola-3` | — |
| shells 1-3-7 / 1-7-3 | L0 `cadences-11` | L2 `k-first-11` | L1 `k-lh-2` | — |
| two-note shells | L2 `voicings-3`; L1 after V1 (`k-sharm-71`) | L2 `k-pop-2` | L1 `k-lh-3` | fixed by V1 (§14.3) |
| tenths | L1 `k-sharm-65` | L2 `k-pop-2` | L1 `k-lh-3` | — |
| spread / open | L0 `cadences-1` | L2 `k-gospel-1` | L4 `k-tex-3` | — |
| rootless A / B | L2 `voicings-18` | L2 `k-brazil-3` | L3 `k-comp-1` | — |
| 6/9 and 4ths | L3 `k-sharm-67` | L3 `k-brazil-7` | — | **G1:** no Solo LH form. Low priority: the 6/9 grip is an RH colour in the sources. Listed, no step proposed. |
| quartal | L3 `k-sharm-67` | L6 `k-reharm-5` | L7 `k-ctx-3` | — |
| drop 2 | L4 `k-cadlib-42` | L6 `k-brazil-12`; L5 with F-B2 `k-comp-18` | L4 `k-souljazz-4` (grip) | fixed by F-B2 (§13.3) |
| drop 3 | L4 `jazz-4` | L5 `k-harrisline-8` | L8 `k-harm-5` (Chord melody) | — |
| two-hand A / B | L6 `k-sharm-61` | L7 `k-comp-10` (C1) | n/a (M1) | — |
| locked hands, filled octaves | L6 `k-sharm-69`, L2 `k-vl-2` | n/a (M1) | L7 `jazz-8`, L5 `k-harm-13` | — |
| clusters | L6 `k-vl-7` | — | — | **G2:** no counterpart (B8). Next Comping content round. |
| upper structures | [check] | [check] | — | **G3:** the scratch reader saw no UST without chord symbols; read again with LF8's chord-symbol reader. |

**Instructions today (M2):**
- Every chart and comp step names its type in its title (`VOICING_NAME`, `chartDrills.ts`). So the type instruction is present step by step.
- **Not present:** the per-chord A / B tag. `rootless` is the alternating "Rootless A/B (smoothest)", and the approved mockup names "rootless A and B" for the whole step, with no tag over each chord.
- The tag is a display change and a **difference from the approved mockup**. It needs one mockup frame (the chart row with "A" / "B" over each symbol, Hebrew and English, 390 and 1280 px) before the build.

**Q8. Does the instruction fade with level?** It would go: the exact type per chord (A / B tags) → the type family only ("rootless") → free choice, where the voicing engine accepts any valid voicing (SPEC-VOICING-ENGINE verdicts).
- *Default: yes.* Levels per area: Comping exact to L4, family L5–L6, free from L7; Solo LH exact to L5, family L6–L7, free at L8.
- This changes what a step demands, not a pass rule: in a free step, any valid voicing counts as clean.
- ההנחיה מתרופפת עם הרמה? קודם סוג מדויק לכל אקורד (A/B), אחר כך רק משפחת הסוג, ובסוף בחירה חופשית. ברירת מחדל: כן.

**Q9. Keys in from-symbols steps?** A from-symbols item is offered only in keys where that shape was already played clean from the staff in Harmony. It opens new keys once the shape is clean from symbols in 3 keys.
- *Default: yes,* through the key sets and `NEEDS` (§14.2). It is an offer rule: no lock, no pass-rule change.
- בתרגיל מסימני אקורדים: רק בסולמות שבהם הצורה כבר נוגנה נקי מהתווים, ואחרי ‏⁨3⁩ סולמות נקיים נפתחים גם חדשים? ברירת מחדל: כן.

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
| D8–D12 | v0.2: the right-hand ladder, one RH writer, fix by adding, R1–R3 as prep items, scope. | §12.1 |
| D13–D14 | v0.2: balance fixes by adding only; one generated prerequisite map (`NEEDS`) read by the offer gate and the brief. | §13, §14 |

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
- **Offers, and one closing rule (owner 2026-12-18):** the new prerequisites are offers through the one offer gate (PM §15 `canOffer`), with one exception. A Comping or Solo step whose **Harmony** prerequisite (§14.2 `NEEDS`, every feature except a Solo pattern) is not passed is **closed**: it cannot be opened directly. On the skill map, in the Drills library and on the path it shows the closed look and one line, "Needs: <Harmony step>". One tap on it opens that Harmony step. This replaces "offers, never locks" for these edges only; the LH-alone and rung prerequisites stay offers.
  - **Passed** means the Harmony step's level closed, or any earlier clean take of it, in any key. That opens the step at once, so an advanced player is never held back.
  - **One gate:** the edges are musical edges of the one prerequisite graph (`offer/needsEdges.ts`, source `needs`, enforced like rows 1–3). The daily workout and the sessions read them through `canOffer`, the coach through its redirect. Every browse surface reads `closedBy(stepId)` (`needs.ts`): no per-screen check. `harmonyStepFor(stepId | voicing type)` is the one lookup for "the Harmony step for this".
  - **Display:** the closed look waits for its mockup. Until it is approved the surfaces keep today's display; only `closedBy` and the brief's Needs line exist.
  - An earlier clean take of a step still counts when its prerequisite opens (SOLO §10.2 item 5).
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
- **LF9 waivers** (named LF7 in v0.1; renumbered in v0.2, where LF7 is the ladder sweep and LF8 the prerequisite sweep): a Bass level with no LH + RH item in range passes on LH-alone items with the waiver line shown; a Chord melody level with a hands-together item in range does not pass on S1–S7 alone.

## 9. Owner questions (each with a default)

v0.2: Q1 and Q4 were answered with their defaults and built in 0.217.0. Q2 and Q3 stay open. New questions Q5–Q7 are in §12.6; Q8–Q9 are in the opening section (the three-area model).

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

## 12. v0.2: the right-hand ladder over every new LH pattern (owner 2026-12-18)

**The owner's rule (2026-12-18 [A]):** in Solo piano, every **new** left-hand pattern is first played LH alone. Then a simple right-hand exercise is added over it. That exercise grows step by step, until a melody (a tune's head) or an improvisation can go on top.

Code references in this section are checked on `6b6b49fa2` (0.217.0, v0.1 built with Q1 and Q4 applied). The catalogue was dumped from `families('piano')`, `STEP_SUB`, `contentTier` and `stepCatalogue` on that commit: every Solo step, with tier, rating, items, hands, and RH onsets per bar.

### 12.1 Decisions

| # | Decision | Where |
|---|---|---|
| D8 | **The ladder (rule L):** a Solo step whose RH plays a head or an improvisation (rung R4) over an LH pattern P at tier L needs P's rungs R0–R3 at tier ≤ L, in rung order, each rated below the next. With the same tier, the lower rating comes first. Under Q5's default, a later pattern of a sub-area needs only R0 and R2 (§12.6). | §12.2, LF7 |
| D9 | **One RH writer, no new layer.** R1–R3 are written by one function, `rhRung(chords, rung, option)`. It is made from the two RH writers that exist today: `genStrideMelody` (guide tones on 1 and 3, `generate.ts:5903`) and `genFormLine` (`form-thirds`, `form-guide`, `form-arp`, `generate.ts:3600`). Both become callers of it. Their item notes do not change (test LF7c). The chart engine and any LH generator take the rung through one spec field, applied once in `generate()`, next to the part filter. | §12.3 |
| D10 | **Fix by adding (D3 kept).** Every missing rung is a new append-only step. No existing id, item id, tier or rating moves. `accomp-18` is an R1-type item rated after `accomp-16` (R4); it stays where it is (§12.4, note e). | §12.5 |
| D11 | **R1–R3 items are prep items.** They count toward their sub-area like LH-alone items. They do **not** meet the RH-role condition (`rhFrom`, SOLO §10.2 item 2): only R4 items, and the items that meet it today, do. Without this, a held guide tone could stand in for a melody at the gate. No existing item's reading changes, so no pass rule moves (D7). | §12.3, §5 |
| D12 | **Scope.** Bass, LH harmony and Chord melody. Harmonize keeps waiver W2: its LH is a rule, not a fixed pattern, and its melody is given from L0 with the S0 scaffold. The Improvisation ladder (`k-istage-*`, Improvisation · lines) is outside Solo. It already has its own RH ladder from L0: 3rds, guide tones, chord tones, then lines. | §12.7 |

### 12.2 The rungs

| Rung | The RH plays | Reuses (existing engine) | Grading |
|---|---|---|---|
| **R0** | nothing: the LH pattern alone | the pattern's LH generator (`genLh`, `genComp`, `bossaLH`, the chart engine) or the part filter `L` of a two-hand item (§3) | as v0.1: LF1 checks the role |
| **R1** | one chord tone per chord, held: the 3rd or the 7th, each the nearest to the last (a guide tone; on a triad, the 3rd or the 5th). Option 0: whole notes, one per chord. Option 1: struck again on 1 and 3, which is `accomp-18`'s rule. | `rhRung(…, 1)`, from `genStrideMelody` and `form-thirds` | the written RH notes are the demand (role `written`); the LH as in R0 |
| **R2** | chord tones in a simple rhythm: the tones that complete the LH voicing, in the RH register (owner 2026-12-18: never a pitch class in both hands; LH + RH = 4 or 5 notes; the RH takes, in order, 3rd, 7th, 9th, 5th, root, 13th, the tensions from the voicing engine's table: LH shell 1-7 → RH 3 + 9, LH 1-3 / tenth → RH 7 + 9, rootless A 7-3-13 → RH 9 + 5, rootless B 3-7-9 → RH 5 + root, a four-note LH → one RH colour tone; over a lone bass, 3 and 7; a 6th chord takes its 5th in the 7th's place, the added 6th is taught later in Harmony). Option 0: halves. Option 1: quarters. Option 2: the Charleston figure. | `rhRung(…, 2)`: the chart engine's `guide` voicing in the RH, placed in its `CompRhythm` cells (`whole`, `charleston`; `chartDrills.ts`) | written; the comp rhythm's onset window |
| **R3** | a short line over each chord. Option 0: the guide-tone line (3rd ↔ 7th, halves, then quarters). Option 1: the chord-tone arpeggio up from the lowest tone the LH leaves free (over a root: 3-5-7-9), in quarters. R1 and R3 never sound a pitch class the LH sounds either. **Chord melody only:** the head's top line alone over the LH part, the line R4 then harmonizes. | `rhRung(…, 3)`, from `form-guide` and `form-arp`; for Chord melody, the part filter form `L+top` (keep the LH and the RH's top voice) | written, note for note |
| **R4** | the head (melody) or an improvisation | head: the head generators (`tx-*`, `hm-*`, `tn-*`) and chart mode `head` (`heads.ts`). Improvisation: chart mode `improv`, graded by the one improv grader, with the rule of the improvisation ladder's stage at the step's level (`improv/stageLadder.ts` `STAGES`) | as today |

Every rung item has a count-in, a click and the now-cue. It starts untimed, then goes to tempo. It uses its pattern's key set. It is no longer than its source item (LF4's 36-beat bound), so the exercise fits one screen.

**Where the ladder comes from** ([V-repo] = verified in a repo research file; [M] = known from the method's contents but not opened this session; each [M] is opened before the build, as v0.1 did for H4 and H6):
- **Siskind** [V-repo, `docs/research/SISKIND-SOLO-PIANO.md` A10]: his "target the 3rd" exercise goes hit the 3rds, connect them freely, constant 8ths, enclosures, then a guide-tone line instead of 3rds. The Kendrick exercise in his coursepack goes bass on the piano with the 3rd sung, then the 3rds connected by step. That is R0 → R1 → R3. *Jazz Piano Fundamentals* Book 1 places guide-tone lines (U3–U5) before improvising over the same changes, and Book 2 U1 is "Targeting Downbeats" [V-repo, A12]. PSJP Ch. 1 puts the melody over the stride LH only after the stride pattern itself [V-repo, A3].
- **Levine**, *The Jazz Piano Book* [M]: left-hand voicings practised alone through ii–V–I, then under a right-hand melody or improvisation. The 3-note-then-rootless order is already cited in the repo [V-repo, `stageLadder.ts` header].
- **Mantooth**, *Voicings for Jazz Keyboard* (Hal Leonard) [M]: LH voicings applied under a right-hand melody line.
- **Berklee**: Santisi, *Berklee Jazz Piano* (Berklee Press) [M]: guide-tone lines in the RH over LH voicings before improvised lines.
- **ABRSM Jazz Piano, Grades 1–5** [M]: each piece is the head, then an improvised section over the same LH. The improvisation ladder already reads ABRSM's improvisation tests [V-repo, `stageLadder.ts`].
- **In the app already:** `accomp-18` (stride + a guide tone on 1 and 3) and `jazz-6`/`jazz-7` (`form-thirds`, `form-guide`, `form-arp`) are these rungs, today without an LH under them, or late.

Theory content: chord tones and guide tones only. No melody is composed (memory `no-claude-composed-music`): R1–R3 are rules over the chord chart, and R4 uses the public-domain heads.

### 12.3 The one mechanism

- `DrillSpec.rung?: 1 | 2 | 3` [P]. It is applied once in `generate()`, after the source item's whole pipeline, beside `part` (`part.ts`). It keeps the source's LH notes and writes the RH with `rhRung` over the source's chords. It sets `hands: 'RL'`. The item id gains `:r<n>`, as `part` adds `:p<hand>`, so a rung item is a new item and never shares a pass with its source.
- **The chords:** the rung needs the source's chord timeline. Generators that build an LH from chords already hold it: the chart engine (`parseChart`), `soloPianoDrills.ts` (`cs`), `latinStyles.ts` (`segs`) and `keysPop.ts` (`degs`). They expose it as `Drill.chords?: { beat, root, q }[]`. That is data, not a layer. A source without `chords` cannot take a rung; LF7b fails at build.
- **`part: 'L+top'`** is one more keep-rule of the existing part filter: the LH, plus the RH's highest note at each onset. It is used only for Chord melody's R3.
- **No two copies:** `genStrideMelody` and `genFormLine` call `rhRung`. `accomp-18` and the `jazz-6`/`jazz-7` items keep their notes and ids (LF7c).

### 12.4 Inventory: every Solo LH pattern × the rungs that exist today

A pattern is the LH role of v0.1 §1.1 (voicing type × rhythm class), as LF1 reads it. Tiers are `contentTier`, ratings are `stepCatalogue` difficulty. "—" = missing.

**Bass**

| Pattern | R0 (LH alone) | R1 | R2 | R3 | R4 (head / improv) |
|---|---|---|---|---|---|
| bass in 2: roots, or root–5th, on 1 and 3 | `k-lh-19` (1), `k-montuno-19` (2), `k-brazil-1` (2) | — | — | — | `k-tex-1` (2, head), `k-pop-6` (5, a tune; note a) |
| held root, bass register | `k-lh-1` (0) | — | — | — | none in Solo |
| walking bass | `accomp-2` (2), `k-souljazz-3` (4), `accomp-8`, `k-cadlib-7` (5), `k-souljazz-6` (6), `k-cadlib-13` (8) | — | — | — | none (SOLO §10.5 V6, not built; note b) |
| broken 8ths 1-5-8-5 | `k-pop-7` (2) | — | — | — | none in Solo |
| bossa with the surdo pickups | `k-brazil-15` (3) | — | — | — | none in Solo (`k-brazil-5` is Comping) |
| boogie-woogie | `accomp-5` (3), `k-nola-6`, `k-nola-7` (4), `k-nola-8` (5) | — | — | — | none |
| pop LH patterns | `accomp-7` (4) | — | — | — | none |
| samba surdo | `k-brazil-10` (5) | — | — | — | none |
| 10ths: ballad, walking | `k-gig-2`, `k-lh-10` (6) | — | — | — | none |

**LH harmony**

| Pattern | R0 | R1 | R2 | R3 | R4 |
|---|---|---|---|---|---|
| two-note shells, held | `k-lh-3` (1), `k-lh-4` (2) | — | — | — | `k-tex-2` (3) |
| bass shells 1-3-7 / 1-7-10, held | `k-lh-5`, `k-lh-6` (2) | — | — | — | `k-tex-3` (4); `k-harm-2` (6), `k-tune-6` (8), and `k-tex-6`'s LH (6, Chord melody) [check: LF1 role equal at build] |
| shells in the comp rhythms | `k-comp-9` (2) | — | — | `k-bebop-7` (7; note c) | `k-tex-4` (4) [check], `voicings-17` shell options (7), `k-solo-11` (8) |
| shell stride / bass first, shell on the beat | `k-lh-7`, `k-lh-8` (3), `k-lh-9` (4) | — | — | — | `k-tex-5` (5) |
| rootless A / B in the comp rhythms | `k-comp-1`, `k-comp-2`, `voicings-11` (3), `k-comp-6`, `voicings-14` (4), `k-comp-7` (5), `k-ctx-3` (7), `k-comp-8` (8) | — | — | `k-bebop-11` (8; note c) | `voicings-17` rootless options (7), `k-solo-12` (8) |
| stride, single or octave bass | `k-nola-3` (2), `k-nola-5` (3), `k-nola-1`, `k-nola-2`, `accomp-3` (4), `accomp-9` (6), `accomp-13`, `-14`, `-15`, `-17`, `k-lh-17` (8) | `accomp-18` (8; note e) | — | — | `k-tex-13`, `k-tex-17`, `accomp-16` (8) |
| stride tenths, broken tenths | `accomp-4` (6), `k-nola-4`, `accomp-11` (7), `k-cadlib-11`, `accomp-12` (8) | — | — | — | `accomp-16` option 0 (8) |
| Alberti | `accomp-1` (1), `accomp-10` (6) | — | — | — | none in Solo (`control-7` is Balance) |
| one chord, six places | `k-lh-2` (1) | — | — | — | none |
| guide tones in the Charleston (soul jazz) | `k-souljazz-1` (2), `-2` (3), `-5` (5) | — | — | — | none |
| bossa LH under RH chords | `k-brazil-1` (Bass, 2) | — | `accomp-10` bossa option (6) | — | none |
| Latin figures in the LH: ponchando, montuno, cha-cha blocks, cha-cha octaves, songo | `k-montuno-30` (3), `-31`, `-33` (5), `-34` (6), `-32` (7) | — | — | — | reserved `k-montuno-35…39` (SOLO §1.5: L4, L6, L8, L6, L7), not built |
| upbeat shells 2+ and 4+ | `k-harrisline-37` (5) | — | — | — | reserved `k-harrisline-38` (L6), not built |
| LH with the band (soul jazz, NOLA) | `k-souljazz-7`, `k-nola-9` (6) | — | — | — | none |
| drop 2 split between the hands | `k-souljazz-4` (4) is the two-hand grip itself | n/a: no RH layer over an LH; a Harmony-type grip (note d) | | | |

**Chord melody** (the LH part of each texture)

| Pattern | R0 | R1 | R2 | R3 | R4 |
|---|---|---|---|---|---|
| bass struck with each melody block | `k-tex-21` (5) | — | — | — | `k-harm-13` (5); `k-harm-3`, `-4`, `-9` (7); `k-harm-5`, `-6`, `-7`, `-10`, `-11`, `-12` (8) |
| bass in 2 under the head | `k-tex-22` (6) | — | — | — | `k-tex-7`, `k-tex-9` (7) |
| locked hands (the melody an octave below) | `k-tex-23` (6) | — | — | — | `jazz-8` (7); `k-tex-10`, `k-tpair-10` (8) |
| So What lower two | `k-tex-24` (7) | — | — | — | `k-tex-12` (8) |
| shared-hands LH | `k-tex-25` (7) | — | — | — | `k-harm-8`, `k-tex-14`, `-15`, `-16`, `-19`, `-20` (8) |
| 3-note fourths in 2 (`k-tex-8`) | — (LF1 allow-list) | — | — | — | `k-tex-8` (7): Q7 |
| drop-2 / drop-3 dropped voice | after Q2 only: `k-tex-26`, `k-tex-27` (reserved) | — | — | — | `k-harm-4`, `-6` (7–8), `k-harm-5`, `-7` (8) |

**Harmonize** (`k-ctone-1…7`, `k-rbr-*`, `k-tune-7…10`, `k-reharm-4, 16, 18, 23, 24`, `k-theory-5`): every item is RL from L0, with the learner's chords under a given melody. There is no fixed LH pattern, so there are no rungs (W2, D12).

Notes:
- a. `k-pop-6`'s tune is app-written (`keysPop.ts:186`: "a tune of our own"). SOLO G7 already replaces it with a public-domain melody. LF7 counts it as R4.
- b. Patterns with no R4 step get no rungs now. A future R4 step (SOLO V6 heads over walking bass; the classical melody-over-pattern steps of SOLO G2) must land with its rungs, or LF7 fails.
- c. `k-bebop-7` and `k-bebop-11` write a bebop RH line: written, not improvised. LF7 reads a written RH line as R3 or above, never as R4. Both come after their pattern's first R4, so they do not close the gap.
- d. `k-souljazz-4` (drop 2 split) is a two-hand grip, not an RH layer over an LH. It is covered by v0.1's prep rule and H5. LF7 skips it.
- e. `accomp-18` (stride + guide tones on 1 and 3, rating 1900) is an R1 item rated after `accomp-16` (stride + RH improvisation, 1775). D10: it does not move. Under the full ladder a new stride R1 comes before both. Under the compressed ladder stride needs only R2.

**Today, in one line:** 19 Solo patterns have an R4 step or a reserved one. Every one of them has R0. Only stride has an R1, and it is out of order. No pattern has R2. Only shells and rootless have an R3-type item, and it comes late.

### 12.5 New steps (append-only ids; no existing id, tier or rating changes)

Free ids checked on `6b6b49fa2`: `k-tex` ends at 25 (26 and 27 reserved for Q2), `k-comp` at 10, `accomp` at 18, `k-montuno` at 40 (35–39 reserved), `k-harrisline` at 37 (36 and 38 reserved), `k-lh` at 19.

**Placement rule:** R1 sits at the tier of the pattern's R0 step (the latest R0 step with that role, not above R4's tier), R3 at the tier of the first R4 step, and R2 at the tier halfway between, rounded down. Ratings rise R0 < R1 < R2 < R3 < first R4. Each tier is a `TIER_OVERRIDE` entry. Track tags are copied from the R4 step, sub-areas from `STEP_SUB` of the R4 step (Q1 (a), as built). Each step has two or three items (its options), per memory `curriculum-flow-rule`.

**A. Built now under Q5's default (compressed from a sub-area's 3rd pattern): 23 steps**

| Id | Sub-area | Tier | Rating (proposed) | Pattern · rung | Source (reused) |
|---|---|---|---|---|---|
| `k-tex-28` | bass | 1 | 800 | bass in 2 · R1 | `tx-bass` items + `rung: 1` |
| `k-tex-29` | bass | 1 | 850 | bass in 2 · R2 | `tx-bass` + `rung: 2` |
| `k-tex-30` | bass | 2 | 990 | bass in 2 · R3 | `tx-bass` + `rung: 3` |
| `k-tex-31` | lhharmony | 2 | 930 | two-note shells · R1 | `tx-bp` + `rung: 1` |
| `k-tex-32` | lhharmony | 2 | 950 | two-note shells · R2 | `tx-bp` + `rung: 2` |
| `k-tex-33` | lhharmony | 3 | 1060 | two-note shells · R3 | `tx-bp` + `rung: 3` |
| `k-tex-34` | lhharmony | 2 | 1045 | bass shells · R1 | `tx-shell` + `rung: 1` |
| `k-tex-35` | lhharmony | 3 | 1100 | bass shells · R2 | `tx-shell` + `rung: 2` |
| `k-tex-36` | lhharmony | 4 | 1150 | bass shells · R3 | `tx-shell` + `rung: 3` |
| `k-comp-11` | lhharmony | 3 | 1150 | shells in comp rhythms · R2 | `cp-shell` (`k-comp-9`) + `rung: 2` |
| `k-tex-37` | lhharmony | 4 | 1250 | shell stride · R2 | `tx-sstride` + `rung: 2` |
| `k-comp-12` | lhharmony | 5 | 1660 | rootless comp rhythms · R2 | `cp-beat3`, `cp-leadin` + `rung: 2` |
| `accomp-19` | lhharmony | 5 | 1300 | stride · R2 | `chart~lv:turnaround~stride-single~whole~comp`, `chart~tpl:fifties~stride-octave~whole~comp` + `rung: 2` |
| `accomp-20` | lhharmony | 7 | 1500 | stride tenths · R2 | `chart~lv:turnaround~stride-tenth~whole~comp` (as `accomp-11`) + `rung: 2` |
| `k-tex-38` | chordmelody | 5 | 1243 | bass with the blocks · R1 | `hm-triad` phrase items + `rung: 1` |
| `k-tex-39` | chordmelody | 5 | 1246 | bass with the blocks · R2 | `hm-triad` + `rung: 2` |
| `k-tex-40` | chordmelody | 5 | 1248 | bass with the blocks · R3 | `hm-triad` + `part: 'L+top'` |
| `k-tex-41` | chordmelody | 6 | 1412 | bass in 2 under the head · R1 | `tx-shuttle`, `tx-drape` + `rung: 1` |
| `k-tex-42` | chordmelody | 6 | 1415 | bass in 2 · R2 | same + `rung: 2` |
| `k-tex-43` | chordmelody | 7 | 1418 | bass in 2 · R3 | same + `part: 'L+top'` |
| `k-tex-44` | chordmelody | 6 | 1450 | locked hands · R2 | `locked`, `tx-closed` + `rung: 2` |
| `k-tex-45` | chordmelody | 7 | 1595 | So What · R2 | `tx-sowhat` + `rung: 2` |
| `k-tex-46` | chordmelody | 7 | 1645 | shared hands · R2 | `tx-shared` + `rung: 2` (new ids; `sharedFrozen.ts` untouched, LF5) |

**B. Reserved, built with their R4 step (compressed): 6 ids.** `k-montuno-41…45`: R2 for the ponchando, montuno, songo, cha-cha blocks and cha-cha octave figures, with `k-montuno-35…39`. `k-harrisline-39`: R2 for the upbeat shells, with `k-harrisline-38`.

**C. Only if Q5 = full ladder: 16 more now, 12 more reserved.** R1 and R3 for each compressed pattern: `k-comp-13`, `-14` (shells in comp rhythms), `k-comp-15`, `-16` (rootless), `k-tex-47`, `-48` (shell stride), `accomp-21`, `-22` (stride), `accomp-23`, `-24` (stride tenths), `k-tex-49`, `-50` (locked), `k-tex-51`, `-52` (So What), `k-tex-53`, `-54` (shared). Reserved: `k-montuno-46…55`, `k-harrisline-40`, `-41`.

**D. After Q2 = yes:** `k-tex-26`, `k-tex-27` (R0, v0.1 S6–S7), plus R2 `k-tex-55` (drop 2) and `k-tex-56` (drop 3). Under the full ladder, add R1/R3 `k-tex-57…60`.

**E. After Q7 = (a):** `k-lh-20` and `k-tex-61` (§12.6 Q7).

### 12.6 Owner questions

**Q5. Full ladder for every pattern, or a compressed one?**
- (a) **Full:** R0 → R1 → R2 → R3 → R4 for every pattern.
- (b) **Compressed:** the first two patterns of a sub-area (in order of their first R4 step) get the full ladder. From the 3rd pattern on, R0 → R2 → R4: by then the learner has done R1 and R3 on an earlier pattern of the same sub-area.
- *Default: (b).*

| Sub-area | Patterns with R4 now | Full (a) | Compressed (b) |
|---|---|---|---|
| Bass | 1 | 3 | 3 |
| LH harmony | 7 | 21 | 11 |
| Chord melody | 5 | 15 | 9 |
| **New steps now** | 13 | **39** | **23** |
| Reserved (Latin figures, upbeat shells) | 6 | 18 | 6 |
| **With the reserved** | 19 | **57** | **29** |

- Under (b), Chord melody's later patterns skip R3 (the head's line alone). If you want that rung kept there, it is 3 more steps.
- רמפה מלאה לכל דפוס של יד שמאל, או מקוצרת? ברירת מחדל: מקוצרת. מהדפוס השלישי בכל תחום יש רק שלב אחד באמצע (צלילי אקורד בקצב פשוט). זה ‏⁨23⁩ שלבים חדשים במקום ‏⁨39⁩.

**Q2 (open from v0.1). Drop 2 and drop 3 under the melody: split as the sources teach?** LH = the bass and the dropped voice; RH = the upper voices with the melody. Then `k-tex-26`, `k-tex-27` are built, with their rungs (§12.5 D).
- *Default: yes.* Item ids stay; their notes change, and the change is shown to you first.
- דרופ 2 ודרופ 3 מתחת למנגינה: הקול שיורד עובר ליד שמאל, כמו במקורות? ברירת מחדל: כן.

**Q6. In an LH-alone item, show the other hand greyed on the staff?** Not graded; it may be heard as the accompaniment. Today the part filter keeps it as `along` (`part.ts`).
- *Default: yes, greyed and heard.* It is a display change, so it needs a mockup before the build, then Hebrew and English screenshots at 390 and 1280 px.
- בתרגיל של יד שמאל לבד: להציג את יד ימין באפור ולהשמיע אותה? ברירת מחדל: כן, אחרי סקיצה.

**Q7. The 7 waivers in LF1's allow-list** (`tests/lhFoundations.test.ts` `LF1_ALLOW`). Six are a held root, one note a bar, under the RH: `k-first-11`, `k-pop-1`, `k-gospel-1`, `-4`, `-6`, `-8` (all Comping). No LH-alone step holds a root a whole bar. The seventh is `k-tex-8`: its LH plays 3-note fourths in 2, and `k-tex-24` holds only two of them.
- (a) Close them with 2 new steps. `k-lh-20` (Bass, tier 0): held roots, one a bar, through the chart, from `genLh` `lh-bass`. It clears the six. `k-tex-61` (Chord melody, tier 7): the part filter `L` of `tx-oct`, rated below `k-tex-8`. Under the new rule `k-tex-61` is that pattern's R0; under Q5 (b) the pattern also needs an R2 (one more id at build).
- (b) Keep all 7 as waivers, each with its reason shown.
- *Default: (a).*
- ‏⁨7⁩ חריגים בכלל ״יד שמאל לבד קודם״: לסגור אותם בשני שלבים חדשים? ברירת מחדל: כן.

Q3 (from symbols) stays open as in v0.1. Its mockup is `docs/mock-from-symbols.html`.

### 12.7 Tests (for the build, not in this commit)

- **LF7 ladder sweep** (a principle sweep):
  - For every step homed in `bass`, `lhharmony` or `chordmelody` with an R4 item at tier L, take its LH pattern P (LF1's `lhRoles`).
  - P must have an R0 item and rung items R1, R2 and R3 at tier ≤ L. Under Q5 (b), a pattern that is 3rd or later in its sub-area needs only R2.
  - The rung steps' ratings rise in rung order. With the same tier, each is rated below the next.
  - A rung item may run on another chord chart than the R4 step (P3), except for block-onsets, where it runs on the same head.
- **How LF7 reads a rung,** from the generated notes, not from a tag:
  - R0: no RH notes.
  - R1: RH single notes, one onset per chord (or on 1 and 3), chord tones only.
  - R2: RH chord tones, one to three notes per onset, in a named comp rhythm.
  - R3: an RH single-note line of chord tones or scale steps, written.
  - R4: chart mode `head` or `improv`, `goal.improv`, a head-melody source (`tx-*`, `hm-*`, `tn-*`), or `sl-duo`.
  - A written vocabulary line (`k-bebop-7`, `-11`) counts as R3 or above, never as R4.
- **Skips and the allow-list:**
  - LF7 skips `reharm` (W2) and the two-hand grips (`k-souljazz-4`).
  - Its allow-list starts with Q7's open entries and the [check] rows of §12.4. Each entry has a reason, and the list can only shrink.
- **LF7b:** every source a rung step names exposes `Drill.chords`.
- **LF7c:** `accomp-18` and every `jazz-6`/`jazz-7` item keep their notes and ids after `rhRung` replaces their writers.
- **LF7d:** an R1–R3 item does not meet the RH-role condition (D11). A sub-area level with an R4 item in range does not pass on R0–R3 items alone.
- **Renumbering:** v0.1's "LF7 waivers" (§8, not built) becomes **LF9**, unchanged. LF8 is the prerequisite sweep (§14.4). LF3–LF6 also run over the §12.5 steps.

### 12.8 Self-review

**Round 1: holes**

| Hole found | Fix in v0.2 |
|---|---|
| A rung needs the chords, and many LH generators do not expose them. Writing the RH per generator would make a "version" per module. | One writer (`rhRung`), one field (`rung`), one data field (`Drill.chords`) that generators fill from data they already hold; LF7b. |
| Two RH writers exist (`genStrideMelody`, `genFormLine`); a third would be a second layer. | D9: both become callers of `rhRung`; LF7c pins their notes. |
| R1 items have RH notes, so today's RH-role condition would read them as "held the RH", and a held guide tone could stand in for a melody at the gate. | D11: R1–R3 are prep items; LF7d. No existing item's reading changes. |
| `accomp-18` (R1-type) comes after `accomp-16` (improvisation). | Not moved (D10). Under (a) a new stride R1 comes first; under (b) R1 is not required. Shown in §12.4 note e. |
| A triad chord has no 7th, so "guide tones" are undefined for classical or pop patterns. | §12.2 R1: on a triad, the 3rd or the 5th. |
| Patterns with no R4 (walking, boogie, Alberti, Latin until 35–39) would get rungs nobody climbs. | LF7 starts only at an R4 step; their rungs land with their R4 (§12.4 note b). Reserved ids for the Latin figures (§12.5 B). |
| Chord melody's R4 harmonizes the head's line; a guide-tone R3 would not lead to it. | Chord melody's R3 is the head's top line over the LH part (`L+top`). |
| `k-pop-6`'s tune is app-written. | Counted as R4 now; SOLO G7 replaces it (§12.4 note a). |

**Round 2: a re-read, then the adversarial learner**

| Hole found | Fix |
|---|---|
| The step counts in Q5 first counted `accomp-18` as stride's R1 under (a), although it comes after R4. | Not counted; (a) = 39, not 38. |
| The R2 tier of a pattern whose R0 and R4 sit at the same tier was undefined. | Placement rule: all rungs at that tier, rated between (`k-tex-38…40` at 5, between 1240 and 1250). |
| v0.1 used "LF7" for the waiver test. | Renamed LF9 (§12.7); LF8 is §14's sweep. |

| Learner | What happens | Holds? |
|---|---|---|
| A strong player who skips the rungs | Rungs are offers, never locks (§7; only Harmony prerequisites close). A clean R4 take still counts. | yes |
| Farms R1 items for a level | D11 and LF7d: a level with an R4 item in range needs it. | yes |
| A beginner at tier 1–2 meets 6 new steps (bass in 2, two-note shells) | Each is one more small step between steps they already had, with options and untimed first. The added load at tiers 1–2 is listed in the D7 level-change review. | yes; shown to you before the switch |
| A classical-only learner | The new steps carry the R4 step's track tags. Bass in 2 (`k-tex-1`) is shared, so its rungs are shared; the rest are jazz. | yes, tags at build |
| A mic user | R1–R3 are graded note by note like any RL item; R2 dyads fall under the mic's chord limits, as every RL item does. | yes, no new rule |
| A learner on `k-tex-21` who wants the head now | `k-harm-13` is one step away; the three rungs sit between ratings 1240 and 1250, at the same tier. | yes |

Red team (spec-check §3): due before the build, as in v0.1.

## 13. v0.2: balance across Harmony, Comping and Solo piano (owner 2026-12-18)

**The ask [A]:** the volume of material in the three harmony-related areas, per level L0–L8. Name each level where one area is thin or overloaded next to the others, and each topic taught in one area with no counterpart. Fix by adding new steps (or new steps placed earlier); never change an id.

### 13.1 The table (measured on `6b6b49fa2`)

- **How it was measured:** a scratch sweep over `families('piano')`, `STEP_SUB`, `contentTier` and `stepCatalogue`. Each item was generated in C and read with the LF1/LF2 readers.
- **Level** = the step's content tier.
- **Cell** = steps / items / distinct voicing types · rhythm classes · LH patterns · minutes.
- **Minutes** = one run of every item at its start tempo. That measures volume, not practice time. A pass needs several takes in two sessions, so real time is a multiple of it.
- **Columns:** H = Harmony (`build` + `connect`); C = Comping; Solo split into Sb = Bass, Sl = LH harmony, Sr = Harmonize, Sc = Chord melody.

| Level | H | C | Sb | Sl | Sr | Sc |
|---|---|---|---|---|---|---|
| 0 | 4/19/3·1·1·7′ | — (first L2 by design) | 1/2/0·1·2·1′ | — (first L1) | 1/1/0·0·0·0′ | — (first L5) |
| 1 | 3/9/3·1·2·4′ | — | 1/2/0·2·2·1′ | 3/7/4·2·6·2′ | 2/2/0·0·0·1′ | — |
| 2 | 10/23/6·4·10·6′ | 12/24/6·3·3·13′ | 5/10/1·2·2·5′ | 6/13/4·3·7·6′ | 3/4/1·0·0·2′ | — |
| 3 | 11/76/7·3·7·28′ | 11/24/6·5·7·11′ | 2/5/0·2·2·3′ | 9/21/3·4·10·8′ | 3/3/0·0·0·1′ | — |
| 4 | 24/117/8·5·15·67′ | 10/19/3·4·4·8′ | 4/5/0·2·2·3′ | 9/17/6·4·11·7′ | 5/6/1·0·0·2′ | — |
| 5 | 26/129/10·4·16·84′ | **7/12/6·3·6·5′** | 5/21/1·3·3·7′ | 6/12/4·2·6·5′ | 9/9/0·0·0·3′ | **2**/44/4·2·2·12′ |
| 6 | 44/193/10·4·13·80′ | 13/108/8·5·11·136′ | **3/5**/1·3·3·3′ | 7/35/5·5·7·11′ | 10/18/5·2·2·5′ | **3/6**/3·4·5·2′ |
| 7 | 37/209/10·5·18·103′ | 13/79/9·5·17·95′ | **— (empty)** | 6/18/7·4·16·8′ | 15/24/4·2·2·7′ | 9/102/10·5·12·27′ |
| 8 | 52/200/10·5·23·77′ | 14/21/7·4·10·10′ | **1**/17/0·1·1·4′ | **17**/91/7·5·18·63′ | 12/138/7·3·17·**186′** | **15/236**/11·5·15·68′ |
| no tier | — | — | — | — | 8/20 (`k-rbr-32`, `-42`, `k-reharm-18`, …) | — |

### 13.2 Imbalances

| # | Where | What | Verdict |
|---|---|---|---|
| B1 | Harmony vs Comping, L4–L8 | Harmony has 2.5–4 times Comping's steps (24 vs 10, 26 vs 7, 44 vs 13, 37 vs 13, 52 vs 14). | Expected under the owner's model (Harmony writes every voicing first, on every degree and through progressions). Not a fault in itself. |
| B2 | Comping L5 | 7 steps, 12 items, 5 minutes: the thinnest Comping level, between L4 (10/19) and L6 (13/108). Drop 2 is written in Harmony at L4 (`k-cadlib-42`) and L5 (`k-sharm-15`), but Comping first uses it at L6 (`k-brazil-12`). Rootless A / B is not comped over a standard from symbols until `k-tune-4` (L7). | **Thin.** Fix F-B2. |
| B3 | Bass L6–L8 | L6 3 steps / 5 items, **L7 empty**, L8 1 step. Walking bass under a head (SOLO §10.5 V6) is not built; W1 already waives the RH condition there. | **Thin.** Fix F-B3. |
| B4 | Chord melody L5–L6 → L7–L8 | 2 and 3 steps, then 9 and 15 steps (102 and 236 items). A cliff. | **Cliff.** §12.5's rungs add 3 steps at L5, 4 at L6 and 3 at L7, which halves the jump. Q2 adds 2 more. No further fix. |
| B5 | LH harmony L8 | 17 steps against 6–7 at L5–L7: the stride, comp-and-solo and stride-on-standards steps all sit at L8. | **Overloaded at L8.** Moving is not allowed. §12.5 adds the stride, stride-tenth and rootless rungs at L5 and L7 (`accomp-19`, `accomp-20`, `k-comp-12`), so L5–L7 gain material before L8. |
| B6 | Harmonize L8 | 186 minutes, 138 items: `k-tune-7`, `-9`, `-10` serve 27–41 whole heads each. | Volume from the number of heads, not from new material (7 voicing types, like L7). Not a fault. Shown so the owner knows. |
| B7 | Harmonize, no tier | 8 steps have no `contentTier` (`k-rbr-32`, `k-rbr-42`, `k-reharm-18`, …). | **[check] at build:** read whether `contentTier` should place them (a data fix, no id change), or whether they are meant to stay ungated. |
| B8 | Topic with no counterpart | Clusters are written in Harmony (`k-vl-7`, L6) and never used in Comping or Solo. 6/9 and 4ths: Harmony L3, Comping L3, never in Solo. Locked hands: Harmony L6, Solo L7, never in Comping (correct: it is a solo texture). Drop 3: Harmony L4, Comping L5, Solo only at L8. | Harmony may teach more than the other areas use; nothing is used without being taught (§14). No fix; the cluster gap is noted for the next Comping content round. |

### 13.3 Fixes (new steps only)

| Fix | Id | Area · sub-area | Level | Content | Generator reused |
|---|---|---|---|---|---|
| F-B2 | `k-comp-17` | Comping | 5 | Rootless A / B from the chart of a standard, Charleston and reverse Charleston, no band | `genComp` with `compVoicings(cs, 'rootless')` on `std:` charts (as `voicings-14`, in the comp step family) |
| F-B2 | `k-comp-18` | Comping | 5 | Drop 2 comping in the Charleston through ii–V–I and a blues | `genComp` with a new `compVoicings` type `drop2` (the v0.1 §8 item 2 parameter; no second function) |
| F-B3 | the SOLO §10.5 V6 items (ids are SOLO's) | Solo · Bass | 7 first, then 5, 6, 8 | a public-domain head over the walking bass | as SOLO V6; with their rungs under LF7 (walking bass gets its R1–R3 then) |

`k-comp-13…16` stay reserved for Q5 (a), so the Comping fixes start at 17.

## 14. v0.2: explicit prerequisites across the three areas (owner 2026-12-18)

**The ask [A]:**
- Every step that uses a voicing, an extension, a rhythm or a pattern names the step or steps that teach it first, in a data field, in one place.
- A step may ask only for what its prerequisites have taught by that level. Example: if Harmony has not yet taught 7th-chord extensions at a level, Solo piano at that level may ask for triads only in the LH.
- Violations are fixed by an earlier Harmony step, or by restricting the later step's content at that level (a generator parameter; ids unchanged).
- A sweep test, and one short "Needs: …" line on the step's brief.

### 14.1 What a step "uses" (the features)

Each feature is read from the generated items, against the chord symbol, never from titles:

| Feature | Read by | Taught by |
|---|---|---|
| voicing type | `classifyVoicing(pitches, chord)` per chord group | a Harmony item with that type (`build` / `connect`) |
| chord quality: triad, 6th, 7th | the chord symbol of each chord group | a Harmony item with that quality |
| extension: 9, ♭9, ♯9, 11, ♯11, 13, ♭13 | the chord-group pitch classes outside the chord, in a vertical group of 3 or more notes (a line's approach notes are not extensions) | a Harmony item sounding it vertically |
| rhythm class: held, in 2, comp rhythm, line, figure | onsets (LF1 `rhythmOf`) | a Harmony item in that rhythm (stage 2 of v0.1 §1.1) |
| LH pattern (Solo) | LF1 `lhRoles` | the pattern's R0–R3 (LF1, LF7) |

### 14.2 The map: one generated table

- `NEEDS: Record<stepId, { feature: string; step: string }[]>` lives in one generated file, `src/engine/needs.gen.ts`. A script writes it with the readers of §14.1.
- For each Comping or Solo step and each feature it uses, the entry names the **first** Harmony step that teaches the feature at a lower or equal level, earlier on the path. For a Solo LH pattern, the entry names the pattern's R0 step (and R2 under Q5 (b)).
- Nothing is typed by hand per step, so there is no second layer.
- One declared map, `NEEDS_EXTRA`, beside it holds what the readers cannot see: a named comp rhythm whose onsets equal another's. It starts empty and every entry has a reason.
- LF8 regenerates the table and fails when the file is stale, the same check as the repo's goldens.
- The offer gate (PM §15 `canOffer`), the brief and `closedBy` read `NEEDS`. A **Harmony** prerequisite closes its step until it is passed (a clean take or the level closed); a Solo pattern's prerequisite stays an offer (§7, owner 2026-12-18).

### 14.3 Violations today (measured on `6b6b49fa2`, against Harmony steps at a lower level, or the same level and earlier on the path)

| # | Step (level) | Asks for | Taught so far | First taught | Fix |
|---|---|---|---|---|---|
| V1 | `k-lh-3` (1), `k-lh-4` (2, rating 920), `k-pop-2` (Comping, 2, 1000) | two-note shells 1–3 / 1–7 | none at L1; at L2 only from rating 1026 | `voicings-3` (2, 1026) | **New Harmony step `k-sharm-71`** (Building chords, level 1, rating 855): two-note shells 1-3 and 1-7 on every degree, LH, written; `hl-` ladder with the `bpShell` grips of `genLh` (as `hl-10` did for `k-sharm-65`). Placed before `k-lh-3` (860). `k-sharm-70` stays reserved for H8. |
| — | extensions in Solo and Comping | — | — | — | **None.** The first sweep flagged ♭9, ♯9, 11, ♯11 and ♭13 in `k-souljazz-3`, `k-cadlib-7`, `-13` and `k-souljazz-6`. Those are the walking line's approach notes, not voicing tones. With extensions read only in vertical groups (§14.1), no violation is left. |
| — | 7th chords in the Solo LH before Harmony | — | — | — | **None.** Harmony writes shells 1-3-7 at L0 (`cadences-11`), before any Solo 7th-chord LH (L1 `k-lh-2` onward). The owner's example (triads only in the LH until Harmony teaches 7th chords) holds today. |
| — | comp rhythms | — | — | — | **None.** The first comp rhythm in Solo or Comping is at L2 (`k-souljazz-1`, rating 1050). Harmony writes the Charleston at L2 first (`k-sharm-66`, rating below it, v0.1 H2). |
| R1 | `k-lh-2` (1), `k-brazil-3`, `-4` (2), `k-brazil-5`, `k-pop-3` (3) | read as `sus` | first in Harmony at L3 (`k-reharm-11`) | — | **[check], probably false.** The scratch reader had no chord symbol for most groups (only 5,406 of 23,026 chord groups carry one), so `classifyVoicing` read an inversion or a rootless grip as an implied sus. At build, LF8 reads against the chord (14.4). A real sus at L1–L2 is fixed by restricting that item's content at its level (a generator option without sus; ids unchanged). |
| R2 | `k-nola-3` (2) | triads | Harmony's chord-symbol triads start at L2 (`k-cadlib-27`) | — | **False.** Triads are written in Harmony from L0 (`cadences-1`, close position); the reader missed them for want of a chord symbol. |

**Coverage, the one real limit:** only 23% of chord groups carry a chord symbol (`chordSets[].chord`) today. LF8 needs it on every group. Build item: each generator sets it from the chords it already holds. This is the same data §12.3 exposes as `Drill.chords`: one field serves both.

### 14.4 LF8 prerequisite sweep

- For every Comping and Solo step S (except `reharm`, W2) at level L, and every feature f that S's items use (§14.1, read against the chord symbol):
  - a Harmony step teaches f at a lower level, or at L and rated below S;
  - `NEEDS[S]` names that first step, and the generated file is current.
- **M1–M3** (the three-area model): every Harmony type has its Comping and Solo-from-symbols counterpart or an M1 mark; every from-symbols item names its type, per chord where it alternates; the first from-symbols step of a type in an area is a bridge step with Show notes on.
- It fails on any violation not in its allow-list. The allow-list holds R1 until the chord symbols are in, and can only shrink.
- **Content restriction, when chosen over an earlier step:** the generator takes a level-bound option (for example `maxQuality: 'triad'` below the level where Harmony writes 7th chords). The item id stays. The restricted item's notes change, and the change is shown to the owner before the switch (D7).

### 14.5 "Needs: …" on the brief

- The brief card (`TaskBrief.tsx`) already has optional secondary lines (`tb-why`, `tb-plays`) in one style. "Needs" is one more of those lines, so the page has a slot for it and no mockup line is needed.
- Text, in the UI language:
  - English: "Needs: Two-note shells (Building chords · Level 1)".
  - Hebrew: ״צריך: שלדים בשני צלילים (בניית אקורדים · רמה ‏⁨1⁩)״.
- At most two names. Past two: "and N more" / ״ועוד N״.
- It is shown only when a named step is not yet clean. That is never a discouraging zero: no count of what is missing.
- Area names stay English inside their own isolate; no isolate holds a list.
- Build: Hebrew and English screenshots at 390 and 1280 px with the longest names.

### 14.6 Self-review of §13–§14

| Round | Hole | Fix |
|---|---|---|
| 1 | Walking-bass approach notes read as ♭9 / ♯9 / ♯11 and would fail every walking step. | Extensions only from vertical groups of 3 or more (§14.1); re-measured: none left. |
| 1 | Triads and sus were flagged where no chord symbol was set. | LF8 reads against chord symbols only; coverage is a build item; R1 and R2 marked. |
| 1 | A hand-typed `needs` list per step would become a second layer and go stale. | One generated table, one small declared map with reasons, and LF8's staleness check. |
| 1 | The minutes measure looked like practice time. | §13.1 says it is one run per item, a measure of volume. |
| 2 | The B6 spike (186′) came from whole heads, not new material; calling it overload would be wrong. | Stated as volume only. |
| 2 | The F-B2 ids would collide with Q5 (a)'s `k-comp-13…16`. | Fixes start at `k-comp-17`. |
| 2 | Showing "Needs" for steps already clean would clutter a one-screen brief. | Shown only while a named step is not clean; at most two names. |

## 15. Build notes (v0.2, 2026-12-18): where the build differs from this spec

- **Chord symbols (§14.3 item 1):** `Drill.chords` is `{ beat, beats, root, iv }[]`, one chord at a time, filled by each generator that holds its chords and otherwise from the chart or the complete chord sets (`chordSymbols.ts`). Data only, never graded: `chordSets[].chord` is graded, so it is not filled.
- **One RH writer (D9):** `genStrideMelody` and `genFormLine` keep their own rhythms and call the rung writer's one voice-leading step (`nearestIn`, moved into `rhRung.ts`), not `rhRung` itself. Their notes and ids are unchanged (LF7c: the same hash on the commit before).
- **Rung options:** R1 whole / on 1 and 3; R2 halves / quarters / the Charleston; R3 the guide-tone line / the 1-3-5-7 arpeggio. A rung never sounds an added 6th (the 5th stands in). `k-tex-29` and `k-tex-32` (L1–L2) have two items, without the Charleston, which Comping teaches later.
- **Placement:** `k-tex-28`, `-29` are rated 860 and 880, not 800 / 850: with the bass, their guide tones sound a two-note shell and a 7th chord, which Harmony writes at 850–855 (`k-sharm-65`, `-71`; LF2, LF8). `k-tex-34` and `k-tex-35` sit at tier 3 (rated 1260, 1280), not tier 2 / 3 at 1045 / 1100: the R0 of their pattern (bass shells, held) is `k-cadlib-1` (tier 3, 1250), and a rung comes after its R0.
- **Sources:** `k-tex-38…40` use the S1 phrase items (`k-harm-13`, `k-harm-3`); `k-tex-44` uses `tx-closed` only (`locked` is not a k-tex kind). `k-comp-17` runs Autumn Leaves in the reverse Charleston and Fly Me to the Moon in the Charleston (voicings-14 has the other pairings); `k-comp-18` runs drop 2 in the Charleston on ii–V–I and the F blues (a 12-bar blues is 48 beats; LF4's budget is 48).
- **Titles:** a rung item's title is its source item's title, then "RH: …".
- **Q2:** `hm-drop2` / `hm-drop3` put the block's lowest note (the dropped voice) in the LH with the bass; ids unchanged. `k-tex-26`, `-27` (LH alone) and the R2 rungs `k-tex-55`, `-56` are built.
- **Q9** is in the gate: a keyed `needs` edge is met in a key where the Harmony step has a clean take, and in every key once the item is clean in 3 keys.
- **Allow-lists:** none added.

## Owner decision 2026-12-19 (mockup)
- docs/mock-lh-foundations-pending.html approved: the closed look (Drills list row, skill map, path, tap to the Harmony brief), Q6 the other hand greyed and heard, the per-chord A / B chip, the faded instruction ladder (L1–4 exact type with chips, L5–6 family, L7+ any voicing). Build note: "A/B" is one term in one isolate so it reads A/B in Hebrew. Supersedes the drafts docs/mock-closed-step.html and the Q6/Q8/A-B frames of docs/mock-from-symbols.html.
