# SPEC-HARMONY-ORDER v0.2 (2026-12-18): the Harmony teaching order by sources and Barry Harris, explicit `teaches` tags, Comping and Solo re-sorted to it, the colour ↔ scale link, the minor 6th, Harmony measurement and variation

Doc status: canonical — v0.2 approved by the owner 2026-12-18 (all 6 open questions per their defaults; Q6 variation scope waits for a mockup): red-team round 1 folded in (§18): the teaching map fixed against the reader (shell → `k-sharm-72`, filled octave → `k-sharm-68`, two-hand → `voicings-9`, `k-reharm-2` after `jazz-4`), one generic colour limit (`limitColours`), voicing-type users re-levelled, HO2 defined (2026-12-18)

Docs only. This spec changes no app code. Code references are verified on commit `fcaf96972`. The step tables were computed by a scratch reader that reproduces the LF8 feature logic (`tests/lhFoundations.test.ts`) and the path order (content tier, then path rating), run on this commit. Research input: `docs/research/EXTENSIONS-ORDER.md` (the sourced order, the app's order and its disagreements).

## תקציר בעברית

- **הסדר (אושר 2026-12-18):** משולשים ← אקורד 6 (מז'ור ומינור) לפני maj7, יחד עם אקורדי ספטים ושלדים ← sus ← 9 ו־13 על השלדים ← פריסות בלי שורש A/B ← פריסה צפופה של 4 צלילים ובלוק בסגנון שירינג ← דרופ 2 / דרופ 3 ← מתחים אלטרציה ← 11 על מינור (So What, קוורטות) ← ♯11 ← מבנים עליונים ← בלוקים כנושא שלם.
- **מה זז:** ‏16 שלבים קיימים זזים (רק רמה ודירוג, מזהים לא משתנים) ו־6 שלבים חדשים נכנסים היכן שלשלב אין תרגיל: אקורד 6, sus, שלדים עם 9 ו־13, אקורד 6/9, דומיננט אלטרד לפני מז'ור, ו־♯11.
- **תנאי קדם מפורשים:** לכל שלב הרמוניה תג `teaches` (מה הוא מלמד). טבלת `NEEDS` נוצרת מהתגים. ‏14 שלבי ליווי וסולו שהשתמשו במשהו לפני שנלמד מתוקנים, ברוב המקרים בהגבלת החומר ברמה (המזהה נשאר). רשימת החריגים של LF8 מתרוקנת.
- **שאלה פתוחה עיקרית (Q1):** ♭9/♭13 אל מינור הם צבע ברירת המחדל של V7 אל מינור (החלטה שלך מ־12-07). אי אפשר לדחות אותם לאחרי דרופ 2 בלי לשנות תוכן של 4 שלבים קיימים. ההמלצה: ♭9/♭13 אל מינור ברמה 4 עם ה־ii–V–i במינור הראשון; ♯9, אלטרד אל מז'ור ומבנים עליונים אחרי דרופ 2.
- **צבע ↔ סולם:** קשר רך. הסולם של צבע נלמד לא אחרי הצבע (באותה רמה מותר), והאימון מציע אותם יחד. שני סולמות זזים: ‏6th-diminished לרמה 4, ו־minor 6th-diminished לרמה 5.
- **מדידה:** בהרמוניה מנגנים פריסות כתובות מהחמשה, בהובלת קולות, ב־12 סולמות, בסולם קצב ניטרלי (רובאטו ← שלמות ← חצאים ← רבעים) בטמפו עולה. כלל המעבר הקפוא לא משתנה.

## 0. Decisions

| # | Decision | Source | Section |
|---|---|---|---|
| D1 | The Harmony order is the owner's (2026-12-18), placed on today's steps by tier and rating only. Ids never change. A stage with no step gets a new step, from verified theory only. | owner 2026-12-18; EXTENSIONS-ORDER | §1, §3 |
| D2 | Every Harmony step that opens a stage carries an explicit `teaches` tag. `NEEDS` is generated from the tags, never from "the first step that sounds a feature". | owner 2026-12-18 | §2 |
| D3 | A Comping or Solo step that uses a feature before its teacher is fixed by restricting its material at its level (style and rhythm steps) or by re-rating it inside its level (voicing-led steps). | owner 2026-12-18 (6th chords played plain until taught) | §4 |
| D4 | Colour ↔ scale: a soft link. The scale of a colour is taught at the colour's level or earlier; sessions offer the two together. No lock. | owner leaning 2026-12-18 | §5 |
| D5 | m6 is taught with maj6 at the 6th stage (approved, Q2). | Harris via Rees (6th forms); pitch sets | §6 |
| D6 | Harmony is measured as written voicing progressions from the staff, under the frozen pass rule. | owner rule measure-every-item | §8 |
| D7 | Harmony = what notes; Comping = how and when. Approved (owner 2026-12-18, Q3). | owner 2026-12-18 | §7 |
| D8 | Practice varies through the one variation engine (`drills/variation.ts` `pickVariation`, axes in `drills/variationAxes.ts`). No second engine. | owner 2026-12-18 | §9 |

## 1. The order

### 1.1 Stages, levels and sources

Levels are the skill scale (Level 0–8, `contentTier`). "Verified" means the source page was read (EXTENSIONS-ORDER Part 1). "Inferred" means only a table of contents or a search excerpt was read.

| Stage | Content | Level (new) | Teaching step(s) | Sources |
|---|---|---|---|---|
| S0 | Triads, root position, then inversions | L0–L2 | `cadences-1`, `k-vl-1`, `k-sharm-43`/`-44` (moved L4 → L2) | Levine JPB ch1 (verified TOC); LCM steps 1–2 (verified) |
| S1 | **6th chords before maj7**: maj6 and m6, root position, inversions, LH shells; then 7th chords, shells, guide tones | L1–L2 | `k-sharm-72` (new), `k-sharm-65`, `k-sharm-71`, `voicings-2`, `k-sharm-66`, `k-vl-3` | Harris via Rees, "think of them in their 6th forms" (secondary, verified); Levine JPB intro: C6 and Cmaj7 "mean pretty much the same thing" (verified); Levine ch3, Berklee Harmony 2 lessons 2–3 (verified) |
| S2 | Sus (7sus4: the 4th for the 3rd) | L2 | `k-sharm-73` (new) | Levine JPB ch4 "Sus and Phrygian chords" (verified TOC); LCM Grade 8 (verified, later) |
| S3 | Natural 9 and 13 on the shells | L2 | `k-sharm-74` (new) | Levine JPB ch5 (verified TOC); Berklee Harmony 2 lessons 4–5 and lesson 8 "Replace the 5th with Tension 13" (verified) |
| S4 | Rootless A / B; 6/9 grips | L3 | `voicings-18` (moved L2 → L3), `k-sharm-75` (new) | Levine JPB ch7 (verified TOC); Open Studio beginner sequence (search summary, inferred) |
| S5 | Close 4-note voicings, four-way close, Shearing close block (locked hands) | L4 | `k-vl-4` (L3), `k-sharm-13`, `k-sharm-49`/`-50` (moved L5 → L4), `k-cadlib-17` (moved L7 → L4), `k-sharm-69` (moved L6 → L4) | Berklee Harmony 2 lesson 8, four-way close (verified); Levine JPB ch19 block chords (verified TOC); Levine *Drop 2 Book* chapter "4-way Close, Shearing, and Drop 2" (search excerpt, inferred) |
| S6 | Drop 2, drop 3 | L4–L6 | `k-cadlib-42` (re-rated, after S5), `harris-9` (drop 3) | as S5; Harris via Rees: 6th forms, then drop voicings (secondary, verified) |
| S7 | Altered dominant tensions: ♭9 / ♭13 into minor (see Q1), then ♯9 and alt into major | L4 (→ minor), L5 (→ major) | `voicings-4` (→ minor, stays L4), `k-sharm-76` (new, → major) | Levine JPB ch8 (verified TOC); Berklee tension tables as quoted by Nettles & Graf (owner memory canon-piano 2026-12-07) |
| S8 | Natural 11 on minor: So What, 4ths | L5 | `voicings-7` (re-rated), `voicings-8` (L6) | Levine JPB ch12–13 (verified TOC) |
| S9 | ♯11: maj7♯11 (Lydian), 7♯11 (Lydian dominant) | L5 | `k-sharm-77` (new), then `k-sharm-67` (moved L3 → L5) | Levine JPB naming "+4" / "+11" (verified); Levine JTB major-scale then melodic-minor sections (verified TOC; the chord placement inside them is inferred) |
| S10 | Upper structures | L7 | `jazz-4` (moved L4 → L7), `k-theory-2`, `k-reharm-1` (moved L3 → L7), `k-reharm-8` (L8) | Levine JPB ch14 (verified TOC); DeGreg, near the end (verified) |
| S11 | Block chords as a full topic | L7–L8 | `k-cadlib-18`, `k-cadlib-22`, `voicings-15` | Levine JPB ch19 (verified TOC); LCM Grade 7 (verified) |

Two-hand voicings (owner canon 2026-12-07, A / B) open with the first written two-hand step, `k-reharm-2` (moved L4 → L5, after So What, because the owner's minor two-hand form B holds the 11: RH 1-11).

### 1.2 Every disagreement in the research, and its fix

| # (EXTENSIONS-ORDER) | Disagreement | Fix |
|---|---|---|
| 1 | Rootless (`voicings-18`, L2/930) before root-position 7ths (`voicings-2`, L2/968) | `voicings-2` → L2/915; `voicings-18` → L3/1065, after the shells, sus and 9/13 |
| 2 | Altered (`k-reharm-1`, L3) before 7ths / 9ths on every degree and So What | `k-reharm-1` → L7 (it also sounds UST, drop 2 / 3, quartal and 11); ♯9 / alt now first in `k-sharm-76` (L5) |
| 3 | Altered → major before ♭9 / ♭13 → minor | `voicings-4` (→ minor, L4/1085) now precedes `k-sharm-76` (→ major, L5/1290) |
| 4 | ♯11 before natural 11 | `k-sharm-67` L3 → L5/1320; ♯11 first in `k-sharm-77` (L5/1310), after So What (L5/1300) |
| 5 | Upper structures at L3–L4 | `jazz-4` → L7/1465; `k-reharm-1` → L7/1475 |
| 6 | Drop 2 before locked hands | locked hands `k-sharm-69` → L4/1330; drop 2 `k-cadlib-42` → L4/1335 |
| 7 | 7th inversions after drop 2 | `k-sharm-49`/`-50` (block) → L4/1310–1320. The broken forms `-51`/`-52` stay L5 (arpeggio technique, not a voicing prerequisite) |
| 8 | No early 6th step | new `k-sharm-72` (L1/830), before the first 7th (`k-sharm-65`, L1/850) |
| 9 | No sus step before L8 | new `k-sharm-73` (L2/935) |
| 10 | "Taught" = "sounds once" | explicit `teaches` tags (§2) |

## 2. Explicit `teaches` tags

### 2.1 The mechanism

- One declared table, `HARMONY_TEACHES: Record<stepId, Feature[]>`, beside `src/engine/needs.ts`. Features are the existing LF8 vocabulary (`quality:*`, `voicing:*`, `ext:*`, `rhythm:*`) plus one new quality, `quality:sus` (read from the chord symbol: a 4th, no 3rd).
- Each feature has exactly **one** teaching step: the stage's step in §1.1 (column "Teaches" in §3).
- `NEEDS` (`needs.gen.ts`) is generated from the tags: for each Comping or Solo step and each feature it uses (§14.1 readers of LH-FOUNDATIONS, unchanged), the entry names the feature's teaching step. The "first Harmony step that sounds a feature" rule is deleted (no two layers).
- LF8 checks the step against the **teaching** step: the teaching step is at a lower level, or the same level and rated below. `harmonyStepFor` reads the tags directly; its `FEATURE_STEP` scan of `NEEDS` is deleted.
- Not a second layer by hand: test HO2 (§11) fails when a tagged step does not sound its feature as a **dedicated** step (the user threshold: at least 3 chord groups, or at least 2 and 25% of groups), or when a feature that the readers see anywhere in Harmony has no tag.

### 2.2 The teaching map

| Feature | Teaching step | Level · rating |
|---|---|---|
| quality:triad | `cadences-1` | L0 · 770 |
| quality:6th (maj6 and m6), voicing:shell (1-3-6 / 1-6-3 read as the 3-note shell, §18 R3) | `k-sharm-72` (new) | L1 · 830 |
| quality:7th, voicing:tenth | `k-sharm-65` | L1 · 850 |
| voicing:shell2 | `k-sharm-71` | L1 · 855 |
| quality:sus (symbol is sus, the 4th sounds, no 3rd) | `k-sharm-73` (new) | L2 · 935 |
| ext:9, ext:13 | `k-sharm-74` (new) | L2 · 945 |
| voicing:filled-octave | `k-sharm-68` (re-rated L6 1445 → 1370, before its first user `k-harm-2` L6 · 1378; §18 R7) | L6 · 1370 |
| voicing:rootless | `voicings-18` | L3 · 1065 |
| voicing:six-nine | `k-sharm-75` (new) | L3 · 1080 |
| ext:♭9, ext:♭13 (into minor) | `voicings-4` | L4 · 1085 |
| voicing:locked | `k-sharm-69` | L4 · 1330 |
| voicing:drop2 | `k-cadlib-42` | L4 · 1335 |
| voicing:drop3 | `harris-9` | L5 · 1260 |
| ext:♯9 (alt, into major) | `k-sharm-76` (new) | L5 · 1290 |
| ext:11, voicing:quartal | `voicings-7` | L5 · 1300 |
| voicing:two-hand | `voicings-9` (§18 R2: `k-reharm-2` sounds a ♭VI upper structure, so it moves after `jazz-4`) | L6 · 1376 |
| ext:♯11 | `k-sharm-77` (new) | L5 · 1310 |
| voicing:ust | `jazz-4` | L7 · 1465 |
| rhythm:comp | `k-sharm-66` (unchanged; see Q4) | L2 · 925 |

### 2.3 Harmony inside itself

The same rule applies inside Harmony (HO1): a Harmony step may sound (the user threshold, per item) only features whose teaching step comes before it, or that it teaches itself. Measured at build: `k-reharm-2` option 1 plays G7♯9♭13 as LH F-B + RH E♭-G-B♭, the ♭VI triad over the dominant: a real upper structure, not a misread (the classifier already names two-hand A / B first). So the default's fallback applies: `k-reharm-2` moves to L7 · 1478, after `jazz-4`, and `voicings-9` (L6 · 1376) teaches two-hand (§18 R2).

## 3. Harmony: every step before and after

- Bold = moved. "New" = a new step (append-only id; confirmed free on this commit; `k-sharm-70` stays reserved for LH-FOUNDATIONS H8).
- "Teaches" is filled only for the teaching steps (§2.2) and the stage openers. Every other step practises what is taught by then.
- The last column lists features a step sounds (even once) before their teacher after the moves; it is empty for every step except `k-reharm-2` (§2.3).
- How a move is made: `TIER_OVERRIDE` (`contentTier.ts`) for the level, `LEVEL_PLACEMENT` (`levelPlacement.ts`) for the rating. No item, no spec and no id changes.

| # | Step | Title | Old L · rating | New L · rating | Teaches | Sounds before its teacher (build check) |
|---|---|---|---|---|---|---|
| 1 | `cadences-1` | I–IV–V–I in C, G, F | L0 · 770 | L0 · 770 | triad |  |
| 2 | `k-sharm-7` | Triads on every degree, arpeggiated: major and the modes | L0 · 1110 | L0 · 1110 |  |  |
| 3 | `k-sharm-8` | Triads arpeggiated: minor and the Harris scales | L0 · 1140 | L0 · 1140 |  |  |
| 4 | `cadences-11` | The perfect cadence in minor: i–iv–V–i | L0 · 1470 | L0 · 1470 |  |  |
| 5 | `k-sharm-72` | NEW: 6th chords, major 6 and minor 6: root position, inversions, LH shells 1-3-6 / 1-6-3 (m6: ♭3–6) | new | L1 · 830 | 6th (maj6, m6) |  |
| 6 | `k-sharm-65` | Tenths in the left hand: root + 10th, then 1-7-10 | L1 · 850 | L1 · 850 | 7th, tenth, shell (1-7-10) |  |
| 7 | `k-sharm-71` | Two-note shells in the left hand: root + 3rd, root + 7th | L1 · 855 | L1 · 855 | shell2 |  |
| 8 | `k-first-10` | Chord symbols: block chords | L1 · 865 | L1 · 865 |  |  |
| 9 | `k-vl-1` | Triads to the nearest inversion | L1 · 910 | L1 · 910 | triad inversions |  |
| 10 | `cadences-3` | All keys, major and minor | L2 · 910 | L2 · 910 |  |  |
| 11 | `voicings-1` | Triads I–IV–V, smooth | L2 · 910 | L2 · 910 |  |  |
| 12 | `voicings-2` | 7th chords, root position | L2 · 968 | **L2 · 915** | 7th (root position) |  |
| 13 | `k-sharm-66` | Shells 1-3-7 and 1-7-3 in the left hand, then in the Charleston | L2 · 925 | L2 · 925 | shell (1-3-7 / 1-7-3) |  |
| 14 | `k-sharm-73` | NEW: Sus chords: 7sus4 (1-4-♭7, 4-♭7 shells), sus → V7 → I | new | L2 · 935 | sus |  |
| 15 | `k-sharm-74` | NEW: Shells plus one: the 9 and the 13 (3-7-9, 7-3-13; 3-6-9 on I) | new | L2 · 945 | 9, 13 |  |
| 16 | `k-vl-2` | Triads over a bass, every key | L2 · 980 | L2 · 980 | filled-octave |  |
| 17 | `k-sharm-43` | Triads on every degree in root position, 1st and 2nd inversion: major and the modes | L4 · 1320 | **L2 · 1000** |  |  |
| 18 | `k-sharm-44` | Triad inversions on every degree: harmonic and melodic minor | L4 · 1350 | **L2 · 1010** |  |  |
| 19 | `voicings-3` | Shells ii–V–I | L2 · 1026 | L2 · 1026 |  |  |
| 20 | `k-vl-3` | Guide tones: the 7th falls to the 3rd | L2 · 1050 | L2 · 1050 | guide tones |  |
| 21 | `k-cadlib-27` | ii–V–I with triads, root position | L2 · 1150 | L2 · 1150 |  |  |
| 22 | `cadences-8` | Half cadences: I–V, I–IV–V, I–ii6–V | L2 · 1260 | L2 · 1260 |  |  |
| 23 | `voicings-18` | Rootless A / B ii–V–I, then in the Charleston | L2 · 930 | **L3 · 1065** | rootless |  |
| 24 | `k-sharm-75` | NEW: 6/9 chords, major and minor: 3-6-9-5 / 6-9-3-5 grips, m6/9 ♭3-5-6-9 / 6-9-♭3-5 | new | L3 · 1080 | six-nine |  |
| 25 | `k-reharm-11` | Borrowed from minor: iv under the held tonic, ♭VI – ♭VII – I | L3 · 1100 | L3 · 1100 |  |  |
| 26 | `k-vl-4` | Close-position 7th chords | L3 · 1120 | L3 · 1120 | close 7ths |  |
| 27 | `k-sharm-9` | Block triads, melody on top: major and the modes | L3 · 1170 | L3 · 1170 |  |  |
| 28 | `k-cadlib-28` | ii7–V7–Imaj7, root position | L3 · 1190 | L3 · 1190 |  |  |
| 29 | `k-sharm-10` | Block triads: minor and the Harris scales; LH root under them | L3 · 1200 | L3 · 1200 |  |  |
| 30 | `k-cadlib-29` | ii–V–I in inversions, smooth voice leading: triads, then 7th chords | L3 · 1220 | L3 · 1220 |  |  |
| 31 | `k-cadlib-1` | Shells · the ii–V family | L3 · 1250 | L3 · 1250 |  |  |
| 32 | `k-cadlib-2` | Guide tones · the ii–V family | L3 · 1280 | L3 · 1280 |  |  |
| 33 | `k-cadlib-3` | Shells · substitutes and borrowed approaches | L3 · 1330 | L3 · 1330 |  |  |
| 34 | `cadences-2` | I–IV–I6/4–V7–I, three top positions | L4 · 840 | L4 · 840 |  |  |
| 35 | `cadences-4` | ii6–V7–I, the circle, V/V | L4 · 980 | L4 · 980 |  |  |
| 36 | `cadences-6` | Plagal and deceptive cadences | L4 · 1050 | L4 · 1050 |  |  |
| 37 | `voicings-4` | Rootless A / B ii–V–I, minor ii–V–i | L4 · 1085 | L4 · 1085 | ♭9, ♭13 (→ minor) |  |
| 38 | `voicings-5` | One-minute changes | L4 · 1143 | L4 · 1143 |  |  |
| 39 | `cadences-7` | Minor: deceptive, plagal, Picardy 3rd; ii6 and the circle | L4 · 1190 | L4 · 1190 |  |  |
| 40 | `k-vl-5` | Around the cycle of 5ths | L4 · 1190 | L4 · 1190 |  |  |
| 41 | `voicings-6` | Blues with shells | L4 · 1201 | L4 · 1201 |  |  |
| 42 | `k-sharm-11` | 7th chords on every degree, arpeggiated: major and the modes | L4 · 1230 | L4 · 1230 |  |  |
| 43 | `k-sharm-57` | Shells 1-3-7 and 1-7-3 on every degree: major and the modes | L4 · 1250 | L4 · 1250 |  |  |
| 44 | `k-sharm-12` | 7th chords arpeggiated: minor; the Harris scales chord and diminished in turn | L4 · 1260 | L4 · 1260 |  |  |
| 45 | `k-sharm-58` | Shells on every degree: harmonic and melodic minor | L4 · 1270 | L4 · 1270 |  |  |
| 46 | `k-sharm-13` | Block 7th chords, LH root: major and the modes | L4 · 1300 | L4 · 1300 | close block 7ths |  |
| 47 | `k-sharm-49` | 7th chords in all four inversions, block: major and the modes | L5 · 1470 | **L4 · 1310** | 7th inversions (block) |  |
| 48 | `k-sharm-50` | 7th-chord inversions, block: harmonic and melodic minor, the Harris scales | L5 · 1490 | **L4 · 1320** |  |  |
| 49 | `k-cadlib-17` | Four-way close · the ii–V family | L7 · 1720 | **L4 · 1325** | four-way close |  |
| 50 | `k-sharm-69` | Locked hands on the 6th-diminished scale | L6 · 1430 | **L4 · 1330** | locked |  |
| 51 | `k-cadlib-42` | Drop 2 · ii–V–I, then in the Charleston | L4 · 1225 | **L4 · 1335** | drop2 |  |
| 52 | `k-sharm-14` | Block 7th chords: minor; the Harris scales in moving inversions (C6, B°7 …) | L4 · 1340 | L4 · 1340 |  |  |
| 53 | `k-sharm-53` | Open triads in all three inversions: major and the modes | L4 · 1380 | L4 · 1380 |  |  |
| 54 | `k-sharm-54` | Open triads: harmonic and melodic minor, the Harris scales | L4 · 1400 | L4 · 1400 |  |  |
| 55 | `k-cadlib-6` | Rootless A / B · the ii–V family | L4 · 1440 | L4 · 1440 |  |  |
| 56 | `cadences-14` | The progression I–IV–V6/4–5/3–I | L4 · 1680 | L4 · 1680 |  |  |
| 57 | `k-mediant-1` | Major-3rd mediants: the common tone held | L5 · 1250 | L5 · 1250 |  |  |
| 58 | `harris-9` | 6th-diminished block chords, drop 2 / drop 3 | L5 · 1260 | L5 · 1260 | drop3 |  |
| 59 | `k-vl-6` | Drop 2 through ii–V–I | L5 · 1260 | L5 · 1260 |  |  |
| 60 | `harris-10` | Minor 6th-diminished block chords | L5 · 1280 | L5 · 1280 |  |  |
| 61 | `k-sharm-76` | NEW: The altered dominant into major: V7♭9, V7♯9, V7♭13, V7alt in rootless A / B ii–V–I | new | L5 · 1290 | ♯9, alt (→ major) |  |
| 62 | `k-reharm-3` | Ballad voicings | L5 · 1260 | **L5 · 1295** |  |  |
| 63 | `k-mediant-2` | Minor-3rd mediants: the common tone held | L5 · 1300 | L5 · 1300 |  |  |
| 64 | `voicings-7` | Quartal "So What" | L5 · 1259 | **L5 · 1300** | 11, quartal |  |
| 65 | `k-reharm-2` | Minor ii–V–i in two hands | L4 · 1190 | **L7 · 1478** (§18 R2) |  |  |
| 66 | `k-sharm-77` | NEW: ♯11: Imaj7♯11 / IVmaj7♯11 (Lydian) and 7♯11 (Lydian dominant: ♭II7, IV7, II7) | new | L5 · 1310 | ♯11 |  |
| 67 | `voicings-13` | Rootless A / B through the progressions | L4 · 1609 | **L5 · 1315** |  |  |
| 68 | `k-gig-1` | Intros: the iii–VI7–ii–V7 vamp and a blues’s last four bars | L5 · 1320 | L5 · 1320 |  |  |
| 69 | `k-sharm-67` | 6/9 and 4ths voicings: I–IV–ii–V–I, then quartal on the dorian | L3 · 1130 | **L5 · 1320** |  |  |
| 70 | `cadences-9` | Phrygian half cadence: i–iv6–V | L5 · 1330 | L5 · 1330 |  |  |
| 71 | `k-dimcol-1` | Barry Harris: lower one note of the diminished a half step — the four dominants | L5 · 1380 | L5 · 1380 |  |  |
| 72 | `k-sharm-15` | Drop 2 up and down the scale: major and the modes | L5 · 1380 | L5 · 1380 |  |  |
| 73 | `cadences-10` | Inverted V7 to the tonic: V4/3–I6, V4/2–I6, V6/5–I | L5 · 1400 | L5 · 1400 |  |  |
| 74 | `k-sharm-47` | 9th chords on every degree, arpeggiated: major and the modes | L5 · 1400 | L5 · 1400 |  |  |
| 75 | `k-sharm-48` | 9th arpeggios on every degree: harmonic and melodic minor | L5 · 1430 | L5 · 1430 |  |  |
| 76 | `k-sharm-59` | Quartal chords, 3 notes, on every degree: major and the modes | L5 · 1440 | L5 · 1440 |  |  |
| 77 | `k-sharm-16` | Drop 2: harmonic and melodic minor, the Harris scales | L5 · 1450 | L5 · 1450 |  |  |
| 78 | `k-sharm-62` | Rootless A and B in the left hand on every degree: major and the modes | L5 · 1460 | L5 · 1460 |  |  |
| 79 | `k-sharm-51` | 7th-chord inversions, broken: major and the modes | L5 · 1500 | L5 · 1500 |  |  |
| 80 | `k-sharm-52` | 7th-chord inversions, broken: harmonic and melodic minor, the Harris scales | L5 · 1520 | L5 · 1520 |  |  |
| 81 | `k-cadlib-30` | Secondary dominants V7–x to every degree · Shells | L5 · 1549 | L5 · 1549 |  |  |
| 82 | `k-cadlib-10` | Drop 2 · the ii–V family | L5 · 1560 | L5 · 1560 |  |  |
| 83 | `k-cadlib-31` | Secondary dominants V7–x to every degree · Rootless A / B | L5 · 1578 | L5 · 1578 |  |  |
| 84 | `k-cadlib-33` | ii–V to every degree (iiø7 into minor, iim7 into major) · Shells | L5 · 1637 | L5 · 1637 |  |  |
| 85 | `cadences-15` | The progression I–vi–IV–V6/4–V7–I | L5 · 1750 | L5 · 1750 |  |  |
| 86 | `voicings-8` | Quartal voicings through the dorian scale | L6 · 1318 | L6 · 1318 |  |  |
| 87 | `cadences-5` | Neapolitan 6th and augmented 6th | L6 · 1330 | L6 · 1330 |  |  |
| 88 | `k-keys-1` | Turnarounds: I–VI7–ii–V and the passing diminished | L6 · 1330 | L6 · 1330 |  |  |
| 89 | `k-sixdim-1` | The scale of chords from every chord tone | L6 · 1330 | L6 · 1330 |  |  |
| 90 | `k-vl-7` | Spread voicings in two hands | L6 · 1330 | L6 · 1330 |  |  |
| 91 | `k-reharm-12` | Pedal point: the dominant pedal, the tonic pedal | L6 · 1350 | L6 · 1350 |  |  |
| 92 | `k-keys-2` | The tritone turnaround and the Ladybird | L6 · 1358 | L6 · 1358 |  |  |
| 93 | `harris-13` | Diminished moves: four keys from one chord | L6 · 1360 | L6 · 1360 |  |  |
| 94 | `k-cadlib-4` | Guide tones · substitutes and borrowed approaches | L6 · 1360 | L6 · 1360 |  |  |
| 95 | `k-sharm-19` | Borrowing: one voice steps to the other chord and returns — soprano, alto, tenor, bass (6th-diminished) | L6 · 1360 | L6 · 1360 |  |  |
| 96 | `k-gig-3` | Endings: ♭VImaj7–♭IImaj7–I and ♭VI7–♭II7–I | L6 · 1370 | L6 · 1370 |  |  |
| 97 | `k-sixdim-2` | Borrowing: one voice moves to the diminished | L6 · 1374 | L6 · 1374 |  |  |
| 98 | `voicings-9` | Two-handed voicings and drop 2 | L6 · 1376 | L6 · 1376 |  |  |
| 99 | `k-keys-3` | Rhythm-changes bridge: III7–VI7–II7–V7 | L6 · 1386 | L6 · 1386 |  |  |
| 100 | `k-cadlib-5` | Shells and Guide tones · longer progressions | L6 · 1400 | L6 · 1400 |  |  |
| 101 | `k-dimcol-2` | Barry Harris: raise one note of the diminished a half step — the four m6 chords | L6 · 1400 | L6 · 1400 |  |  |
| 102 | `k-mediant-3` | The augmented and minor-3rd cycles | L6 · 1400 | L6 · 1400 |  |  |
| 103 | `k-sharm-20` | Borrowing, one voice: minor 6th, dominant 7th and 7♭5 diminished scales | L6 · 1400 | L6 · 1400 |  |  |
| 104 | `k-vl-8` | Harmonize a melody: it stays on top | L6 · 1400 | L6 · 1400 |  |  |
| 105 | `k-keys-4` | Direct key changes and the pop lift | L6 · 1414 | L6 · 1414 |  |  |
| 106 | `k-sixdim-3` | Oblique motion over a held bass | L6 · 1418 | L6 · 1418 |  |  |
| 107 | `k-sharm-68` | Filled octaves over a rootless left hand: ii–V–I | L6 · 1445 | L6 · 1445 |  |  |
| 108 | `k-keys-7` | One diminished, four keys: I6, °7, V7, I6 | L6 · 1498 | L6 · 1498 |  |  |
| 109 | `k-sharm-17` | Drop 3 up and down the scale: major and the modes | L6 · 1520 | L6 · 1520 |  |  |
| 110 | `cadences-12` | The Neapolitan 6th in major: I–N6–V7–I | L6 · 1540 | L6 · 1540 |  |  |
| 111 | `k-sharm-60` | Quartal chords, 4 notes, on every degree: major and the modes | L6 · 1560 | L6 · 1560 |  |  |
| 112 | `k-sharm-63` | Block 9th chords on every degree: major and the modes | L6 · 1580 | L6 · 1580 |  |  |
| 113 | `k-sharm-18` | Drop 3: harmonic and melodic minor, the Harris scales | L6 · 1600 | L6 · 1600 |  |  |
| 114 | `k-sharm-61` | Two-hand voicings A and B on every degree: major and the modes | L6 · 1600 | L6 · 1600 |  |  |
| 115 | `k-sharm-64` | Block 9th chords: harmonic and melodic minor | L6 · 1600 | L6 · 1600 |  |  |
| 116 | `k-sharm-35` | Drop 2&4 on the four key scales | L6 · 1620 | L6 · 1620 |  |  |
| 117 | `k-sharm-55` | Drop 2&4 up and down the scale: major and the modes | L6 · 1620 | L6 · 1620 |  |  |
| 118 | `k-cadlib-14` | Drop 3 · the ii–V family | L6 · 1630 | L6 · 1630 |  |  |
| 119 | `k-sharm-56` | Drop 2&4: harmonic and melodic minor | L6 · 1640 | L6 · 1640 |  |  |
| 120 | `k-cadlib-34` | ii–V to every degree (iiø7 into minor, iim7 into major) · Rootless A / B | L6 · 1666 | L6 · 1666 |  |  |
| 121 | `k-cadlib-36` | The tritone ii–V (♭vi–♭II7) to every degree · Shells | L6 · 1724 | L6 · 1724 |  |  |
| 122 | `k-cadlib-37` | The tritone ii–V (♭vi–♭II7) to every degree · Rootless A / B | L6 · 1754 | L6 · 1754 |  |  |
| 123 | `k-cadlib-39` | The backdoor iv7–♭VII7 to every degree · Shells | L6 · 1812 | L6 · 1812 |  |  |
| 124 | `cadences-16` | The rule of the octave (Fenaroli), up and down | L6 · 1820 | L6 · 1820 |  |  |
| 125 | `k-cadlib-40` | The backdoor iv7–♭VII7 to every degree · Rootless A / B | L6 · 1841 | L6 · 1841 |  |  |
| 126 | `k-cadlib-23` | Quartal (So What) ii–V–I · variation 1: V9sus, the I up a step | L6 · 1850 | L6 · 1850 |  |  |
| 127 | `k-cadlib-24` | Quartal (So What) ii–V–I · variation 2: open V9, the I as maj13♯11 | L6 · 1860 | L6 · 1860 |  |  |
| 128 | `k-cadlib-26` | Kenny Barron voicing · ii–V–I with the Barron on the ii | L6 · 1880 | L6 · 1880 |  |  |
| 129 | `k-gig-5` | The tag ×3 and the Dameron turnaround | L7 · 1420 | L7 · 1420 |  |  |
| 130 | `k-sharm-41` | The shells on the 6th-diminished scales: upper (drop 3) and lower (drop 2) without the left hand | L7 · 1420 | L7 · 1420 |  |  |
| 131 | `voicings-10` | Tritone substitution ii–♭II7–I | L7 · 1434 | L7 · 1434 |  |  |
| 132 | `k-dimcol-3` | Colours: raise one note of the diminished a whole step — the 7♭9 | L7 · 1440 | L7 · 1440 |  |  |
| 133 | `k-sharm-21` | Two voices borrow together and return | L7 · 1440 | L7 · 1440 |  |  |
| 134 | `k-keys-5` | A ii–V into the new key | L7 · 1442 | L7 · 1442 |  |  |
| 135 | `k-mediant-4` | Doubly chromatic: no common tone | L7 · 1450 | L7 · 1450 |  |  |
| 136 | `k-reharm-13` | Minor plagal: ivm6, ♭VI, ♭VII7, ♭IImaj7 → I | L7 · 1450 | L7 · 1450 |  |  |
| 137 | `k-sharm-33` | The elevator: from a unison on the tonic up the nine floors and back (6th-diminished) | L7 · 1450 | L7 · 1450 |  |  |
| 138 | `k-sharm-36` | The sixth on the fifth: the major 6 on the 5th over the root | L7 · 1460 | L7 · 1460 |  |  |
| 139 | `k-tpair-17` | Triad pairs voice-led in step: block triads up through the inversions | L7 · 1460 | L7 · 1460 |  |  |
| 140 | `k-sixdim-4` | Spreads in two hands | L7 · 1462 | L7 · 1462 |  |  |
| 141 | `jazz-4` | Upper-structure triads | L4 · 1190 | **L7 · 1465** | ust |  |
| 142 | `k-gig-7` | The walk-down ending and a rubato ballad intro | L7 · 1470 | L7 · 1470 |  |  |
| 143 | `k-keys-6` | Pivot chords: a chord both keys share | L7 · 1470 | L7 · 1470 |  |  |
| 144 | `k-reharm-6` | Chains: ii–Vs by whole steps, dominants by half steps | L7 · 1470 | L7 · 1470 |  |  |
| 145 | `k-theory-2` | Upper structures over maj7, m7 and ii–V–I | L7 · 1470 | L7 · 1470 |  |  |
| 146 | `k-reharm-1` | Altered dominants in ii–V–I | L3 · 1120 | **L7 · 1475** |  |  |
| 147 | `k-dimcol-4` | Colours: one note down a half step, the note a tritone away moves — 7♭5, 7♯5, 13 | L7 · 1480 | L7 · 1480 |  |  |
| 148 | `k-sharm-22` | Borrowing from the chord above, from another diminished, and passing through the scale | L7 · 1480 | L7 · 1480 |  |  |
| 149 | `k-sharm-40` | The elevator in minor 6th-diminished, from the tonic | L7 · 1480 | L7 · 1480 |  |  |
| 150 | `k-cadlib-8` | Rootless A / B · substitutes and borrowed approaches | L7 · 1490 | L7 · 1490 |  |  |
| 151 | `k-reharm-14` | Half-step approach chords | L7 · 1500 | L7 · 1500 |  |  |
| 152 | `k-sharm-34` | The 7th-dim and 7♭5-dim scales in drop 2 and drop 3 over V7 → I | L7 · 1500 | L7 · 1500 |  |  |
| 153 | `k-sharm-37` | Harris's moves: the first movement, the next move, major – minor – minor/6 | L7 · 1500 | L7 · 1500 |  |  |
| 154 | `k-sharm-38` | Borrowing with three voices; the dominant root borrowed into the diminished | L7 · 1520 | L7 · 1520 |  |  |
| 155 | `k-keys-8` | From a ii–V–I through the common diminished | L7 · 1526 | L7 · 1526 |  |  |
| 156 | `k-sharm-23` | Borrowing while walking the scale, over ii–V–I and a standard's turnaround | L7 · 1540 | L7 · 1540 |  |  |
| 157 | `k-sharm-24` | Borrowing in drop 2 | L7 · 1600 | L7 · 1600 |  |  |
| 158 | `k-cadlib-32` | Secondary dominants V7–x to every degree · Two hands A / B | L7 · 1607 | L7 · 1607 |  |  |
| 159 | `cadences-13` | The German augmented 6th in major (♯2): I–Ger+6–I6/4–V7–I | L7 · 1610 | L7 · 1610 |  |  |
| 160 | `k-sharm-25` | Borrowing in drop 3 | L7 · 1650 | L7 · 1650 |  |  |
| 161 | `k-cadlib-35` | ii–V to every degree (iiø7 into minor, iim7 into major) · Two hands A / B | L7 · 1695 | L7 · 1695 |  |  |
| 162 | `k-cadlib-18` | Four-way close · substitutes and borrowed approaches | L7 · 1750 | L7 · 1750 |  |  |
| 163 | `k-cadlib-20` | Two hands A / B · the ii–V family | L7 · 1770 | L7 · 1770 |  |  |
| 164 | `k-cadlib-38` | The tritone ii–V (♭vi–♭II7) to every degree · Two hands A / B | L7 · 1783 | L7 · 1783 |  |  |
| 165 | `k-cadlib-21` | Two hands A / B · substitutes and borrowed approaches | L7 · 1800 | L7 · 1800 |  |  |
| 166 | `k-cadlib-41` | The backdoor iv7–♭VII7 to every degree · Two hands A / B | L7 · 1871 | L7 · 1871 |  |  |
| 167 | `k-sixdim-5` | Diminished passing chords | L8 · 1505 | L8 · 1505 |  |  |
| 168 | `k-dimcol-5` | Colours: two neighbouring notes move — 13♭9, the suspended 4th, 7♯9 | L8 · 1520 | L8 · 1520 |  |  |
| 169 | `k-cadlib-9` | Rootless A / B · longer progressions | L8 · 1530 | L8 · 1530 |  |  |
| 170 | `k-theory-3` | The V's colour: natural, lydian dominant, altered | L8 · 1540 | L8 · 1540 |  |  |
| 171 | `k-sixdim-6` | Minor 6th-diminished: inversions and borrowing | L8 · 1549 | L8 · 1549 |  |  |
| 172 | `k-mediant-5` | Mediant 7ths in drop 2 | L8 · 1550 | L8 · 1550 |  |  |
| 173 | `k-reharm-15` | iiø7 – V7♭9 – Imaj7 in major | L8 · 1550 | L8 · 1550 |  |  |
| 174 | `voicings-12` | Coltrane changes with root and guide tones | L8 · 1551 | L8 · 1551 |  |  |
| 175 | `k-keys-9` | The other two diminished chords: every key | L8 · 1554 | L8 · 1554 |  |  |
| 176 | `k-sharm-26` | Eight expressions of one dominant: the four brothers, the four minor 6ths, then all eight in drop 2, each to I6 | L8 · 1560 | L8 · 1560 |  |  |
| 177 | `k-dimcol-6` | Colours in drop 2: every move into its resolution | L8 · 1570 | L8 · 1570 |  |  |
| 178 | `k-keys-10` | Raise one note a whole step: the 7♭9 | L8 · 1582 | L8 · 1582 |  |  |
| 179 | `k-sixdim-7` | The dominant ♭9 from the diminished | L8 · 1593 | L8 · 1593 |  |  |
| 180 | `k-cadlib-12` | Drop 2 · substitutes and borrowed approaches | L8 · 1600 | L8 · 1600 |  |  |
| 181 | `k-reharm-17` | Tadd Dameron's chords and the borrowed v m7 | L8 · 1600 | L8 · 1600 |  |  |
| 182 | `k-keys-11` | A tritone sub into the new key | L8 · 1610 | L8 · 1610 |  |  |
| 183 | `k-reharm-8` | Upper structures over a pedal: lydian and sus | L8 · 1610 | L8 · 1610 |  |  |
| 184 | `k-ctx-7` | Borrowed colours inside a tune | L8 · 1615 | L8 · 1615 |  |  |
| 185 | `k-dimcol-7` | Colours: the whole run through the four brothers | L8 · 1630 | L8 · 1630 |  |  |
| 186 | `k-sixdim-8` | ii–V–I the 6th-diminished way, major and minor | L8 · 1637 | L8 · 1637 |  |  |
| 187 | `k-keys-12` | 6th-diminished lines from key to key | L8 · 1638 | L8 · 1638 |  |  |
| 188 | `k-gig-9` | Jazz blues in F, section by section | L8 · 1640 | L8 · 1640 |  |  |
| 189 | `k-mediant-6` | The Coltrane link: one note held through the cycle | L8 · 1650 | L8 · 1650 |  |  |
| 190 | `k-tpair-18` | Triad pairs voice-led through ii–V–I: every voice moves the least | L8 · 1650 | L8 · 1650 |  |  |
| 191 | `k-cadlib-15` | Drop 3 · substitutes and borrowed approaches | L8 · 1660 | L8 · 1660 |  |  |
| 192 | `k-reharm-19` | Non-functional sus and maj7 sequences | L8 · 1660 | L8 · 1660 |  |  |
| 193 | `k-sharm-31` | Borrowing inside the substitutions: the minor 6th and the tritone brother | L8 · 1670 | L8 · 1670 |  |  |
| 194 | `k-reharm-9` | Borrowed colours: ♭VImaj7–♭VII7, the backdoor, Tadd Dameron’s ending | L8 · 1680 | L8 · 1680 |  |  |
| 195 | `k-sharm-39` | The four related dominants over a shell; the tritone's minor resolving | L8 · 1680 | L8 · 1680 |  |  |
| 196 | `k-sixdim-9` | A standard's form in 6th chords and diminished | L8 · 1681 | L8 · 1681 |  |  |
| 197 | `k-sharm-42` | A substitute on each V of a tune: itself, the family, the important minor, the tritone’s minor | L8 · 1690 | L8 · 1690 |  |  |
| 198 | `k-cadlib-16` | Drop 2 and Drop 3 · longer progressions | L8 · 1700 | L8 · 1700 |  |  |
| 199 | `k-gig-10` | Jazz blues in F: the whole chart in one take | L8 · 1700 | L8 · 1700 |  |  |
| 200 | `k-reharm-20` | Borrowing in minor: Dorian IV7, the Picardy third | L8 · 1700 | L8 · 1700 |  |  |
| 201 | `k-sharm-32` | Minor ii–V–i: the half-diminished and the V as minor 6ths, then the diminished — voicings and lines | L8 · 1700 | L8 · 1700 |  |  |
| 202 | `k-sixdim-10` | More forms: the minor blues, the bridge of rhythm changes, a ballad | L8 · 1725 | L8 · 1725 |  |  |
| 203 | `voicings-15` | Drop 2, drop 3 and block chords on standards | L8 · 1725 | L8 · 1725 |  |  |
| 204 | `k-mediant-7` | The octatonic cycle (P, R) | L8 · 1750 | L8 · 1750 |  |  |
| 205 | `k-reharm-10` | Planing: the So What voicing and constant structure | L8 · 1750 | L8 · 1750 |  |  |
| 206 | `k-reharm-22` | maj7♯5: the lydian-augmented tonic colour | L8 · 1750 | L8 · 1750 |  |  |
| 207 | `k-sixdim-11` | The auxiliary diminished: common tones held | L8 · 1768 | L8 · 1768 |  |  |
| 208 | `k-gig-11` | 16-bar minor chart in C, section by section | L8 · 1780 | L8 · 1780 |  |  |
| 209 | `voicings-16` | Open, two-handed, quartal and upper structures | L8 · 1784 | L8 · 1784 |  |  |
| 210 | `k-mediant-8` | The hexatonic cycle, voice-led | L8 · 1800 | L8 · 1800 |  |  |
| 211 | `k-ctx-11` | Intros: the vamp and the last four bars | L8 · 1805 | L8 · 1805 |  |  |
| 212 | `k-sixdim-12` | Chords move to chords: to the diminished and back, the bass too | L8 · 1812 | L8 · 1812 |  |  |
| 213 | `k-cadlib-22` | Four-way close and Two hands A / B · longer progressions | L8 · 1840 | L8 · 1840 |  |  |
| 214 | `k-gig-12` | 16-bar minor chart in C: the whole chart in one take | L8 · 1840 | L8 · 1840 |  |  |
| 215 | `k-ctx-12` | Endings: Basie, ♭VI7–♭II7–I, the tag | L8 · 1853 | L8 · 1853 |  |  |
| 216 | `k-sixdim-13` | One minor 6th, three basses: m6 = m7♭5 = 9, in all twelve keys | L8 · 1856 | L8 · 1856 |  |  |
| 217 | `k-cadlib-25` | Kenny Barron voicing on every minor 7th | L8 · 1870 | L8 · 1870 |  |  |
| 218 | `k-sixdim-14` | The minor 6th from the fifth: the four dominants and their four minor 6ths, then ii–V as one sound | L8 · 1900 | L8 · 1900 |  |  |

**Counts:** 212 steps today; 16 moved (10 to another level, 6 re-rated inside their level); 6 new; 218 after.

### 3.1 The new steps (content; all 12 keys; rubato first, then the rhythm ladder of §8.1)

| Id | Level · rating | Items | Theory, verified |
|---|---|---|---|
| `k-sharm-72` | L1 · 830 | (1) maj6 and m6 in root position, block, both hands; (2) the three inversions; (3) LH shells 1-3-6 / 1-6-3 and m6's 1-♭3-6 / 1-6-♭3; (4) the guide-tone pair 3–6 (m6: ♭3–6) on I6 → IV6 → I6 and i m6 → iv m6. | A 6th chord = triad + major 6th. Major 6 = 1-3-5-6, minor 6 = 1-♭3-5-6 (the 6 is major in both). In shells the 6 stands for the 7 on tonic chords (VOICING-ENGINE Q5, owner 2026-12-17). |
| `k-sharm-73` | L2 · 935 | (1) 7sus4 as 1-4-♭7 and 1-♭7-4 shells; (2) sus → V7 → I (the 4 falls to the 3); (3) the sus on every key's V. | Sus = the 4th replaces the 3rd (Levine ch4; VOICING-ENGINE defining tones: 4th + ♭7). No natural 11 on a dominant except sus (owner 2026-12-07). 9sus waits for S3; it enters with `k-cadlib-23` (L6). |
| `k-sharm-74` | L2 · 945 | (1) ii: 3-7-9; V: 7-3-13 and 3-7-9; I: 3-6-9 and 7-3-9 (Levine's "adding notes" to the 3-note voicings); (2) ii–V–I in major, A / B alternating (owner canon). | Natural 9 and 13 on m7, 7 and maj7 / 6 (Levine ch5; Berklee "13 replaces the 5th"). Into a major target only: the dominant into minor stays plain until S7. |
| `k-sharm-75` | L3 · 1080 | (1) Major 6/9: 3-6-9-5 and 6-9-3-5; (2) minor 6/9: ♭3-5-6-9 and 6-9-♭3-5 (the rootless tonic-minor grip); (3) I6/9 and i m6/9 as the target of a ii–V. | 6/9 = 6th chord + 9. Levine notes C6 and C6/9 as major-chord colours (verified intro). |
| `k-sharm-76` | L5 · 1290 | (1) V7♭9, V7♯9, V7♭13, V7alt (♭9 ♯9 ♭13) in rootless A / B; (2) ii–V7alt–I in major. | The altered dominant (Levine ch8). Into a major target it is a variation, not the default (owner 2026-12-07: ♮9 / ♮13 into major by default). |
| `k-sharm-77` | L5 · 1310 | (1) Imaj7♯11 and IVmaj7♯11 (Lydian; IV is Lydian in the key); (2) 7♯11 on ♭II7 (tritone sub) and IV7 / II7. | ♯11 on maj7 = Lydian; 7♯11 = Lydian dominant; the tritone sub ♭II7 = Lydian dominant (owner memory canon-piano, Berklee via Nettles & Graf). |

## 4. Comping and Solo steps re-sorted

### 4.1 Already resolved by the moves

The 6th is now taught at L1. Every Comping / Solo step that used the 6th at L2 or later is in order: `k-brazil-2`, `k-lh-5`, `k-lh-8`, `k-tex-3`, `k-tex-4`, `k-tex-34`, `k-tex-35`, `k-tex-37`, `k-brazil-11`, `k-harrisline-8`, `k-harrisline-37` and the later ones. `k-tex-28`, `-29` (7th and shells at L1, after `k-sharm-65`) stay in order.

### 4.2 The 14 that still use a feature before its teacher (measured on this commit)

Rule D3: a style or rhythm step keeps its place and its material is restricted at its level (a generator option bound to the level; ids unchanged; the changed notes are shown to the owner before the switch, as LH-FOUNDATIONS D7). A voicing-led step is re-rated inside its level.

| Step (area, level · rating) | Uses early | Fix | LF8_ALLOW today |
|---|---|---|---|
| `k-lh-2` (Solo LH harmony, L1 · 820) | 7th, shell, 9, 13 | re-rate to L1 · 870 (after `k-sharm-71`); grips 1-3-7 / 1-7-3 / 1-7-10 only below L2 (no 9, 13) | yes → removed |
| `k-lh-3` (Solo, L1 · 860) | 9 (the thumb's 9) | material: no `thumb9` grip below L2 | yes → removed |
| `k-brazil-3` (Comping, L2 · 980) | rootless | material: shells + 9 / 13 (taught L2 · 945) below L3 | yes → removed |
| `k-brazil-4` (Comping, L2 · 1020) | rootless, ♭9 | material: shells + 9 / 13; the V into minor as a plain 3-♭7 shell below L4 | yes → removed |
| `k-lh-6` (Solo, L2 · 1040) | ♯11 | material: no ♯11 in the 1-7-10 grip below L5 | yes → removed |
| `k-brazil-5` (Comping, L3 · 1060) | rootless, ♭9 | re-rate to L3 · 1070 (after `voicings-18`); V into minor plain below L4 | yes → removed |
| `k-gospel-5` (Comping, L3 · 1060) | quartal | material: no 4ths stack below L5 (the triad / shell form) **[check the item]** | yes → removed |
| `k-pop-3` (Comping, L3 · 1060) | 11 | data: the chord symbol says sus / add4, so the reader sees `quality:sus` (taught L2). No note changes | yes → removed |
| `k-brazil-6` (Comping, L3 · 1100) | ♭9, ♯11 | material: plain V into minor below L4; no ♯11 below L5 | yes → removed |
| `k-brazil-7` (Comping, L3 · 1140) | 11, quartal | material: 6/9 grips (taught L3 · 1080) instead of the 4ths stack below L5 | no |
| `k-comp-2` (Solo, L3 · 1300) | ♯9 | material: ♮9 / ♮13 below L5 | no |
| `k-tex-36` (Solo, L4 · 1150) | drop 3 | material: drop 2 form below L5 **[check against the LF7 rung order]** | no |
| `k-brazil-8` (Comping, L4 · 1180) | 11, ♯11 | material: no 11 / ♯11 below L5 | no |
| `k-souljazz-4` (Solo, L4 · 1230) | drop 2 | re-rate to L4 · 1340 (after `k-cadlib-42`) | no |

After the fixes `LF8_ALLOW` is empty (all 11 owner-held entries resolved; the `SIXTH` reason no longer exists).

**Restriction mechanism:** one generator option read from the step's level, `maxColour(level)`, in the one chord-symbol transform layer (the variation engine's `colour` axis, `chartDrills.ts` `colourSet`). It removes the colours whose teaching step is above the level. One function serves every generator; no per-step code. The 6th rule of 2026-12-18 (a 6th shown and played as the plain chord until it is taught) is the same function and now never fires on the path (6th at L1), but it stays for an off-path open (a learner opening a later step directly is closed anyway, LH-FOUNDATIONS §7).

### 4.3 Steps not covered by the reader

- **Sus and upper structures:** the Comping reader does not yet report `quality:sus` or `voicing:ust` (it needs the chord symbol on every group, LH-FOUNDATIONS §14.3 build item). At build, LF8 re-runs with both; any new violation is fixed by the §4.2 rule before merge.
- **Comp rhythms:** unchanged by this spec (taught by `k-sharm-66`; Q4).

## 5. Chord colour ↔ scale (soft link)

### 5.1 The rule

- **Sweep HO3:** for every colour in the table, the scale's first step (a Scales or Improvisation step that plays the scale from its own root, or its parent scale from the parent's root where marked) is at the colour's level or lower. The same level is allowed (co-level).
- **Offer:** a session that offers a colour's Harmony step also offers its scale step when the scale is not yet clean in that key (the one offer gate, `canOffer`; an offer, never a lock).
- **Scope:** the rule binds colours (tensions and alterations). Chord tones (the 6th of a 6th chord, the 7th) are not colours; plain maj6 / m6 are linked to their scale as an offer only.
- **Membership is checked, not typed:** HO3 also checks that every chord tone and tension of the colour is in the linked scale (a pitch-set test). That makes each row verifiable by construction.

### 5.2 The table

| Colour | Taught (new) | Scale (source) | First scale step today | Result |
|---|---|---|---|---|
| maj6, maj7, 6/9, maj9 | L1–L3 | Ionian (major) | `scales-1` L0 | ok |
| 9 / 13 on a dominant | L2 | Mixolydian (owner table) | `k-sharm-1` L2 ("major and the modes"); `scales-21` L4 | ok if `k-sharm-1` plays each mode from its own root **[check]**; else `scales-21` → L2 |
| sus (7sus4) | L2 | Mixolydian (Levine ch4 pairs sus with the dominant scale; inferred) | as above | as above |
| m6, m6/9, m13 | L1 (m6), L3 (m6/9) | Dorian (owner table); melodic minor as the tonic-minor alternative (§6) | Dorian: `k-sharm-1` L2, `scales-19` L3; melodic minor: `scales-17` L1 **[check it holds melodic]**, `scales-15` L2 | m6/9 at L3 ok; plain m6 at L1 is a chord tone (offer only) |
| ♭9 / ♭13 into minor | L4 | harmonic minor of the target (its 5th mode, Phrygian dominant) | `scales-5` L2 (parent) | ok |
| ♯9, alt into major | L5 | altered (melodic minor from the ♭9) | `jazz-5` L5 · 1260 | ok (co-level) |
| 13♭9 | L8 (`k-dimcol-5`, `k-sixdim-7`) | half-whole diminished (owner table) | `jazz-5` L5; `harris-26` L6 | ok |
| natural 11 on minor, So What | L5 | Dorian | `scales-19` L3 | ok |
| maj7♯11 | L5 | Lydian | `scales-22` L4 | ok |
| 7♯11 | L5 | Lydian dominant | `jazz-5` L5 · 1260 | ok (co-level) |
| maj7♯5 | L8 (`k-reharm-22`) | Lydian augmented | `k-mmhm-2` L8 | ok |
| m(maj7) | L5 (with the minor ii–V–i forms) | melodic minor | `scales-15` L2 | ok |
| Harris major 6th + diminished (locked hands, moving 6ths) | L4 (`k-sharm-69`, `k-sharm-14`) | major 6th-diminished | `harris-1` **L5** | **move `harris-1` L5 → L4** (rating 1000) |
| Harris minor 6th + diminished | L5 (`harris-10`) | minor 6th-diminished | `harris-25` **L6** | **move `harris-25` L6 → L5** (rating 1020) |
| upper structures | L7 | altered, Lydian dominant, half-whole (by structure) | L5–L6 | ok |

The Improvisation rotation (`rotation.ts`: altered over V → major from T2) plays a scale before its colour is taught. That is allowed (the rule is only "scale not later").

## 6. The minor 6th (R, owner to confirm)

- **When:** m6 enters with maj6 at S1 (`k-sharm-72`, L1): root position, inversions, the 1-♭3-6 shell and the ♭3–6 guide pair. It is the **tonic minor**.
- **Function:** the minor ii–V–i resolves to i m6 (later also i m(maj7)). Into minor the V is ♭9 / ♭13 (owner 2026-12-07), so the full minor ii–V–i starts at S7 (`voicings-4`, L4).
- **The stages:** m6 follows every voicing stage of the others.

| Stage | m6 form | Step |
|---|---|---|
| S1 | root position, inversions, 1-♭3-6 shell | `k-sharm-72` (new) |
| S4 | rootless m6/9: ♭3-5-6-9 / 6-9-♭3-5 | `k-sharm-75` (new) |
| S6 | drop 2 m6 | `k-sharm-16` (drop 2: harmonic and melodic minor) **[check that it holds the m6]** |
| S8 | quartal on the minor tonic (Dorian 4ths) | `voicings-8` |
| Harris | m6 with its diminished (minor 6th-diminished) | `harris-10` (L5), `k-sixdim-6` (L8), `k-sixdim-13` (L8) |

- **The identity:** m6 = m7♭5 a major 6th above. Am6 (A C E F♯) has the pitch classes of F♯m7♭5 (F♯ A C E), and of D9 without its root. Verified by construction; the app already teaches it (`k-sixdim-13`, "m6 = m7♭5 = 9"). It is shown as a link line in `k-sharm-72`'s "Why?" and used in `k-sharm-32` (L8).
- **Scale link:** Dorian (owner table) and melodic minor (both contain 1-♭3-5-6, checked by HO3).
- **Sources:** Harris via Rees, major and minor "in their 6th forms" (secondary, verified); the pitch sets (by construction). The claim that Levine teaches m6 inside the melodic-minor chapter is **inferred** (TOC only) and is not shown to learners.

## 7. Comping vs Harmony (recommendation R)

- **Harmony = what notes.** Every voicing, including the pop / rock RH voicings (triads over a bass, add9, sus2 / sus4 grips), is written on the staff in Harmony first.
- **Comping = how and when.** Patterns and styles: the Charleston, bossa, pop / rock patterns, gospel. Each new Comping pattern is first read from the staff inside Comping, with a voicing already passed in Harmony, then played from symbols. The Comping step's `NEEDS` names the voicing's Harmony step (D2).
- **The style rhythms leave Harmony's own ladder:** Harmony keeps a neutral rhythm ladder (§8.1). Today three Harmony steps end with "then in the Charleston" (`k-sharm-66`, `voicings-18`, `k-cadlib-42`); see Q4.
- **Pop / rock voicings:** **[check at build]** which pop / gospel RH voicings have no written Harmony step; each gap gets one append-only `k-sharm` step at the level of its first Comping user (the LH-FOUNDATIONS H-step rule).

## 8. Measure (owner rule measure-every-item)

### 8.1 Harmony

- **Practice procedure:** the learner plays **written** voicings from the staff (exact notes). The material grows: single chords → ii–V–I major and minor → turnarounds → cycles (the order of the existing step families: `k-sharm` single chords, `voicings` / `k-cadlib` ii–V families, `k-keys` turnarounds, `k-vl-5` the cycle). Voice-led by default (owner 2026-12-07; the A / B alternation). All 12 keys (the key sets `K(L)` of `keySets.ts`).
- **The neutral rhythm ladder, per item:** rubato (untimed, notes only) → whole notes → half notes → four to the bar, then the tempo rises. It is the existing rubato-then-tempo stage of every drill (rubato first, then the tempo ladder), with the chord rate as its rhythm: one rung per value. **No style rhythm in Harmony's ladder.**
- **What is measured (the one scorer, `creditOf`):**
  - exact written notes (a written voicing played differently is wrong; the voicing engine names what was played, VOICING-ENGINE Q3);
  - the voicing struck together: all notes of a chord inside the voicing engine's event window (80 ms, VOICING-ENGINE §6.1; today `RB_CLUSTER_MS`). No new constant;
  - the change on time: the chord's onset inside the existing timing window (`onTimeWindow.ts`).
- **Level inputs:** voicing type (its stage, §1.1), progression complexity (single → ii–V–I → turnaround → cycle), number of keys (the key set of the level), and density = chord changes per second (chords per bar × bpm ÷ 60 ÷ beats per bar). The level of an item is `contentTier` (the step's placement) plus the item tempo tier (`itemTier`), as today; density enters through the tempo target of the rung. Per-level density targets are a **guess** (calibration: the two calibration accounts and the sim, then the resolution gate).
- **Pass:** the frozen rule, unchanged: `PASS_TAKES`, `PASS_DAYS`, `PASS_SHARE` (`ladder.ts`), clean at target in the level's keys, cross-key retention (pass-rule-cross-key), H8 for the level. Tests reference the constants.

### 8.2 Comping

- **Procedure:** first the pattern from the staff with a known voicing (the bridge, LH-FOUNDATIONS M3, Show notes on), then from chord symbols + the type instruction.
- **Measured:** the voicing engine's free-role verdicts (defining tones by quality, VOICING-ENGINE Q5), the pattern's onsets in the timing window, the change on time.
- **Level inputs:** the voicing's stage, the pattern, keys, tempo. **Pass:** the frozen rule.

### 8.3 Solo piano

- **Procedure:** LH role from symbols + instruction, LH alone first, then the RH ladder R0–R4 (LH-FOUNDATIONS §12).
- **Measured / pass:** as LH-FOUNDATIONS and SPEC-SOLO-PIANO (component grades); unchanged.

## 9. Variation

- **The one engine:** `drills/variation.ts` (`pickVariation`, `variationDrill`) with the axis table `drills/variationAxes.ts`. It already rotates the least-used axis per learner, used by the key session and the by-topic rotation. The improvisation rotation (`rotation.ts`) feeds the same session. Engine internals: see VARIATION-AUDIT (the parallel read-only audit). This spec states only the axes the areas need.
- **Harmony axes** (inside the open level only):

| Axis | Values | In the table today |
|---|---|---|
| key / scale | the level's key set; major and minor (m6 too) | key session; `keySets.ts` |
| colour | each extension alone, then combined, limited by `maxColour(level)` (§4.2) | `colour` |
| voicing | the voicing types open by the level (shell, rootless A / B, close, drop 2 / 3, quartal, two-hand) | `voicing` |
| inversion | the inversions of the item | `inversion` |
| hand split | 1+3, 2+2, … (owner 2026-12-08) | `hand-split` |
| progression | grows as progressions open in Harmony (single → ii–V–I → turnarounds → cycles) | `substitution` and the chart kinds **[check: the "progression grows" axis may need a value set; VARIATION-AUDIT]** |

- **Comping:** the same axes + the rhythm pattern (`comp-rhythm`).
- **Solo piano:** the LH role (the Solo sub-area's open patterns).
- **Selection:** variety (no repeat of the last combination, `VARY_GAP`) × weakest or least practised (the engine's least-used rule and the key-mastery weak keys) × open at the learner's level (an axis value above the level is never offered).
- **Learner scope** (one setting on the practice start page; **display change, needs a mockup**): one step; a whole sub-area (vary across its open steps); a whole area (across all its sub-areas' open steps). It maps to the existing by-topic and by-key session scopes **[check against VARIATION-AUDIT]**.
- A variation take stays on its own item and never passes the plain item (variation.ts header); pass rules unchanged.

## 10. Two-hand voicings (already decided, restated for the build)

- No doubled pitch class (owner 2026-12-07 / 12-18), 4–5 notes, the RH completes the LH.
- The owner's examples, each a fixture in HO5: C7 A (LH B♭ E A + RH D G); C7 B (LH E B♭ D + RH G C); C6/9 (LH E A D + RH G C); Cmaj7 quartal (LH B E A + RH D G); Am11 (LH G C E + RH A D).
- Melody doubling by level (owner 2026-12-18): L0–2 free; L3–5 a hint when the LH holds the melody's 3rd / 7th; L6+ graded on structural melody notes only.

## 11. Tests and sweeps (for the build; none in this commit)

| Id | Test | File |
|---|---|---|
| HO1 | Harmony inside itself: each Harmony step sounds only features taught before it or by itself (§2.3) | `tests/harmonyOrder.test.ts` (new) |
| HO2 | Every `HARMONY_TEACHES` tag is sounded by its step as a dedicated step (user threshold); every feature any Harmony step sounds has exactly one tag | same |
| HO3 | Colour ↔ scale: scale level ≤ colour level; pitch-set membership (§5) | same |
| HO4 | The order: the stage teaching steps are in §1.1 order by (level, rating); 6th before the first 7th; rootless after root-position 7ths, sus and 9/13; drop 2 after locked hands and block 7th inversions; ♭9 / ♭13 → minor before ♯9 → major; 11 before ♯11; UST after ♯11 | same |
| HO5 | Two-hand fixtures (§10) accepted by the voicing engine, no doubled pc | `tests/voicing/*` |
| LF8 | Regenerated from the tags; `LF8_ALLOW` empty; staleness check unchanged | `tests/lhFoundations.test.ts` |
| SA | Every new step in `STEP_SUB` (`build`), all 12 keys, rubato stage | `tests/subAreas.test.ts`, the drills key-span test |
| CT | `contentTier` of every moved step equals §3 | `tests/contentTier*.test.ts` |
| VL | New generators pass the voice-leading sweep with no ledger entry | `tests/voiceLeadingSweep.test.ts` |

Agents run only these files, in UTC and local time (CLAUDE.md).

## 12. Impact on the owner's measured level (estimate)

- There are no active users besides the owner (memory no-active-users).
- **A level never falls** (SPEC-PROGRESS-MODEL: rises by H8, never falls). The moves cannot lower a level already shown.
- **What can change for the next level:** a step that moves **up** to a lower level (`k-sharm-43`/`-44` L4 → L2, `k-sharm-49`/`-50` L5 → L4, `k-cadlib-17` L7 → L4, `k-sharm-69` L6 → L4) adds evidence where the owner may already be working. A step that moves **down** (`voicings-18` L2 → L3, `k-sharm-67` L3 → L5, `k-reharm-1` L3 → L7, `jazz-4` L4 → L7, `k-reharm-2` L4 → L5, `voicings-13` L4 → L5) removes its passes from the lower level's count.
- **Estimate:** Building chords and Connecting chords are most likely affected at L2–L4. If the owner's passes at L2 or L3 include `voicings-18` or `k-reharm-1`, that level's H8 count drops by one for the next promotion; nothing shown drops. The DB tool is not in this worktree, so the owner's passes were not read. **[check at build: one read-only query of the owner's clean takes for the 16 moved steps, aggregate only, no ids printed.]**

## 13. Migration

- Ids unchanged: no step, item or level id changes. Stored takes keep their ids.
- The level readers recompute from `contentTier` (progressView, testPlacement, the area levels): no data migration.
- `needs.gen.ts` is regenerated (LF8 staleness check).
- `closedBy` changes for the re-sorted steps: a Comping step whose teaching step moved later may become closed for a learner who has not passed the new teacher. Under the owner's rule (2026-12-18), an earlier clean take of the closed step opens it at once, so the owner loses nothing he has played.
- Restricted items (§4.2) change notes on the same id. Their history stays; the change is shown to the owner first (D7 of LH-FOUNDATIONS).

## 14. Open questions (each with a recommended default)

| # | Question | Default |
|---|---|---|
| Q1 | The approved order puts all altered tensions, including ♭9 / ♭13 into minor, after drop 2 / 3. But V7 into minor defaults to ♭9 ♭13 (owner 2026-12-07), and four existing steps at L4 already sound the minor ii–V–i with them (`k-cadlib-6`, `k-cadlib-17`, `k-cadlib-42`, `voicings-13`). Moving them all would empty L4 of ii–V families; changing their notes breaks "ids unchanged". | **Split:** ♭9 / ♭13 into minor at L4 with the first written minor ii–V–i (`voicings-4`, where it is today); ♯9, alt into major and UST after drop 2 (L5, L7). Levine ch7 → ch8 supports it (rootless, then altering). |
| Q2 | m6 at the 6th stage with maj6 (§6)? | Yes (R). |
| Q3 | Comping vs Harmony split (§7)? | Yes (R). |
| Q4 | The three Harmony steps that end "then in the Charleston" (`k-sharm-66`, `voicings-18`, `k-cadlib-42`): under R the style rhythm belongs to Comping. | Keep them (ids unchanged) as the bridge into Comping; `rhythm:comp` stays taught by `k-sharm-66`. Alternative: credit those items to Comping (needs a per-item sub-area: a second mechanism, not recommended). |
| Q5 | Scale moves `harris-1` L5 → L4 and `harris-25` L6 → L5 (§5.2). | Yes (placement only). |
| Q6 | Learner variation scope setting (§9). | Yes, after a mockup. |

## 15. spec-check checklist (`.claude/skills/spec-check`)

**Step 0, the resolution gate:** no rule, threshold or sim target changes; placement and content order only. `churn.py` is not in this worktree; the pass constants are untouched. Learner delta: order only (no extra takes). Cost: ~1 build agent, 6 new steps + 16 placement rows + 14 restrictions, ~8 test files. Safety net: spaced review and the promotion round, unchanged.

| # | Item | Answer |
|---|---|---|
| 1 | Evidence unit, clean | The item × key take; clean = the frozen `PASS_SHARE` and the per-note verdicts (§8.1) |
| 2 | Pass rule, sessions | Frozen (`PASS_TAKES`, `PASS_DAYS` = sessions ≥ 2 h apart via `COLD_GAP_H`) |
| 3 | Memory vs skill | 12 keys and the variation axes; a variation take never passes the plain item; freshness decay as AREA-MEASURE §1.2 |
| 4 | Take → tier → level | `creditOf` → `axisRankStageA` → `promote()`; no second scorer |
| 5 | Ready → round → level | Unchanged (promotion round, retry wait, decay) |
| 6 | Challenge keeps rising | The variation axes and the density input rise inside the level (§9) |
| 7 | Courses | Piano only. Guitar has its own voicing ladder (`guitar.ts`); the same order is a later spec (listed, not done). Bass, drums, voice, ear: n/a (no voicings); Ear harmonic topics keep their own order (EAR spec) |
| 8 | Modules | Drills (by key, by topic), daily workout (reads `canOffer`), level test (reads `contentTier`), rounds, licks / Encore / pieces / My song / games: n/a (no Harmony steps) |
| 9 | Inputs | MIDI graded; mic: chords are "not measured" on mic as today (no guessed level) |
| 10 | Beginner day 1 | L0 triads unchanged; the first new step (6th chords) appears at L1 |
| 11 | Returner | Levels never fall; closed steps open on an earlier clean take |
| 12 | Strong player | Level test places by `contentTier`; the moved steps are in their new levels |
| 13 | Teacher view | Reads the same levels; no change |
| 14 | Offline / reload | No new state |
| 15 | Gaming | A restricted item cannot be farmed for a higher colour; variation never passes the plain item |
| 16 | Wrongly held back | `voicings-18` at L3 delays rootless by one level for a fast learner; the level test places him above it. Closed Comping steps open on any earlier clean take |
| 17 | Constants | No new numbers except the density targets (**guess**, calibration plan §8.1) and the new ratings (ordering only) |
| 18–19a | Display | The "Needs" line and the 6th → plain chord rule are built; new display only in §9 (scope setting, mockup first). Each new step's brief: Hebrew + English screenshots at 390 / 1280 px at build |
| 20 | No two layers | Deleted: the "first sounds" rule in the NEEDS generator, `FEATURE_STEP` in `needs.ts`, `LF8_ALLOW` entries, the `SIXTH` reason string |
| 21 | Amendments | §16 |
| 22 | Owner principles | only-verified-theory (sources marked; inferred claims not shown), curriculum-flow (HO1, HO4), rubato-then-tempo (§8.1), all-12-keys (§3.1), voice-leading-default (§8.1, VL), pass-rule-freeze (§8.1), measure-every-item (§8), progress-model (§12), one engine (§4.2, §9) |

**Adversarial simulation:** n/a, no rule that moves a level or a tempo changes (placement only).

## 16. Amendments to other specs

- **SPEC-LH-FOUNDATIONS v0.2 §14.2, §14.4:** "the first Harmony step that teaches the feature" becomes "the feature's teaching step (`HARMONY_TEACHES`)"; LF8_ALLOW emptied. The three-area table's "first level" column follows §3.
- **SPEC-VOICING-ENGINE:** `classifyVoicing` names two-hand A / B before `ust` (§2.3); `quality:sus` in the reader.
- **SPECS-INDEX:** this row.

## 17. Self-review

| Round | Hole | Fix |
|---|---|---|
| 1 | The literal owner order (altered after drop 2) cannot be met without changing the notes of four L4 steps. | Q1 with the split default; costs of the literal order stated. |
| 1 | Hand tags could drift from what a step plays. | HO2 checks every tag against the items; one tag per feature. |
| 1 | The colour ↔ scale rule failed on plain m6 (L1) vs Dorian (L2). | Chord tones are not colours (offer only); m6/9 is checked. |
| 1 | `k-sharm-67` (6/9 and 4ths) moved to L5 left the 6/9 grip of `k-brazil-7` (L3) untaught. | New `k-sharm-75` (6/9, L3). |
| 1 | Locked hands on the 6th-diminished scale at L4 sat before its scale (L5). | `harris-1` → L4 (Q5). |
| 2 | `k-reharm-2` reads as UST at L5. | §2.3 [check] with a classifier default. |
| 2 | `k-pop-3`'s "11" is a sus without a chord symbol. | Data fix, no note change. |
| 2 | Moving steps could lower the owner's shown level. | Levels never fall (§12). |

## 18. Build decisions (red-team round 1, 2026-12-17; owner approval 2026-12-18)

A fresh-context red team read v0.1 against the code. Each finding and its fix; this section wins over the tables above where they differ.

| # | Finding | Fix (built) |
|---|---|---|
| R1 | `maxColour(level)` did not exist; `colourSet` only adds a ♯9. | One function, `limitColours` (`src/engine/drills/colourLimit.ts`), runs inside `generate()` on every Comping and Solo item: a colour whose teaching step comes after the item's step (level, then rating) is played as the chord tone it decorates (♭9 / 9 → 1, ♯9 / 11 → 3, ♯11 / ♭13 / 13 → 5, a 6th chord's 6 → 5 = the plain chord), doubles dropped; the chord symbol loses the colours it no longer sounds (a 6th chord before `k-sharm-72` shows and plays as the triad). Ids unchanged. No per-step code; a no-op wherever the order already holds. |
| R1b | Voicing types used early (rootless, quartal, drop 2 / 3) cannot be limited note by note without changing what the step is (`k-brazil-3` is titled "rootless voicings"). | D3's second branch: the step moves after its teacher. `k-brazil-3`, `-4` L2 → L3 · 1066 / 1067, `k-brazil-5` L3 · 1060 → 1070 (after `voicings-18`); `k-souljazz-4` L4 · 1230 → 1340 (after `k-cadlib-42`). After R1 (build, measured): `k-brazil-7` L3 → L5 · 1302 (its 4ths stack, after `voicings-7`); `k-gospel-5` L3 → L5 · 1304 (its RH add-2 grips read as 4ths stacks, after `voicings-7`); `k-tex-36` L4 → L5 · 1265 (its LH shell under the RH line reads as drop 3, after `harris-9`). The last two follow the voicing reader, not the step's title: open for review if the reader is amended (§18 R4). |
| R2 | `k-reharm-2` reads `ust` (it is one: E♭ triad over G7). | `k-reharm-2` → L7 · 1478; two-hand taught by `voicings-9` (L6 · 1376). |
| R3 | The 6th shells 1-3-6 / 1-6-3 read as the 3-note shell (`guideInts`: the 6 stands for the 7). | `voicing:shell` is taught by `k-sharm-72` (L1 · 830); `k-sharm-65` keeps 7th and tenth. |
| R4 | The classifier knows two 6/9 grips: 1-3-6-9 and 3-6-9-5 (major and minor). | `k-sharm-75` plays exactly these (major and minor), so its subject reads as `six-nine`; the 6-9-3-5 and ♭3-5-6-9 forms wait for a classifier amendment (SPEC-VOICING-ENGINE, listed). |
| R5 | The path catalogue sorts by rating alone; the order here is (level, rating). | The order of record is (level, rating): LF8, HO1, HO4, the Drills list (a By topic row's steps: level, then rating, then the family's order; subTree.ts `stepRating`). The rating-only path sort is unchanged and not used for prerequisites. |
| R6 | `symbolsView.ts` `HARMONY_STEPS` was a second teacher table. | Derived from `HARMONY_TEACHES` (no second table). |
| R7 | `k-vl-2` sounds a filled octave only by accident (triads over a bass), never as its subject. | Teacher = `k-sharm-68`, re-rated L6 1445 → 1370 so it precedes its first user `k-harm-2` (L6 · 1378). |
| R8 | One feature had two teachers in §3's column (shell, 7th) and the column held non-features. | §2.2 is the one map (`HARMONY_TEACHES`, `quality:*` / `voicing:*` / `ext:*` / `rhythm:*` only); §3's "Teaches" column is descriptive. |
| R9 | HO2 "dedicated" was undefined. | `voicing:*` and `quality:*`: the user threshold in one item or over the step's items together (per hand). `ext:*` alterations sound once per progression by nature (a ii–V–i holds one V), so an `ext:*` tag needs the feature in at least one item. `rhythm:comp`: twice. |
| R10 | NEEDS' `pattern:*` rows. | Unchanged (the LH-alone steps, LF1). Only the Harmony feature rows come from the tags. |
| R11 | Ratings live in several tables. | Each moved step's rating is set in the table that owns it (no shadow entry); `TIER_OVERRIDE` holds the levels; CT asserts both. |
| R12 | `k-pop-3`'s "11" is the next chord anticipated on the "and" of 4 (G B D over the C symbol). | The reader reads a group struck in the last half beat before a change, that fits the next chord, under the next chord (anticipation). No note change. |
| R13 | §5.2 scale levels were partly stated by rating. | HO3 reads `contentTier` for every scale step; the table's "first scale step" column is informative. |
| R14 | New steps need Hebrew titles. | Each new step has an English and a Hebrew title (רמה is not used in titles). |
| R15 | Step 0 numbers. | `churn.py 7`: verdict "diminishing returns" on the re-opened pass rules; this spec changes no rule, threshold or sim target (placement and content only), so the gate does not stop it. Learner delta: order only, 0 extra takes on the path for a learner who follows it; 6 new steps ≈ 6 × the usual step (a few sessions each). Cost: 1 build agent, ~3 h, ~6 test files. Safety net: spaced review and the promotion round. |
| R16 | A returner or a placed learner meets new teachers as closed prerequisites. | Unchanged rule: a Comping / Solo step is open after an earlier clean take of it; a level-test placement above a level closes that level (`levelDone`), which meets the edge. |
| R17 | Build: two grips of §3.1 exceed one hand's 10th in some keys. | `k-sharm-73` plays the second sus shell as 4-♭7-1 (not 1-♭7-4, an 11th); `k-sharm-77`'s V7♯11 RH is ♭7-3-13 (not 3-♭7-13). Same chord tones. |
| R18 | Build: soft edges (§5, the coordinator's note 2026-12-17). | `PrereqEdge.strength` (`hard` or `soft`); NEEDS rows carry it; a soft edge is shown and kept in the graph but never filters (`canOffer`, `closedWith`). Ranking offers by soft edges is not built here. |


## Owner decision 2026-12-17 (late): voicing routes (source: Peter Martin / Open Studio practice routines, theory checked)

Routes are a variation axis `route`; the start voicing is a second axis `start`. Time: rubato first, then straight notes at a rising tempo, with the chord changing on the beat.

| Route | Voicing rule | Measure | Sub-area |
|---|---|---|---|
| chromatic up / down | same type (A–A or B–B), parallel | finding the shape from every root | Harmony: knowing voicings |
| cycle of fourths / fifths, one type | A only or B only (jumps allowed) | finding the shape from every root | Harmony: knowing voicings |
| through a key, stepwise | same type, parallel; qualities change (maj7 / m7 / 7 / m7♭5 on vii) | the right shape for each quality | Harmony: knowing voicings |
| cycle of fourths, alternating | A↔B, minimal motion; two passes (`start` A and `start` B) | smooth motion | Voice leading |
| diatonic cycle through a key (I–IV–vii–iii–vi–ii–V–I) | A↔B alternating; two passes | smooth motion in a key | Voice leading |
| secondary dominants / secondary ii–Vs through a key | A↔B alternating; two passes | progressions in a key | Progressions (depends on Harmony) |

Theory notes:
- A/B alternation comes from root motion by a fourth or fifth.
- Stepwise and chromatic motion keep the type (planing).
- `KeyOrder` (key order between takes) stays as it is; `route` is the order of roots inside one take.

## Owner decision 2026-12-18 (by-key rungs)
- A step's by-key rung is **derived from its path level** (`contentTier`), never kept in a separate table. The moved steps (`k-sharm-43`/`-44`, `-49`/`-50`, `k-cadlib-17`, `harris-1`) open in the key session at their new levels; the new steps `k-sharm-72`–`-77` get rungs at their levels. Pass rules unchanged.
- Standing rule (owner): every placement elsewhere is derived from one source; no parallel table may hold the same fact.
