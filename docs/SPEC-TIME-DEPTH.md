# SPEC — Time in depth: Pulse, Subdivision and Odd meters, and the time axes swing, click, place and slow (v1, 2026-12-14)

Doc status: canonical — v1, owner-approved 2026-12-14 with all 4 defaults of §14 (spec-check run, §12–§12a); group C of SPEC-PIANO-DEPTH: the three keys Time sub-areas and the four time axes, written to the 10-point template. Skills are sourced and tagged (ABRSM / Trinity / RCM sight-reading and aural, Dalcroze, Gordon, Repp, van Vugt et al., Repp-London-Keller). It fills every empty level cell with verified, non-composed drill steps, gives an in-level ladder per level, keeps today's frozen windows (new measures are logged in shadow and named in feedback only), and has a full pairwise table against every piano axis and sub-area. Spec-check round 1 and the red team are applied; docs only; 4 owner questions (2026-12-14)

Docs only. This spec changes no app code.

**Why (owner, 2026-12-14).** `AUDIT-AXIS-DEPTH-2026-12-14.md` §2 found two gaps:
- **Pulse** has drill steps at only 2 of 9 levels (KNOWN_EMPTY `pulse@0, 1, 3, 4, 5, 6, 7`).
- **Subdivision** has 4 of its 7 gating levels empty (`subdivision@3, 5, 7, 8`), and no order inside a level.

The coordinator then folded this spec into SPEC-PIANO-DEPTH as **group C**, with two additions:
- add **Odd meters**, and cover the time axes **swing, click, place, slow** in full;
- give a **pairwise compatibility table** against every other piano axis and sub-area.

The model is SPEC-PEDAL v1.

**Legend.**
- [V] verified: read this session (2026-12-14) on the web, or in a repo doc, or measured by existing code (file:line). "[V sec]" means the claim was read on a source that reports the named body, not on that body's own page.
- [A] owner decision. [I] app choice with no published source. [U] unverified: never a basis, never offered.
- **guess** marks a number that has a calibration plan (§T10.4).

**Reads with:**
- SPEC-LEVELS-BY-COMBINATION v1 (LBC): §2 (the three components), §3 R4 (the slow condition), §4.5–§4.7 (the Time rows);
- SPEC-VARIATIONS v2 (VAR): §2.8, §3.3, §7;
- SPEC-VARIATION-LOAD v1 (VL): §3.2, §9;
- SPEC-VARIATION-STEPS v1 (VS): §2 (step-down), §10 (time feel);
- SPEC-AREA-MEASURE v1.3 (AM): §3.2, §3.6;
- CALIBRATION-PIANO-GRADES (CAL): §3.9–§3.11;
- RESEARCH-SLOW-TEMPO-2026-12-14 (RST);
- SPEC-PEDAL v1, the model.

**Template (SPEC-PIANO-DEPTH v0).** §1–§10 are the template's points 1–10 in order. Each section covers Pulse, Subdivision and Odd meters, with a sub-table per sub-area where they differ (§2.1–§2.3, §3.3).

---

## תקציר בעברית

- שלושה תתי־תחומים של זמן בקלידים: <bdi>Pulse</bdi>, <bdi>Subdivision</bdi>, <bdi>Odd meters</bdi>. לכל אחד יש טבלת רמות 0–8 ומעבר לה, וכל תא ריק מתמלא בתרגיל מאומת, בלי מוזיקה שהלחנו.
- בתוך כל רמה יש סולם צעדים קבוע: בלי טמפו ← קליק בכל פעמה ← קליק דליל ← טמפו איטי ← טמפו היעד ← ציר נוסף.
- חלונות המעבר של היום נשארים (הם קפואים). מדדים חדשים: סחיפה בתיבות בלי קליק, אחידות של שמיניות ושש־עשריות, טריולות מול זוגות, ואורך הקבוצות במשקל אי־זוגי. הם נרשמים ברקע, ומופיעים רק במשוב.
- כל שורת משוב אומרת מה נמדד, מה היעד ומה הצעד הבא.
- טבלה מלאה: אילו צירים משתלבים עם הצירים ותתי־התחומים האחרים, ואילו לא.
- 4 שאלות לבעלים, לכל אחת ברירת מחדל.

---

## 0. Summary

1. **Range (§1).** Three keys sub-areas:
   - Pulse: first level L0, own axes `click`, `place` and `slow`;
   - Subdivision: first level L2, own axes `swing` and the rhythm of the material;
   - Odd meters: first level L6.

   Four time axes (VAR §2.8, VL §9). MIDI and mic both measure onsets. `place` is MIDI-only.
2. **Levels (§2).** LBC §4.5–§4.7 are kept and made concrete. The changes are listed in §2.4.
3. **Content (§3, §8).** 14 new drill steps, 13 new options and 1 re-tier fill every empty cell:
   - `pulse@0, 1, 3, 4, 5, 6, 7`;
   - `subdivision@3, 5, 7, 8`;
   - plus the odd-meter 5/8 cell.

   Generators use only technical material: repeated notes, five-finger figures, scales, arpeggios, and the chord progressions the generators already have. Rhythms come from a **closed list of notated cells**, each taken from a board requirement. The tap-along steps use **public-domain library pieces** that the app plays. Nothing is composed.
4. **Ladder (§3.1).** In every level: untimed → click every beat → the level's sparse click → slow floor → fast target → + k_req axes. Each rung has an exit rule.
5. **Measurement (§5).** The verdict stays today's: `verdictOf` and `tierTiming` (shares of the beat), the 12 ms MIDI floor for unevenness, the drift check at ≥ 4 %, `swingBand`, and `SLOW_SD_SHARE`. Seven measures are new. Each one is logged in shadow and named in feedback, and none moves a verdict:
   - drift over click-free bars;
   - the evenness of 8ths and 16ths in ms;
   - the triplet-against-duplet placement;
   - the length of the groups in an odd meter;
   - re-entry after a rest or pause;
   - following a written rit.;
   - mean asynchrony.
6. **Feedback (§5.4).** One line per miss. Each line gives the measured value, the target and the next step, in English and Hebrew.
7. **Pairwise table (§4).** Every time axis and Time sub-area against every piano axis and sub-area, with load costs where they are known.
8. **Pieces (§6), modules (§7), sources (§9), tests and sims (§10).**

**Resolution gate (spec-check step 0).** `churn.py 7` (run 2026-12-14) reports DIMINISHING RETURNS on the rules re-opened this week (RECORD_MIN, RECORD_SHARE, the daGolden re-records). This spec touches none of them. No pass rule moves:
- `itemPass`, RECORD_MIN, RECORD_SHARE, `verdictOf`, the AM §3.2 timing table, `IOI_FLOOR_MS`, the drift threshold of 0.04, `swingBand`, `THIN_EVERY` and R4 all stay frozen (memory `pass-rule-freeze`).
- What is built changes only the following:
  - the content tier of 1 existing step option (§3.6), which follows the board grade;
  - the new steps;
  - feedback lines;
  - the shadow log.
- **Learner-facing delta:** a learner at any level now finds Time drill steps at that level. Today Pulse offers drill steps only at L2 and L8. Every time miss names its ms and the next step.
- **Cost:** ≈ 23 agent-hours and 10 test files (§11).

---

## 1. Range

### 1.1 What each sub-area owns

| Sub-area | Owns | Does not own |
|---|---|---|
| **Pulse** (`pulse`, first L0) | a steady beat: the onset error against the beat, drift, keeping the beat through rests, pauses and sparse or absent clicks, following a written tempo change, and steadiness at slow tempi | the rhythm inside the beat (Subdivision); placement as a style (it is credited here but measured by VS §10) |
| **Subdivision** (`subdivision`, first L2) | evenly divided beats (8ths, 16ths, triplets), dotted and syncopated cells, ties, compound meters (6/8, 9/8, 12/8), duplets against triplets, hemiola, cross-rhythm between the hands (3:2, 4:3), the swing ratio | groupings of unequal beats (Odd meters) |
| **Odd meters** (`oddmeter`, first L6) | additive meters (5/8, 5/4, 7/8, 7/4, aksak 9/8 such as 2+2+2+3) and changing meters | compound 9/8 = 3+3+3, which is Subdivision at L6 (§2.2) |

### 1.2 Inputs and courses

- **MIDI and mic** both measure onsets. Every Time measure works on mic, with the mic floors (28 ms onset SD, 25 ms unevenness floor; analyze.ts:565, 1072). The only exception is `place`, which is MIDI-only (VS §10).
- **Courses.** This spec covers keys.
  - Guitar Time, bass Time & groove and drums Grooves share the **same measures**: one engine (memory `unified-engines`).
  - Their level rows stay in LBC §5.
  - The new measures in §5 are written once in the shared timing module, never once per instrument (§5.3).
- **Ear course.** The Ear rhythm area (earTier.ts:110–134: `basics-beat`, `rhythm-echo`, `tempo-react`, `swing-ratio`) stays standalone (memory `ear-overlap-decisions`, model A). It never credits keys Time, and keys Time never credits it.

### 1.3 The code today (redesign-v2 at cb860d36f)

| What | Where | Note |
|---|---|---|
| Timing verdict | `verdictOf`, analyze.ts:124; limits analyze.ts:1063–1078; `tierTiming` tierBounds.ts:57 | onset SD and IOI CV as shares of the IOI, by tier: T0–1 12 % / 15 %, T2–3 9 % / 11 %, T4–5 7 % / 8 %, T6–8 5.5 % / 6 %. SD capped at 45 ms; floors 12 ms (MIDI) and 28 ms (mic). Unevenness (IOI SD) never asked below 12 ms (MIDI) or 25 ms (mic) (`IOI_FLOOR_MS`, analyze.ts:565). The SD is never tighter than 4 % of an interval of 1 s or more (`SLOW_SD_SHARE`, analyze.ts:567) |
| Drift | `tempoDrift`, touch.ts:576; check at touch.ts:1127 | compares the tempo of the first and last thirds, over the whole take; fails at ≥ 4 %; lines `rushed` / `dragged` (measureText.ts:98) |
| Drift over silent bars | bass `barDrift`, bassAnalyze.ts:195 (20 ms a bar, bass.ts:739); drums `gapMean`, drumAnalyze.ts:277 (`gapMs` 20) | **piano has none** (memory `sparse-click-proposal`: "not built yet") |
| Swing | `swingBand`, touch.ts:589; `measureSwing`, touch.ts:599; check at touch.ts:1146 | band ± 0.05 when a ratio is given; uneven when SD > 0.06 |
| Click thinning | `ThinClick`, coach.ts:233; `THIN_EVERY` = 3; `thinnable`, coach.ts:241; `clickPlan`, timeline.ts:382 | `all, 13, 24, one, gap`; jazz order `24` before `13`. `bar2` and `bar4` (LBC §4.5) are spec only |
| Place | VS §10 (spec); drums pocket drumAnalyze.ts:91 | **no piano measure built**; VS §10 keeps it in shadow, crediting nothing |
| Slow | VL §9 and LBC R4 (spec) | not built: no slow record and no reaction-tap check |
| Evenness | analyze.ts:835 | a per-note glitch flag (an IOI ratio > 1.15); the evenness verdict itself is the IOI CV above |
| Tempo maps | `withBarPlan`, timeline.ts; `kr-mod` with `tempoRatio` (keysRhythm.ts) | the click follows a written tempo change |
| Content | `k-rhythm` levels 1–7 (keysRhythm.ts:211); `k-odd` 1–7 (oddJazz.ts:147); `k-vocab-1` (tier 2) and `k-vocab-10` (tier 8) for Pulse (vocabDrills.ts:146, 155) | tiers: `k-rhythm-1` r2 (option 1, triplets → 5); `-2` r4; `-3` → 6; `-4` → 6 (odd); `-5` r4; `-6` and `-7` → beyond L8 (contentTier.ts:121–122, 204). `k-odd-3/4` → 6; `-1/2/5/6` → 7; `-7` → 8 (contentTier.ts:123) |
| Empty cells | subAreaLevels.ts:46 | `pulse@0, 1, 3, 4, 5, 6, 7`; `subdivision@3, 5, 7, 8` |

**Four mismatches.**
- **M1.** `k-rhythm-1` option 2 (16ths over the beat) is tier 2, but the boards first ask for semiquavers in **ABRSM sight-reading G3** (LBC §1, A3-S) [V]. It moves to L3 (§3.6).
- **M2.** LBC §4.5 makes `place` Pulse's L4 grade, but VS §10 keeps `place` in shadow, crediting nothing. As written, no take could meet Pulse L4. §2.1 adds a sourced alternative, and Q1 asks.
- **M3.** The drift check covers the whole take, so a player who drifts in the click-free bars and is pulled back by the click passes. §5.3 adds bar drift over click-free bars (shadow).
- **M4.** The memory `timing-cue-always` (owner 2026-12-09) asks for a one-line notice before any non-full click. The notice exists (`clickNotice`, `clickIsFull`, `activityClick` in timeline.ts; DrillTake `data-click-notice`). This spec reuses it on every sparse-click rung (§3.1), and TD9 sweeps that path over every activity kind.

---

## 2. Level tables L0–L8 + beyond

The columns are LBC §4's:
- **(a)** the own grade, what is new (cumulative);
- **(b)** k_req, the other axes in the same take;
- **(c)** fast / **slow**: F(L) in notes a second on single-line material, or ×r(L) on textured material; the slow floor S(L) where R4 requires it.

Anchors cite LBC §1 cells (`A3-S` = ABRSM G3 sight-reading) or the sources in §9.

### 2.1 Pulse (first L0; own axes `click`, `place`, `slow`)

| L | (a) new grade | (b) | (c) fast / slow | Anchors |
|---|---|---|---|---|
| 0 | the beat with every beat clicked, 4 bars, then 8; strong beat felt in 2 or 3 time | 0 | 1.8 / — | ABRSM aural G1–3 Test A, clap the pulse, stressing the strong beat (2 or 3 time; 2, 3 or 4 at G3) [V sec]; Trinity aural G1, clap the pulse on the third hearing [V sec]; Dalcroze, stepping or clapping the beat [V]; Gordon macrobeats [V] |
| 1 | 8 bars, both hands, no drift; 2, 3 or 4 time | 0 | 2.0 / — | ABRSM G3 Test A, 2, 3 or 4 time [V sec]; A1-S 3/4 [V] |
| 2 | **rests counted**: re-entry on time after a 1–2 beat rest; swung 8ths with the click on 2 and 4 (`k-vocab-1`, jazz) | 0 | 2.2 / — | A2-S and Trinity T2-S (rests are in every reading test; Gordon puts rests after divisions in the order he teaches [V]); ABRSM Jazz G1–2, clap on a set beat (CAL §3.9) [V-repo] |
| 3 | click on 2 & 4 (1 & 3 in straight styles); the slow record at ♩60 | 0 | 2.67 / **♩60** | [A] sparse-click ladder (memory `sparse-click-proposal`); RST |
| 4 | **a pause (fermata), then a tempo**: the beat resumes at the take's tempo; `place` ahead / behind once VS §10 credits it (Q1) | 1 | 3.33 / **♩50** | A4-S pause [V]; VS §10.1 [A] |
| 5 | click on 1 only; **slowing at the end** (a written rit. over the last 2 bars, which the click follows) | 1 | 3.67 / **♩50** | [A] 1-only at T5; A5-S slowing at the end [V] |
| 6 | the slow record at ♩40 with every beat clicked, then `24` at ♩40; the `gap` click (`withThin`'s one bar on, one bar silent, coach.ts:250) at ♩72 or faster | 1 | 4.0 / **♩40** | RST; London, 1.5 s felt-beat limit [V-repo RST]; ABRSM aural G6 Test D: say whether the speed changed [V sec] |
| 7 | click every 2 bars (`bar2`); **tempo changes inside a passage** (rit. … a tempo, accel.), which the click follows | 1 | 4.33 / **♩40** (ballads ♩36) | [A] every 2 bars at T7; A7-S tempo changes [V] |
| 8 | click every 4 bars (`bar4`); `k-vocab-10` (the click on 2 & 4, the gap, the "and") | 2 | 4.67 / **♩40** (ballads ♩36) | [A] every 4 bars at T8; A8-S accel. [V] |
| 8+ | beyond-L8 records (LBC §13a): a one-bar count-in, then no click for 8 bars (the visual now-cue stays, memory `timing-cue-always`) | 2 | — | [I]; the synchronisation-continuation design of tapping research (Repp 2005) [V-repo RST] |

**Hard limits (VL §9.5, kept).**
- No `one` or `gap` at ♩40 or slower.
- **On slow takes (U4)** never more than 3 s between clicks, so `24` only at ♩40 or faster (never at the ballad ♩36).
- Sparse-click takes (U3) run at the comfort tempo or faster, and the owner's ladder sets their gaps (`gap`, `bar2`, `bar4` [A]); the 3 s limit does not apply there (VL §9.5 scopes it to slow takes).
- The slow record and the sparse-click record are separate takes.

### 2.2 Subdivision (first L2; own axes `swing` and the rhythm of the material)

| L | (a) new grade | (b) | (c) fast / slow | Anchors |
|---|---|---|---|---|
| 0–1 | not a gate; `triplet` swing as practice at L1 | — | — | `first` 2 |
| 2 | even 8ths over the beat; dotted crotchet + quaver; ties across the beat and the bar; `triplet` swing counts | 0 | 2.2 / — | A2-S ties [V]; CAL §3.10 dotted rhythms at G2 [V-repo] |
| 3 | **16ths** (four even, and the cells 8th + two 16ths, two 16ths + 8th); **3/8**; `light` swing | 0 | 2.67 / — | A3-S semiquavers, 3/8 [V]; `light` [I] (VAR) |
| 4 | **6/8** with an anacrusis (dotted-crotchet beat, 8ths even); 3:2 and 4:3 between the hands; displacement; the slow record shows 8ths | 1 | 3.33 / **♩50 with 8ths** | A4-S 6/8, anacrusis [V]; Trinity aural G4 names 6/8 [V sec]; RST subdivision; CAL §3.10 (`k-rhythm-2`, `-5` at L4) |
| 5 | **syncopation** (8th–quarter–8th; a note tied across the beat); **dotted 8th + 16th**; **triplets**; `heavy` swing (slow material) | 1 | 3.67 / **♩50** | A5-S syncopation; T5-S dotted quaver + semiquaver [V]; CAL triplets → L5 |
| 6 | **triplets and duplets in turn** in one hand (switch every beat, then every bar); hemiola; **compound 9/8 (3+3+3)** | 1 | 4.0 / **♩40** | A6-S triplets, 9/8 [V] (ABRSM breaks ties with Trinity's G7, memory `canon-piano-decisions`); Dalcroze quick reaction: step quarters, switch to 8ths on a signal [V]; CAL hemiola → L6 |
| 7 | rit. and a tempo **with 16ths kept even** through the change | 1 | 4.33 / **♩40** | A7-S tempo changes [V] |
| 8 | **duplets in 6/8 and triplets in 2/4, mixed**; **12/8**; **2/2** | 2 | 4.67 / **♩36–40** | T8-S duplets, triplets, 2/2 [V]; A8-S 12/8 [V] |
| 8+ | 5:4, 5:3, 7:4 (`k-rhythm-6`); metric modulation (`k-rhythm-7`) | 2 | — | CAL: no board at any grade (diploma) [V-repo] |

### 2.3 Odd meters (first L6)

| L | (a) new grade | (b) | (c) fast / slow | Anchors |
|---|---|---|---|---|
| 0–5 | not a gate (practice) | — | — | `first` 6 (CAL §8.5) |
| 6 | 5/4 (3+2), **5/8 (3+2 and 2+3)**; aksak 9/8 (2+2+2+3) | 1 | 4.0 / — | A6-S 5/8, 5/4 [V]; the aksak grouping of 9/8 is [I] (the board names 9/8, not its grouping; kept from `k-odd-3/4`'s calibration) |
| 7 | 7/8 (2+2+3, 3+2+2), 7/4 | 1 | 4.33 / — | A7-S 7/8, 7/4 [V] |
| 8 | changing meters with a constant 8th (5/8 ↔ 6/8 ↔ 7/8); the 9/8 cycle (`k-odd-7`) | 2 | 4.67 / — | T8-S changing time [V] |
| 8+ | 11/8, 13/8 [I]; practice credit only | 2 | — | [I] |

- **No slow floor.** That is LBC §4.7, kept [I].
- Odd meters refuse click thinning and `swing` (`thinnable`, coach.ts:241). Their k_req partners are therefore Touch axes. On the mic no partner fits, so R3 is waived (LBC §4.7).

### 2.4 Monotonicity and the changes from LBC

**Monotone** (LBC §2.5). Each row asks for at least the row below:
- denser or sparser click, more beat types, more cells;
- k_req and F are non-decreasing;
- S is non-increasing.

The tap-along steps (§3.2) exist at L0–1 only. Test TD1 pins this.

**Differences from LBC §4.5–§4.7** (listed per CLAUDE.md; applied to LBC in this commit, marked "SPEC-TIME-DEPTH"):

| LBC row | Change | Why |
|---|---|---|
| Pulse L2 | adds rests counted | sourced and gives L2 classical content (today only the jazz `k-vocab-1`) |
| Pulse L4 | adds a pause then a tempo, beside `place` | M2 deadlock; A4-S pause |
| Pulse L5 | adds slowing at the end | A5-S |
| Pulse L6 | adds `gap` at ♩72 or faster | VL §9.5 keeps `gap` away from slow tempi; L6 had no new grade of its own |
| Pulse L7 | adds tempo changes inside a passage | A7-S |
| Subdivision L3 | names the 16th cells | M1 re-tier |
| Subdivision L6 | adds triplets and duplets in turn | A6-S; Dalcroze |
| Subdivision L6 | adds compound 9/8 | A6-S 9/8 (ABRSM breaks the tie) |
| Subdivision L8 | moves changing time to Odd meters L8 (one owner) | "changing time" is listed twice today |
| Odd meters L6 | adds 5/8 | A6-S |
| all three | adds beyond-L8 rows | LBC §13a |

---

## 3. The ladder inside each level

### 3.1 The six rungs (every Time item, every level)

| Rung | What | Exit | Skipped when |
|---|---|---|---|
| **U1 untimed** | the notes with no click (memory `rubato-then-tempo`) | one take with the notes right | tap-along steps (no notes to learn); a strong player's first timed take is clean (the heart-of-the-app rule) |
| **U2 click every beat** | count-in + a click on every beat + the visual now-cue (memory `timing-cue-always`), from the item's start tempo; the one tempo engine climbs | clean at the **comfort tempo** = max(start, 0.85 × target) | — |
| **U3 the level's sparse click** | the level's click value (Pulse: `24` at L3, `one` at L5, `gap` at L6, `bar2` at L7, `bar4` at L8). Other sub-areas: the item's earned value. The existing notice before the take (`clickNotice`, timeline.ts, shown by DrillTake's `data-click-notice`) is reused, with no second copy. Thinning holds the tempo for one take (memory `sparse-click-proposal`) | `THIN_EVERY` = 3 clean takes (frozen) | L0–2, except items whose grade is a built-in sparse click (`k-vocab-1`); `thinnable` false (odd meters, 3/4, 3/8, 6/8, 9/8, 12/8, 2/2, tempo maps): there U3 is skipped, the item's full click stays its grade, and Pulse's sparse-click record comes from 4/4 material (LBC R3's mic and input waivers apply unchanged) |
| **U4 slow floor** | the `slow` value S(L), first with every beat clicked, then with `24` at that interval: one hard thing at a time (VL §9.5) | the slow record mastered (clean in 2 sessions, VL §9.2) | below LBC R4 (Pulse below L3, Subdivision below L4; elsewhere practice); odd meters |
| **U5 fast target** | the tempo engine climbs from the comfort tempo to F(L) or ×r(L) **with the level's click** | the item's frozen pass | — |
| **U6 + k_req axes** | the level's combination on the mastered base (VL §5), from `COMBO_START` | mastered in 2 sessions (R3 of LBC) | L0–3 (k_req 0) |

- **Names.** The rungs are U1–U6, so they never collide with LBC's rules R1–R8.
- **Order.** U2 → U3 → U4 → U5 → U6. U4 runs as its own separate item (`:x-slow-<bpm>`, VL §9.6), so it can be offered between U3 and U5 without touching the fast record.
- **A miss.** The rung's own step back:
  - U3: one click level back (frozen);
  - U4: one grid step faster;
  - U5: the frozen drop;
  - U6: the VS §2.3 step-down, which removes one axis.

### 3.1a The count-in and the click of every timed take (owner 2026-12-18; the one time engine, `drills/timeline.ts`)

Raised by the owner on the piece coach (Hanon, *The Virtuoso Pianist*, No. 6: 2/4, sixteenths, started at ♩40). Two findings, both in the ONE engine that pieces, drills (by key and by topic), the workout, the level test, the games and voice all take their count-in and click from. This section replaces the 2026-12-05 rule "two bars when a counted beat is slower than 1 s, else one" (`SLOW_BEAT_S`, removed).

1. **The count-in is a fixed number of whole bars.** It is the same on every take of an item and on every retake after a miss.
   - **Rule.** `bars = max(1, ceil(4 / counted beats a bar))` (`COUNT_IN_MIN_BEATS` = 4). The counted beats of a bar are the clicks it gets: the meter's beats, or the groups of an odd or compound meter.
   - **Table.** 4/4: 1 bar. 3/4: 2 bars. 2/4: 2 bars. 6/8: 2 bars (its two dotted-quarter beats). 9/8: 2 bars. 12/8: 1 bar. 5/4: 1 bar. 7/8 as 2+2+3: 2 bars.
   - **Never the tempo.** The old rule read the tempo, so a coach that climbed or dropped across ♩60 changed the count-in between takes (Hanon at ♩58: two bars; at ♩60: one). The rule now reads the meter only (`countInBarsFor(perBar)`, `countInBeats(perBar)`; there is no tempo argument).
   - **A pickup.** The same whole bars, then the bar's own beats before the pickup, so the pickup sounds on the beat it is written on (3/4 with a one-beat pickup: two bars and two beats). The total is the same on every take of the item.
   - **The device setting** (Settings → Sound, and the take's quick toggle) stays: *Automatic* is the rule above; 1 or 2 bars is the player's own fixed choice and wins over the meter. It is a device constant, so it is identical on every take too.
   - A `NO_COUNT_IN` activity (a call-and-response whose prompt is the cue, tempo from memory, a backing whose caller counted in) is unchanged.
2. **A slow beat also sounds its subdivision.** When a counted beat is longer than `SUBDIVIDE_BEAT_S` = 1 s (♩ under 60), the count-in and the take's click also sound a soft click halfway between the beats (in thirds in a compound beat: 6/8, 9/8, 12/8). It is quieter than the beat (the `sub` percussion kind; under a sung take the pitchless tick, also blanked on the microphone). The visual now-cue is unchanged. Reason: the inner clock cannot hold the gap between two quarter-note clicks that far apart, least of all under sixteenths.
   - **One rule, one place.** `clickPlan` plans its own (`ClickPlan.sub`: drills, pieces, the workout, the level test); every other timeline goes through `subdivisionOf` in `piano.playTimeline` (the games, rhythm reading, sung takes); the backings and the improv screens use `countInEvents` and `takeClickEvents`.
   - **Exempt: the inner-clock items.** An item whose purpose is the inner clock gets no subdivision, in the count-in or the take (`innerClockItem`; its count-in length still follows point 1): any click mode that is not the full click (`13`, `24`, `one`, `gap`, `fade`, `and`), the `slow` and `click` axes of the variation engine, a rhythm item with a sparse click pattern or a silent stretch (`silentAfterBars`), the Inner clock game (`clockPlan`).
   - With the band playing, the take's click stops (the drummer keeps time), so only the count-in is split.
3. **Tests.** `tests/countInFixed.test.ts`: the Hanon 6 count-in across the whole metronome ladder and its retakes; the count-in by meter and with a pickup; the subdivision below and above the threshold, thirds, exemptions and the sink's one rule. `tests/clickNoticeSweep.test.ts` sweeps every activity kind for the length rule.

### 3.2 The dimensions a Time step moves

| Dim | Easier → harder | Why it is harder |
|---|---|---|
| **C click** | every beat → 1 & 3 / 2 & 4 → 1 only → every 2 bars → every 4 bars | the inner clock carries more of the time (RST: Miller 2009 [V-repo]) |
| **B bars** | 4 → 8 → 16 | drift has time to grow (continuation tapping drifts toward the player's own tempo [V sec, PMC9705557]) |
| **E events** | none → rests → pauses → written tempo changes | re-entry and re-tempo without a steady stream of notes |
| **S slow** | ♩72 → 60 → 50 → 40 → 36 | variability grows with the interval; past 1.8 s the player can only react (Repp 2005 [V-repo RST]) |
| **R rhythm cell** | even 8ths → dotted → 16ths → syncopation → triplets → triplets and duplets in turn → mixed tuplets | Gordon orders the cells by how hard they are to hear inwardly [V]; uneven ratios drift toward simpler ones (Repp, London & Keller 2005 [V]) |
| **M material** | one key → five-finger → scale HS → scale HT → chord progression (two hands) | more to coordinate per beat |
| **G grouping** (Odd meters) | one grouping held → two groupings → changing meters | the long group must stay long |

### 3.3 The ladder per level (step ids are proposals; ✓ = exists; a new step is a new `k-rhythm` level, so the family stays one container)

**Material rule.**
- **Generated material** is technical only: repeated notes, five-finger figures, scales, arpeggios, and the existing chord-progression generators (`PEDAL_PROGS`, `POP_PROGS`).
- **Rhythm** is drawn from the closed cell list of §3.4. Every cell is a notation named by a board requirement.
- **No generated melody.** No composed music (memory `no-claude-composed-music`).
- **Tap-along steps** play a public-domain library piece (memory `us-copyright-law`). The learner taps the beat on one key. The beat grid is the score's own.
  - **Input:** a MIDI key, or the on-screen tap the Ear rhythm echo already uses (rhythmEcho.ts). **Never the mic**, which would hear the playback and the taps together.
  - **Latency:** the screen tap uses the stored touch latency of the route. Only relative measures (SD, drift) grade a tap take.
  - **The strong beat** is asked for ("beat 1 a little stronger") but not measured. Accents are ✗ on Time items (§4.3), and the line never claims it.

#### Pulse

| L | Step | C | B | E | M | Id (tier) |
|---|---|---|---|---|---|---|
| 0 | P0.1 tap the beat on one key along a library piece in 2 or 3 time (beat 1 a little stronger is asked, not measured) | every | 4 → 8 | — | one key + a PD piece | `k-rhythm-8` new (0) |
| 0 | P0.2 quarters on a five-finger figure, each hand | every | 4 → 8 | — | five-finger | `k-rhythm-9` new (0) |
| 1 | P1.1 tap the beat along a piece in 2, 3 or 4 time | every | 8 | — | PD piece | `k-rhythm-8` option 1 (1) |
| 1 | P1.2 quarters and halves, one-octave scale, hands together | every | 8 | — | scale HT | `k-rhythm-10` new (1) |
| 2 | P2.1 a scale line with 1–2 beat rests; re-enter on the beat | every | 8 | rests | scale | `k-rhythm-11` new (2) |
| 2 | P2.2 swung 8ths, the click on 2 and 4 (jazz) | `24` | 8 | — | scale, arpeggio | `k-vocab-1` ✓ (2) |
| 3 | P3.1 P2.1's material at ♩60 and ♩56, every beat (the slow record) | every | 8 | rests | scale | `k-rhythm-11` slow item |
| 3 | P3.2 the click on 2 & 4 (jazz) or 1 & 3 (classical), chord progression in half notes | `24` / `13` | 8 | — | progression | `k-rhythm-12` new (3) |
| 4 | P4.1 a pause on the last beat of bar 4; the beat resumes a tempo | every | 8 | pause | scale HT, progression | `k-rhythm-13` new (4) |
| 4 | P4.2 slow ♩50, every beat, then `24` | every → `24` | 8 | — | progression | slow item |
| 4 | P4.3 + 1 mastered axis (a `loud` level, `artic`, or `swing` on jazz material) | | | | | combination (R3) |
| 5 | P5.1 the click on 1 only, scale HT and progressions | `one` | 8 → 16 | — | scale HT | `k-rhythm-12` option 1 (5) |
| 5 | P5.2 a written rit. over the last 2 bars (tempo map; the click follows) | every | 8 | rit. | progression | `k-rhythm-13` option 1 (5) |
| 5 | P5.3 + 1 axis at ×0.92 | | | | | combination |
| 6 | P6.1 the `gap` click (one bar on, one silent) at ♩72 or faster | `gap` | 16 | — | scale HT | `k-rhythm-12` option 2 (6) |
| 6 | P6.2 slow ♩40 every beat, then `24` at ♩40, sustained chords | every → `24` | 8 | — | progression | slow item |
| 6 | P6.3 + 1 axis at ×0.83 | | | | | combination |
| 7 | P7.1 the click every 2 bars | `bar2` | 16 | — | scale HT, progression | `k-rhythm-12` option 3 (7) |
| 7 | P7.2 rit. … a tempo, and accel. inside an 8-bar passage | every | 8 | tempo changes | progression | `k-rhythm-13` option 2 (7) |
| 7 | P7.3 + 1 axis at ×0.81 | | | | | combination |
| 8 | P8.1 the click every 4 bars | `bar4` | 16 | — | scale HT, progression | `k-rhythm-12` option 4 (8) |
| 8 | P8.2 the click on 2 and 4, the gap, the "and" (jazz) | mixed | 16 | — | lines, comps | `k-vocab-10` ✓ (8) |
| 8 | P8.3 + 2 axes at ×0.80 | | | | | combination |

#### Subdivision

| L | Step | R cell | M | Id (tier) |
|---|---|---|---|---|
| 2 | S2.1 even 8ths over the beat, hands in time | 8ths | scale | `k-rhythm-1` option 0 ✓ (2) |
| 2 | S2.2 dotted crotchet + quaver, and ties across the bar line | dotted, ties | five-finger, scale | `k-rhythm-14` new (2) |
| 3 | S3.1 four even 16ths over the beat | 16ths | scale | `k-rhythm-1` option 2 ✓ (**re-tier 2 → 3**, M1) |
| 3 | S3.2 the 16th cells (8th + two 16ths; two 16ths + 8th), mixed by bar | 16th cells | scale, arpeggio | `k-rhythm-15` new (3) |
| 3 | S3.3 3/8, one beat a bar, 8ths and 16ths | 3/8 | scale | `k-rhythm-15` option 1 (3) |
| 4 | S4.1 6/8 with an anacrusis: LH dotted crotchets, RH 8ths | compound | broken chords | `k-rhythm-16` new (4) |
| 4 | S4.2 3:2 and 4:3 between the hands | cross | five-finger | `k-rhythm-2` ✓ (4) |
| 4 | S4.3 displacement by an 8th or a quarter | displaced | scale | `k-rhythm-5` ✓ (4) |
| 4 | S4.4 slow ♩50 with the 8ths measured | 8ths | scale, progression | slow item |
| 4 | S4.5 + 1 axis | | | combination |
| 5 | S5.1 triplets over the beat | triplets | scale, arpeggio | `k-rhythm-1` option 1 ✓ (5) |
| 5 | S5.2 syncopation: 8th–quarter–8th; a note tied across the beat | syncopation | scale, progression | `k-rhythm-17` new (5) |
| 5 | S5.3 dotted 8th + 16th | dotted 8th | scale | `k-rhythm-17` option 1 (5) |
| 5 | S5.4 + 1 axis at ×0.92 | | | combination |
| 6 | S6.1 triplets and 8ths in turn, one hand: switch every bar, then every beat | 3 ↔ 2 | scale | `k-rhythm-18` new (6) |
| 6 | S6.2 hemiola | hemiola | waltz bass + RH | `k-rhythm-3` ✓ (6) |
| 6 | S6.3 compound 9/8 (3+3+3), broken chords | compound triple | broken chords | `k-rhythm-19` new (6) |
| 6 | S6.4 slow ♩40 with 8ths | 8ths | progression | slow item |
| 6 | S6.5 + 1 axis at ×0.83 | | | combination |
| 7 | S7.1 16ths kept even through a rit. and the a tempo, scale; then broken chords | 16ths + tempo map | scale, broken chords | `k-rhythm-19` option 1, option 2 (7) |
| 7 | S7.2 + 1 axis at ×0.81 | | | combination |
| 8 | S8.1 duplets in 6/8, triplets in 2/4, mixed in one passage | tuplets | scale, broken chords | `k-rhythm-20` new (8) |
| 8 | S8.2 12/8 and 2/2 (alla breve) | compound quadruple, cut time | progression | `k-rhythm-20` option 1 (8) |
| 8 | S8.3 + 2 axes at ×0.80 | | | combination |

#### Odd meters

| L | Step | G | Id (tier) |
|---|---|---|---|
| 6 | O6.1 5/8 (3+2, then 2+3), scale in 8ths | one, then two | `k-rhythm-4` option 3 new (6) |
| 6 | O6.2 5/4 (3+2) and 7/8 on a scale | one | `k-rhythm-4` ✓ (6) |
| 6 | O6.3 aksak 9/8 shells | one | `k-odd-3`, `-4` ✓ (6) |
| 6 | O6.4 + 1 Touch axis | | combination |
| 7 | O7.1 7/8 (2+2+3, 3+2+2) shells, then the first and last group | two | `k-odd-1`, `-2`, `-5`, `-6` ✓ (7) |
| 7 | O7.2 + 1 Touch axis | | combination |
| 8 | O8.1 5/8 ↔ 6/8 ↔ 7/8 changing every 2 bars, constant 8th, scale | changing | `k-rhythm-21` new (8) |
| 8 | O8.2 the 9/8 cycle | changing | `k-odd-7` ✓ (8) |
| 8 | O8.3 + 2 Touch axes | | combination |

**Note values and the fast target (U5).** A step's target is its family's target tempo (as the `k-rhythm` ranges today), never below the tempo where its notes-per-second reach F(L) (LBC §2.3):

| Step | Note value | Start → target ♩ |
|---|---|---|
| P0.1, P1.1 | quarters | the piece's tempo (pieces chosen at ♩80–120) |
| P0.2, P1.2 | quarters (halves at bar ends) | ♩60 → 108 (L0), → 120 (L1) |
| P2.1 | quarters and rests | ♩60 → 132 |
| P3.2, P7.2 | half-note chords (textured: ×r on the generator's target) | ♩60 → the progression target × r(L) |
| P4.1, P5.1, P5.2, P6.1, P7.1, P8.1 | 8ths, scale HT | ♩60 → 100 (L4), 110 (L5), 120 (L6), 130 (L7), 140 (L8): Trinity's scale minimums at those grades (LBC §1), = F(L) on 8ths within 10 % |
| S2.2, S3.2, S3.3, S5.2, S5.3, S6.1 | the cell's shortest value | ♩50 → 90 (as `k-rhythm-1`) |
| S4.1, S6.3, S8.1, S8.2 | 8ths in compound time | dotted-crotchet ♩40 → 72 |
| S7.1 | 16ths through the rit. | ♩50 → 80 |
| O6.1, O8.1 | 8ths | ♪120 → 220 (as `k-odd`) |

**Count.**
- 14 new steps and 13 new options:
  - Pulse: 6 steps (`k-rhythm-8…13`) and 7 options;
  - Subdivision: 7 steps (`k-rhythm-14…20`) and 5 options;
  - Odd meters: 1 step (`k-rhythm-21`) and 1 option.

  The "slow item" rows are `slow`-axis takes on existing steps, not new steps.
- They fill every KNOWN_EMPTY Time cell.
- **Classical and jazz.** Every level has at least one step of style `both`. `k-vocab-1` and `-10` (jazz) and the `k-odd` shells (jazz) stay style-filtered.

### 3.4 The closed rhythm-cell list (each cell from a board requirement)

| Cell | First level | Source |
|---|---|---|
| quarter, half, whole; quarter rest | 0 | A0-S, T0-S [V] |
| even 8ths | 2 | ABRSM Prep / Trinity Initial sight-reading uses quavers by G1–2 (LBC §1) [V] |
| dotted crotchet + quaver; ties | 2 | A2-S ties; CAL dotted at G2 [V] |
| 16ths; 8th + two 16ths; two 16ths + 8th | 3 | A3-S semiquavers [V] |
| dotted-crotchet beat (6/8), anacrusis | 4 | A4-S [V] |
| 8th–quarter–8th; tie across the beat | 5 | A5-S syncopation [V] |
| dotted 8th + 16th | 5 | T5-S [V] |
| triplet 8ths | 5 (drill), 6 (board) | A6-S triplets; CAL one level early [V-repo] |
| duplet in compound time | 8 | T8-S duplets [V] |

A step may use only cells at or below its own tier. The generator rejects any other cell (test TD2).

### 3.5 Exits for a strong learner, and order

- **Order.** Steps open in the listed order. Step n + 1 of a level opens after step n has one clean take at its start tempo [I]. This matches SPEC-PEDAL §5.4.
- **Skipping.** Placement and the level test skip whole levels (VS §2.7).
- **A strong learner** (memory `heart-of-the-app`): clean on the first timed take at target → the step is done after its second session (VL §5.4). No forced climb.

### 3.6 Re-tiers (written once into the content-tier overrides, LBC R2)

| Step | Today | New | Reason |
|---|---|---|---|
| `k-rhythm-1` option 2 (16ths) | 2 | 3 | A3-S semiquavers (M1) |
| `k-rhythm-4` (5/4, 7/8) | 6 | 6, with option 3 (5/8) added | kept; 5/8 joins at A6-S |
| `k-vocab-1` | 2 | 2 | kept; it counts for Pulse (click on 2 & 4) and for Subdivision (swing) at once, as VAR §5.2's one-cell-per-met-measure rule allows |

---

## 4. Combination: axes, conflicts, load, improv constraints (the pairwise table)

### 4.1 Reading the table

- **✓** combines.
- **✗** conflicts, with the reason.
- **△n** only from level n (the take's level), or only on the stated material.
- **Load** gives c_a, the per-axis prior from the learner's gap g (VL §3.2: 0.29 / 0.20 / 0.13 / 0.08 for g = 0 / 1 / 2 / ≥ 3; a mastered value 0.08), plus c_int = 0.16 per extra axis (γ = 0.85). These are all **guesses**, learned per learner (VL §6). **No time-axis pair has a measured cost yet.** "prior" means VL §3.2 applies with no special rule. A number is given only where a rule changes the tempo.
- **Rows** are the four time axes and the three Time sub-areas. Every cell follows VAR §3.3 and §7; where this spec adds a cell VAR does not have, §13 lists it. A sub-area row asks: may that sub-area's own items carry the column's axis, or, for a material column, does the column's material carry this sub-area's demand?

### 4.2 Time axes × Touch axes and × each other

| | loud | loud-shape | accent | artic | artic-shape | balance | pedal | swing | click | place | slow |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **swing** | ✓ prior | ✓ prior | ✓; `every-3`, `332`, `every-5` △5 (two rhythmic layers, VAR §3.3) | ✓ | △T6 (VAR §3.3) | ✓ | ✗ (no pedal on swung lines in v2, VAR) | — | ✓ (`24` is the natural pair) | ✓ (only on-beat notes are read, VS §10.3) | △: graded swing only at ≥ ♩60 (LBC swing floor); the slow ballad tempi ♩36–40 are "feel", not graded |
| **click** (thinned) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓; `harmonic` pedal × `one` / `gap` ✗ below L7 (SPEC-PEDAL §6.3) | ✓ | — | ✗ unless click = the baseline's click (VS §10.2) | △: one hard thing at a time (VL §9.5); never `one` / `gap` at ≤ ♩40; ≤ 3 s between clicks |
| **place** | ✓ | ✓ | ✗ (accents move onsets early) | ✓ | ✓ | ✗ (same reason) | ✗ (VAR) | ✓ | ✗ unless the baseline's click | — | ✗ (the baseline is taken at the session tempo, VL §9.5) |
| **slow** | ✓ (VL §9.5) | ✓ (a slow crescendo; ≥ 6 notes, VAR §2.2) | ✓ | ✓ (sustain gaps credit Articulation only with `artic` active, VL §9.6) | △T6 | ✓ | ✓ [I]: fewer changes per second; the pedal windows are in ms, so a slow change is easier, never harder | △ see swing | △ see click | ✗ | — |

**Load rules that change the tempo.**
- `slow` fixes the take's tempo at its own interval (VL §9.2). The other axes add no slowdown, and c_slow uses the gap prior. It is not learned in v1.
- `click` thinning holds the tempo for one take (memory `sparse-click-proposal`). It adds c_a and no tempo drop.
- `swing` is not offered under ♩60 or over ♩260 (LBC §6.3, VAR §2.8); `heavy` up to ♩120 only.
- `place` is not offered over ♩220 (VS §10.3).

### 4.3 Time sub-areas × Touch axes (what the Time items carry)

The VAR §7 "time-family items" row, made concrete per sub-area:

| | loud | loud-shape | accent | artic | artic-shape | balance | pedal | swing | click | place | slow |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Pulse** items (`k-rhythm-8…13`) | ✓ (not on tap-along) | ✓ (not on tap-along) | ✗ (VAR §7: the rhythm is the content) | ✓ | △T6 | ✗ (single line or tap) | ✗ (VAR §7: time-family items carry no pedal) | ✗ (VAR §7); `k-vocab-1` / `-10` are vocabulary items, so swing rides there | own axis, where `thinnable` | ✗ (VAR §7); `place` rides on other material (§4.4) and credits Pulse | own axis (U4) |
| **Subdivision** items | ✓ | ✓ | ✗ | ✓ | △T6 | △: only S4.1 / S6.3 (two-hand broken chords) | ✗ (the rhythm cells are single-line or cross-hand) | own axis; ✗ on 16ths, triplets and tuplets (`measureSwing` needs 8th pairs) | ✓ only where `thinnable`: ✗ on 6/8, 9/8, 12/8, 3/8, 2/2 and on tempo maps | ✗ (VAR §7) | △ R4 from L4 (8ths measured) |
| **Odd meters** items | ✓ | ✓ | ✗ (the grouping accent is the content) | ✓ | △T6 | ✓ shells (`k-odd`: chords) △6 | ✗ [I] (fast changes on group boundaries) | ✗ | ✗ (not `thinnable`) | ✗ | ✗ (no floor, LBC §4.7) |

### 4.4 Time axes and Time sub-areas × the material sub-areas

A ✓ under a time **axis** means that sub-area's items accept the axis as a variation, and credit it to Time (VAR §5.2). A ✓ under a time **sub-area** means its demand can ride on that material as a Time step (credit Time only, never the material's own pass, VAR §5.3).

| | scales | arpeggios | fingers | hands | build | connect | comping | lefthand | melodychords | lines | vocabulary | reading | pieces |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **swing** | ✓ 8th-pair lines, ♩60–260 (LBC §6.3 lowers VAR §2.8 / §7's ♩90 floor to ♩60; VAR §7 is amended to match, §13) | ✓ in 8ths | △ 8th-pair figures only | △ same | ✗ block chords (no 8th pairs) | △ comping rhythms only | ✓ | ✓ (stride / walking 8ths) | △ 8th pairs in the melody | ✓; ✗ when the lick level carries its own feel | ✗ same rule (VAR §3.3) | ✗ (VAR §7: reading never) | variants V-swing / V-straight on swing tunes only (LBC §6.3) |
| **click** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (`24` natural) | ✓ | ✓ | ✓ (`k-vocab-10`) | ✓ | ✗ | V-click (`24`), steady 4/4 only |
| **place** | ✓ MIDI | ✓ MIDI | ✓ MIDI | ✗ [I] (two independent hands: the placement mean mixes them) | ✓ | ✓ | ✓ (the pocket) | ✓ | △ melody notes only [I] | ✓ (VS §10, its home) | ✗ (licks move beat positions, VAR §3.3) | ✗ | ✗ (VAR §7: never) |
| **slow** | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ ballad comping | ✓ (`k-lh` ballad) | ✓ | ✗ v1 [I] (the backing sets the tempo) | ✗ v1 [I] | ✗ | V-slow (not on a tempo map, fermatas or rubato-only pieces, LBC §6.2) |
| **Pulse** demand | ✓ (P1.2, P2.1, P5.1 …) | ✓ | ✓ (P0.2) | △4: steady HT only, never cross-rhythm | ✓ progressions | ✓ | ✓ | ✓ | △ chords on the beat [I] | ✓ (`k-vocab-10`) | ✓ (click thinned) | ✗ (reading credits Reading; its timing is in its own clean rule) | ✓ variants credit Pulse |
| **Subdivision** demand | ✓ (cells on scales) | ✓ | ✓ | △4: 3:2 / 4:3 is Subdivision content (`k-rhythm-2`); Hands owns the coordination stages, so no double credit | ✗ | ✗ | △ comping rhythms, swing | ✓ | △ | ✓ swing | ✓ swing | ✗ | ✓ V-swing / V-straight |
| **Odd meters** demand | ✓ (O6.1, O8.1) | △ [I] | ✗ | ✗ | ✓ shells | ✓ | ✓ (`k-odd`) | ✗ | ✗ | △ [I] improvising over 7/8 is not specified | ✗ | ✗ | piece in an odd meter: Repertoire credits it; no variant |

**The other sub-areas.** By ear (`melodic`, `harmonic`, `transpose`), `sing` and `memory` take no time axis and carry no Time demand: their items are untimed answers, or a run mode of pieces (memory) whose timing belongs to Repertoire (VAR §7: by-ear and first reads never varied) ✗.

**Time × Time.** One take may credit two Time sub-areas when each measure is met (VAR §5.2):
- `k-vocab-1` credits Pulse (the click on 2 & 4) and Subdivision (the swing ratio);
- a slow take credits Pulse (onset, drift) and, from ♩50, Subdivision (the 8ths) (VL §9.6);
- an odd-meter item credits only Odd meters (no thinning, no swing).

Pulse × Subdivision × Odd meters as *axes* in one take do not arise, because only Pulse's and Subdivision's axes are variations.

**Credit.** Every met measure writes one cell entry to its own sub-area (VAR §5.2, VL §9.6). A Time demand riding on material never passes the material's base (VAR §5.3).

### 4.5 Improvisation constraints (VS §9–§10)

| Constraint | swing | click | place | slow |
|---|---|---|---|---|
| `register`, `note-pool`, `target`, `space`, `dynamics` | ✓ | ✓ | ✗ (beat-position rule, VAR §3.3) | ✗ v1 |
| `rhythm` (one note) | ✓ | ✓ (a natural pair: time without pitch) | ✗ | ✗ v1 |
| `sequence` | ✓ | ✓ | ✗ | ✗ v1 |
| `time-feel` | ✓ | ✗ unless the baseline's click | it **is** `place` | ✗ |
| a lick inserted | ✗ when the lick carries its own feel | ✓ | ✗ | ✗ v1 |

---

## 5. Measurement and feedback

### 5.1 What a take records (unchanged)

Onsets, note-offs and velocities (MIDI), or onsets (mic). Also the click plan actually heard (`clickPlan`), the tempo map, and the latency route.

### 5.2 The verdict: today's windows (frozen)

| Measure | Limit (code) | Worked values |
|---|---|---|
| Onset SD | `min(45, max(floor, share × IOI))`, share by tier (12 / 9 / 7 / 5.5 %); never below 4 % of an interval ≥ 1 s | ♩60 quarters at T3: 45 ms; ♩50 at T4: 48 ms (the 4 % rule); ♩40 at T6: 60 ms |
| IOI CV (evenness) | share by tier (15 / 11 / 8 / 6 %), never below 12 ms of IOI SD (MIDI) or 25 ms (mic) | 16ths at ♩120 (IOI 125 ms) at T6: 7.5 ms → **12 ms** (the floor) |
| Drift | `|to/from − 1| ≥ 0.04` fails | ♩60 → ♩63 fails |
| Swing | `swingBand`: target ± 0.05 (given ratio); SD ≤ 0.06 | `triplet`: 0.62–0.72 |
| Click | the frozen `THIN_EVERY` = 3 clean takes; a miss steps back one | — |
| Slow (R4) | VL §9.4 (relative onset error, reactions < 30 % **guess**, evenness, drift) | not built; built here as specified there, no change |

**A check against the literature (no change).** Conservatory pianists playing two-octave C major at ♩120 in 16ths keep the SD of their inter-key intervals at about 8.4–9.2 ms (range 5–9.4 ms), and listeners begin to hear unevenness at about 10 ms (van Vugt, Jabusch & Altenmüller 2013 [V]). The frozen 12 ms floor sits just above both figures. So a professional passes, and an unevenness a listener can just hear may still pass. That is consistent with a floor, and it stays.

### 5.3 New measures: logged in shadow, named in feedback, never in the verdict

Each one is written once, in a new keys timing module (`timeMeasures.ts`). **The bass `barDrift` (bassAnalyze.ts:195) and the drums `gapMean` (drumAnalyze.ts:277) stay as they are.** They feed live verdicts, and merging them would move those verdicts. T1 sits beside them as a log-only measure. Their unification is listed as a later conformance task, for an owner decision with the shadow numbers in hand (Q4), and their goldens are pinned (TD4).

| # | Measure | Definition | Proposed edge (shadow) | Fault name |
|---|---|---|---|---|
| T1 | **Drift without the click** | (a) on `gap`, `bar2`, `bar4`: the least-squares slope of the onset error, in ms per bar, over the bars with no click (from `clickPlan`); (b) on `13`, `24`, `one`: the **click dependence** = mean \|error\| on unclicked beats − mean \|error\| on clicked beats, in ms | (a) 20 ms a bar (the bass value, bass.ts:739) **guess**; (b) 15 ms **guess** | `drift-silent` (rush / drag); `click-lean` (steady only on the clicks) |
| T2 | **Mean asynchrony** | signed mean of onset − beat, route-corrected when the route is calibrated (VS §10.4) | none: information only (negative mean asynchrony is the normal finding [V sec, Repp 2005 via Frontiers 2013]) | — |
| T3 | **Subdivision evenness in ms** | per beat, the SD of the IOIs inside the beat (8ths, 16ths), and the systematic part (the mean deviation per position in the beat, as van Vugt et al. 2012 split it [V]) | 12 ms MIDI, 25 ms mic (the frozen `IOI_FLOOR_MS`); the per-position mean shown when > 10 ms on MIDI (audibility [V]) and never on mic (its 25 ms frame clock) | `uneven-8ths`, `uneven-16ths`, `long-first` (the first note of the group long) |
| T4 | **Triplets against duplets** | per beat, each subdivision onset as a share of the beat against 1/3, 2/3 (triplet) or 1/2 (duplet); the mean absolute error in % of the beat; the direction | 6 % of the beat **guess** | `triplet-dotted` (triplets pulled toward 8th + two 16ths or long-short), `duplet-swung` (duplets pulled toward triplets); uneven ratios drift toward simpler ones (Repp, London & Keller 2005 [V]) |
| T5 | **Odd-group length** | the mean length of each group in an odd meter against the written length (2 or 3 8ths) | ± 8 % of the group **guess** | `long-group-long` (the 3-group stretched; musicians exaggerate 3:2 beyond 1.5, same source [V]), `long-group-short` |
| T6 | **Re-entry** | the onset error of the first note after a rest of ≥ 1 beat or after a pause, against the a-tempo beat | the item's own onset window (frozen) | `early-entry`, `late-entry` |
| T7 | **Following a tempo change** | the onset error against the tempo map through a rit. / accel.; the a-tempo tempo after it | the frozen verdict on the map; the a-tempo tempo within 4 % (the drift limit) | `no-rit`, `a-tempo-slow`, `a-tempo-fast` |

- **Shadow.** Every Time take logs T1–T7 beside the verdict (`takeLog`, AM §3.6, gains `t1…t7`). When the owner has ≥ 10 sessions with Time steps, the counts go to him with Q4. Nothing goes live from the log automatically.
- **Reaction taps** stay VL §9.4's measure (slow takes only). It is not repeated here.

**Tempo maps for the new steps (pure data, no new onset model).**
- **rit. / accel.** are written as **per-beat step ratios** in the existing `withBarPlan` tempo changes (the `TempoChange` steps `kr-mod` uses): for example, ×0.95, ×0.90, ×0.85, ×0.80 over the last 4 beats [I]. The expected onsets come from the same map the click follows, so the frozen verdict reads them as it reads `kr-mod` today. No ramp model is added.
- **A pause (fermata)** is held by the learner as long as they like. The click stops at the fermata note. The take is **split there**: the part before is graded as today, and the part after is graded as its own segment, its grid anchored at the learner's re-entry onset and set to the written tempo. The re-entry itself is judged by T6 and the a tempo by T7 (feedback). This is new content with its own verdict input, so TD3 pins a golden for it; no existing item changes.

### 5.4 Feedback lines (one per miss, ≤ 2 shown, worst first; measured vs target + the next step)

Bars and ms are numbers. English area names and tempos sit in `<bdi>` (CLAUDE.md), and no isolate holds a list.

| Fault | en | he |
|---|---|---|
| drift (frozen) | "Rushed from ♩60 to ♩64 (aim: ♩60 throughout). Next: the same at ♩56 with every beat clicked." | "האצתם מ־<bdi>♩60</bdi> ל־<bdi>♩64</bdi> (יעד: <bdi>♩60</bdi> לאורך כל הדרך). הבא: אותו תרגיל ב־<bdi>♩56</bdi> עם קליק בכל פעמה." |
| `drift-silent` | "Without the click you dragged 30 ms a bar (aim under 20). Next: one more take with the click on 2 and 4." | "בלי הקליק נגררתם ב־30 מ״ש לתיבה (יעד: פחות מ־20). הבא: עוד ניסיון עם קליק ב־2 וב־4." |
| `click-lean` | "Off the click you were 25 ms less steady than on it (aim under 15). Next: count the silent beats aloud." | "בפעמות בלי קליק הייתם פחות יציבים ב־25 מ״ש (יעד: פחות מ־15). הבא: ספרו בקול את הפעמות השקטות." |
| onset SD (frozen) | "Beats spread by 52 ms (aim under 45). Next: count the 8ths aloud." | "הפעמות התפזרו ב־52 מ״ש (יעד: פחות מ־45). הבא: ספרו את השמיניות בקול." |
| `uneven-16ths` | "16ths uneven: 18 ms spread (aim under 12); the first of each group is long. Next: ♩96 instead of ♩104, the group's first note on the click." | "שש־עשריות לא אחידות: פיזור של 18 מ״ש (יעד: פחות מ־12); הראשונה בכל קבוצה ארוכה. הבא: <bdi>♩96</bdi> במקום <bdi>♩104</bdi>, הצליל הראשון בקבוצה על הקליק." |
| `triplet-dotted` | "Triplets came out long-short (11 % of the beat off; aim under 6 %). Next: say 'trip-o-let' on each beat, three even syllables." | "הטריולות יצאו ארוך־קצר (סטייה של 11 % מהפעמה; יעד: פחות מ־6 %). הבא: אמרו 'טְרִי־יוֹ־לָה' בכל פעמה, שלוש הברות שוות." |
| `duplet-swung` | "Straight 8ths leaned into swing (0.61 of the beat; aim 0.50). Next: play them as two equal halves." | "השמיניות הישרות נטו לסווינג (0.61 מהפעמה; יעד: 0.50). הבא: נגנו אותן כשני חצאים שווים." |
| `long-group-long` | "The 3-group in 7/8 was 70 ms long (aim within 25). Next: count 1-2 1-2 1-2-3 aloud." | "קבוצת ה־3 ב־<bdi>7/8</bdi> התארכה ב־70 מ״ש (יעד: עד 25). הבא: ספרו בקול 1־2 1־2 1־2־3." |
| `late-entry` | "Back in 90 ms late after the rest in bar 3 (aim within 45). Next: count the rest's beats." | "חזרתם באיחור של 90 מ״ש אחרי השתיקה בתיבה 3 (יעד: עד 45). הבא: ספרו את הפעמות של השתיקה." |
| `a-tempo-slow` | "After the pause you came back at ♩54 (aim ♩60). Next: hear one beat in your head, then go." | "אחרי העצירה חזרתם ב־<bdi>♩54</bdi> (יעד: <bdi>♩60</bdi>). הבא: שמעו פעמה אחת בראש, ואז המשיכו." |
| swing (frozen) | as today (`swingStraight`, `swingHeavy`, `swingUneven`; measureText.ts:98–107), plus "Next:" | as today, plus "הבא:" |
| met | "Steady: 3 ms drift a bar with the click every 2 bars. Counts for Time · Pulse." | "יציב: סחיפה של 3 מ״ש לתיבה, עם קליק כל 2 תיבות. נספר עבור <bdi>Time · Pulse</bdi>." |

- **No zero lines** (memory `no-discouraging-zeros`); never a bare "not yet" (memory `never-bare-not-yet`).
- The "Next:" part comes from the rung (§3.1): the same rung one step easier, or the rung's step back.
- **Text fits.** The longest lines (`uneven-16ths`, `triplet-dotted`) must fit two lines at 320 px. This is checked at build with screenshots.

### 5.5 Legend

A Time take's after-take marks are the existing onset ticks (early / late) plus three new marks:
- `drift-silent`: a sloped line over the silent bars;
- `uneven`: a bracket under an uneven group;
- `group`: a length bar on an odd-meter group.

Each mark has one legend line, en and he (CLAUDE.md: every set of marks has a legend). These are display changes, so they need a mockup before the build (§11, chunk TC5).

---

## 6. Pieces

### 6.1 Which pieces carry Time, per level

The variants are LBC §6.2's (V-slow, V-swing, V-straight, V-click), filtered by the style table of LBC §6.3. The library is queried by features, never by a hand-made list:
- time signature (2/4, 3/4, 4/4, 6/8, 9/8, 12/8, 2/2, 5/4, 7/8);
- written tuplets;
- swing marking;
- tempo terms (rit., a tempo, accel., fermata).

The build's first task (chunk TC0) counts the matching public-domain pieces per level and style. A cell with fewer than 3 pieces promises no piece step (as SPEC-PEDAL §5.4).

| L | Classical (library features) | Jazz (lead sheets; public domain only) |
|---|---|---|
| 0–1 | tap-along pieces (P0.1, P1.1): 2/4, 3/4 and 4/4 pieces from the library, played by the app | swing tunes at ♩90–140 for tap-along on 2 and 4 from L2 |
| 2–3 | pieces in 2/4, 3/4 and 3/8 with dotted rhythms and 16ths: V-slow, V-click (4/4 only) | V-swing `triplet`, V-click `24` |
| 4–5 | 6/8 pieces, an anacrusis, fermatas (V-slow is refused on fermatas; LBC §6.2); syncopation and triplets | V-swing `light` / `heavy` (slow), V-straight |
| 6–7 | triplets against duplets, hemiola (Baroque courantes, Brahms-era waltzes, wherever the library holds them), 9/8, 5/4 and 7/8 pieces (credit Repertoire; no variant, §4.4) | ballads: V-slow ♩36–40 as feel |
| 8 | 12/8, 2/2, changing meters | — |

### 6.2 The piece coach

- **Time faults in a piece are named with §5.4's lines and the bar number.** Today the piece coach names wrong notes and the drift; T3–T7 add the rest.
- **The spot fix** (memory `piece-spot-fix`) uses the fault's bar as its trouble bar.
- **Variants** never touch `rep.learned` (LBC §6.1).
- **A learned piece** offers V-slow when its notes stay steady at the slow floor, and V-click when it is steady 4/4 (LBC §6.4).

---

## 7. Where it is served

| Module | Pulse | Subdivision | Odd meters | Time axes |
|---|---|---|---|---|
| Key session / By key | §3.3 steps of the key; slow items | ✓ | ✓ (from L6) | click per item (earned); swing on jazz material |
| By topic (Time · Pulse / Subdivision / Odd meters) | ✓ the ladder in order | ✓ | ✓ | the slow down-challenge when Pulse is the focus (VL §9.1) |
| Drills (Rhythm & meter container) | ✓ | ✓ | ✓ | ✓ |
| Path | the steps at their `LEVEL_PLACEMENT` (Pulse L0–1 in the first unit, §11 TC3); a Path step never serves a variant | ✓ | ✓ (from L6) | ✗ (variations are never Path steps) |
| Daily workout | Time share | ✓ | ✓ | ✓ |
| Coach (`coach.ts` thinning) | ✓ (U3) | ✓ | ✗ (not `thinnable`) | click |
| Level test | whole levels; one take per step; no combinations; full click only | ✓ | ✓ | ✗ |
| Rounds (LBC R6) | combination items + one slow record at S(t) | ✓ + slow from L4 | combination items | ✓ |
| Piece coach | §6.2 | ✓ | ✓ | variants |
| Licks / improvisation | `k-vocab-10`; click on lines | swing | ✗ | §4.5 |
| Encore, games, My song | ✗ (no grading) | ✗ | ✗ | ✗ |
| Teacher view | the sub-area rows and the fault lines, through the existing result kinds (SPEC-TEACHER-VIEW §4.2) | ✓ | ✓ | ✓ |

**Inputs.**
- MIDI: everything.
- Mic: everything except `place`, with the mic floors.
- A learner whose route latency is uncalibrated gets every relative measure (SD, drift, evenness, ratios). T2 stays hidden.

---

## 8. Content gaps

| Gap | Filled by | Prerequisite |
|---|---|---|
| `pulse@0`, `@1` | P0.1, P0.2, P1.1, P1.2 | the tap-along player: a library piece played with its beat grid (TC0 count) |
| `pulse@3` | P3.2 (+ P3.1 slow item) | `click 13 / 24` on progressions (exists) |
| `pulse@4` | P4.1 | the fermata split and re-anchored segment (§5.3) |
| `pulse@5` | P5.1, P5.2 | rit. as per-beat step ratios (existing `TempoChange`) |
| `pulse@6` | P6.1 | `gap` (exists) |
| `pulse@7` | P7.1, P7.2 | the `bar2` click value (new, LBC §4.5); accel. as per-beat step ratios |
| `subdivision@3` | S3.1 (re-tier), S3.2, S3.3 | 3/8 bar plan |
| compound 9/8 at L6 | S6.3 | 9/8 bar plan |
| `subdivision@5` | S5.2, S5.3 (S5.1 exists as an option) | — |
| `subdivision@7` | S7.1 | the per-beat rit. ratios (§5.3 T7) |
| `subdivision@8` | S8.1, S8.2 | tuplet notation in the renderer (triplets exist; duplets new) |
| `oddmeter` 5/8 | O6.1 | — |
| `bar4` click | P8.1 | new click value |
| classical L6–7 odd meters | O6.1, O6.2 are style `both`; the `k-odd` shells stay jazz | — |

**After the build** `KNOWN_EMPTY` loses all `pulse@*` and `subdivision@*` rows, and `calibCells.test.ts` drops them.

---

## 9. Sources

### 9.1 Boards

| Claim | Tag | Where |
|---|---|---|
| ABRSM sight-reading rhythm rows (ties G2, semiquavers and 3/8 G3, 6/8 and anacrusis and pause G4, syncopation and slowing at the end G5, triplets, 5/8, 9/8 and 5/4 G6, 7/8, 7/4 and tempo changes G7, 12/8 and accel. G8) | [V] | *Piano Practical Grades 2025 & 2026* p.17, as read for LBC §1 |
| Trinity sight-reading (dotted quaver + semiquaver G5, 9/8 G7, 2/2, changing time, duplets and triplets G8) | [V] | Trinity *Piano from 2023* p.80–81, as read for LBC §1 |
| ABRSM aural: G1–3 Test A, clap the pulse, stressing the strong beat, say 2 or 3 time (2, 3 or 4 at G3); G4–5 Test C, clap back a rhythm, say the time; G6 Test D, clap back, and whether the speed changed; G7 Test D, 2, 3, 4 or 6/8; G8 no clapping | [V sec] | e-musicmaestro guides to ABRSM grades 1, 3, 4, 5, 6, 7, 8 (abrsm.org not read) |
| Trinity aural: clap the pulse (G1, third hearing; G4, 4/4 and 6/8); G5 clap the pulse, then name 2/4, 3/4, 4/4 or 6/8; G6 name the time signature, no clapping | [V] general (trinitycollege.com, aural test parameters); [V sec] per grade (e-musicmaestro) | |
| RCM clapback: Prep to Level 4 only from 2024 (the examiner names the time and counts a bar); 2 bars at Prep, 2–3 at L1–2, 3–4 at L3; 6/8 in sight-clapping from the intermediate levels (5–8) | [V] | RCM *Musicianship Addendum 2024*; RCM Piano Syllabus 2016; RCM "Ask an Examiner: sight-clapping" |
| RCM per-level clapback time signatures and note values | [U] | printed as music glyphs; not extracted |
| ABRSM Jazz piano aural: clap on a set beat (G1–2) | [V-repo] CAL §3.9; this session's search did not find it again | |

### 9.2 Pedagogy and research

| Claim | Tag | Where |
|---|---|---|
| Dalcroze: classes begin by stepping or clapping the beat; quick-reaction signals switch between quarters, 8ths and dotted halves; dissociation (step the beat while the teacher plays subdivisions) | [V] | Dalcroze Society of America, "Quick reaction" |
| Gordon: macrobeats and microbeats; usual duple divides by 2, usual triple by 3; patterns taught in order of difficulty to audiate, from macro/micro to divisions, elongations, rests and ties | [V] | GIML, "Rhythm content" |
| Repp 2005 review: synchronisation range 200–1800 ms; variability grows with the interval; subdivision helps unless the sub-interval is < 200–250 ms | [V-repo] | RST |
| negative mean asynchrony; the asynchrony SD as an inverse index of stability | [V sec] | a 2013 synchronisation-model paper, Europe PMC |
| Repp 2003 counted synchronisation as failed above an asynchrony SD of 40 % of the beat | [V] | Repp, London & Keller 2005, footnote 5 |
| 3:2 rhythms drift toward 2:1 (Povel 1981); trained musicians exaggerate 3:2 beyond 1.5, more with tempo; two even notes before a long one come out short-long | [V] | Repp, London & Keller 2005, *Music Perception* 23(1):61–78 |
| conservatory pianists' 16th-note scales at ♩120: IOI SD 8.4 ms (RH), 9.2 ms (LH), range 5.1–9.4; audibility about 10 ms | [V] | van Vugt, Jabusch & Altenmüller 2013, *Frontiers in Psychology* 4:134 |
| unevenness splits into a systematic part and a trial-to-trial part | [V] | van Vugt et al. 2012, *Frontiers in Psychology* 3:495 |
| continuation tapping drifts toward the player's preferred tempo | [V] | PMC9705557 |
| a drift magnitude for continuation tapping (Madison 2001) | [U] | not read; no number is used |
| swing ratio falls toward even with tempo | [V-repo] | Friberg & Sundström 2002, VAR §2.8 |
| sparse clicks are harder at longer gaps; schools differ on placement | [V-repo] | RST (Miller 2009; Berklee 2005) |

### 9.3 App choices [I]

- The step order inside a level.
- The beyond-L8 rows.
- `slow` with the pedal.
- `place` with hands-independence material.
- Improvising over odd meters (not specified).
- The edges T1, T4 and T5 (**guess**).

---

## 10. Tests and sims

Tests reference the constants (`tierTiming`, `IOI_FLOOR_MS`, `SLOW_SD_SHARE`, `THIN_EVERY`, `swingBand`, the 0.04 drift share), never their numbers.

### 10.1 Unit

| # | File | Proves |
|---|---|---|
| TD1 | `tests/timeLevels.test.ts` | the §2 tables as data in `levelReq.ts`: monotone (LBC §2.5); k_req, F, S as LBC; R4 slow from Pulse L3 and Subdivision L4; Odd meters no slow |
| TD2 | `tests/timeCells.test.ts` | the §3.4 cell list: every generated step uses only cells at or below its tier; no generated melody (the pitch set of every new step ⊆ scale, arpeggio, five-finger or the chord tones of its progression) |
| TD3 | `tests/timeVerdictFrozen.test.ts` | every existing Time fixture grades exactly as before; T1–T7 are computed and logged but never change `verdictOf` |
| TD4 | `tests/timeMeasures.test.ts` | T1–T7 on synthetic onset streams: T1(a) only over silent bars and T1(b) on clicked vs unclicked beats; evenness systematic vs random; triplet / duplet direction; the odd-group direction; re-entry; a-tempo. Goldens pin the bass `barDrift` and drums `gapMean` verdicts unchanged |
| TD5 | `tests/timeAxisFits.test.ts` | the §4 tables in `fits`: every ✗ refused, every △ at its level and material; swing refused on 16ths and tuplets; click refused where not `thinnable`; `place` × `slow` ✗ |

### 10.2 Sims (the real functions: the analyser, the selector, `promote()`)

| # | File | Proves |
|---|---|---|
| TD6 | `tests/timeLearner.sim.test.ts` | over 30 sessions: (a) a drifter who holds the beat with the click but drags 30 ms a bar without it is named `drift-silent` in ≥ 95 % of the `bar2` / `bar4` / `gap` takes they miss; (b) a "triplets as long-short" learner is named `triplet-dotted` first; (c) a strong player clean at target from the first take finishes each level's steps in 2 sessions; (d) a reactor (onsets +150 ms on slow takes) fails R4 by VL §9.4 |
| TD7 | `tests/timeInLevel.sim.test.ts` | the §3.1 rung order, and the §3.3 step order; every level reachable on MIDI and on mic (Pulse L4 by P4.1 while `place` is in shadow); KNOWN_EMPTY Time cells filled |
| TD8 | `tests/timeAdversarial.sim.test.ts` | the lucky-sloppy profiles (p = 0.3 / 0.5 / 0.7 per beat) reach a new Pulse or Subdivision level in ≤ 40 % of runs (LBC T13); a memoriser gains nothing, since keys and cells rotate; a learner who plays only with the full click never meets R3 at L3+ |
| TD9 | `tests/timeNotice.test.ts` | the principle sweep (memory `principle-sweep-tests`) over the existing `clickNotice` / `clickIsFull` / `activityClick` path: every activity kind with a non-full click shows the notice before the take and books inner-clock credit to Time (memory `timing-cue-always`, owner 2026-12-09); the visual now-cue stays on |
| TD10 | `tests/timePieceVariants.test.ts` | over the real library: the §6.1 filter (no V-click on 3/4 or 6/8; no V-slow on fermata pieces; no V-swing without 8th pairs); TC0's count per level and style |

### 10.3 Adversarial step (spec-check §2)

- **No pass rule moves**, so the frozen pass sims stand.
- **New per-take gates:** none. U3's sparse click (`THIN_EVERY`) and R4's slow condition are existing or approved rules (LBC R4).
- The §4 ✗ cells only remove candidates, so no learner can pass more easily.
- **Adversarial learners:**
  1. *Waits for each click on slow takes:* the reaction share fails R4 (VL §9.4), and the line names it.
  2. *Rushes in the silent bar and is pulled back by the click:* passes today's whole-take drift. T1 names it; it does not gate (shadow). Q4.
  3. *Taps steadily on a tap-along step but off the piece's beat* (a steady wrong tempo): the onset error against the grid fails the frozen verdict.
  4. *Plays all triplets as 8th + two 16ths:* the onset positions miss the written grid by a sixth of a beat, so the frozen onset SD fails at T4+; T4 names it.
  5. *Pads with only full-click takes:* never meets U3 from L3 (the level's click is the grade).
  6. *Mic learner on `place`:* never offered.

### 10.4 Shadow log and calibration (no live change)

- The calibration accounts (memory `calibration-accounts`) re-fit:
  - T1's 20 ms a bar;
  - T4's 6 %;
  - T5's 8 %;
  - VL's 30 % reaction share;

  each from the 90th percentile of the clean takes.
- **Bluetooth output latency** (memory `owner-setup`) shifts every onset against the click by a constant. T1, T3, T4 and T5 are relative, so they are immune. T2 is shown only on a calibrated route.

---

## 11. Build chunks (agent-hours, padded)

| # | Chunk | h |
|---|---|---|
| TC0 | library count by time features (§6.1); the tap-along player on the existing playback | 3 |
| TC1 | `timeMeasures.ts`: T1–T7; bass and drums moved onto it; shadow log fields | 4 |
| TC2 | `levelReq.ts` rows and `fits` (§2, §4); click values `bar2`, `bar4` (the existing notice covers them, M4) | 3 |
| TC3 | content: `k-rhythm-8…21` and the options (§3.3), the cell list, the fermata split and the per-beat rit. ratios, 3/8 / 9/8 / 12/8 / 2/2 bar plans, duplets in the renderer; the re-tier (§3.6). **Wiring, every site in one chunk:** `ROWS` in subAreas.ts:129 (the new levels mapped to `pulse`, `subdivision`, `oddmeter`); subRungs.ts:65 (`k-rhythm-1` option 2 → 3, the same pass as the contentTier override, so no second tier layer); contentTier.ts overrides; levelTest.ts:258–262 (the new steps in the level test); `LEVEL_PLACEMENT` entries in levelPlacement.ts for every new id, the Pulse L0–1 steps placed in the first unit (path.ts:829 `KEYS_LATER['k-rhythm'] = 3` otherwise holds the family back; path.ts:898 reads `LEVEL_PLACEMENT` first) | 8 |
| TC4 | feedback lines en / he with "Next:" (§5.4) | 2 |
| TC5 | after-take marks and the legend (§5.5): **after the mockup** (Hebrew + English, 390 px and 1280 px) | 2 |
| TC6 | tests TD1–TD10 | 3 |

---

## 12. spec-check answers (checklist §1)

| # | Question | Answer |
|---|---|---|
| 1 | Evidence unit, clean, numbers per level | a timed take, clean by the frozen verdict (§5.2) at the level's click and tempo; per level §2, per rung §3.1 |
| 2 | Pass rule | unchanged: the item pass, sessions ≥ 2 h apart, combinations mastered in 2 sessions, R4 as LBC |
| 3 | Memory vs skill | the beat cannot be memorised: keys, cells, progressions and the pieces for tap-along all rotate; thinning removes the external clock |
| 4 | Take → tier → level | `comboTier` through `creditOf` and `promote()`; no second scorer; `verdictOf` stays the grader |
| 5 | Ready, round, level; retry; decay | AM §2.3 and §4; rounds per LBC R6 (Pulse and Subdivision include a slow record) |
| 6 | Challenge keeps rising | the rungs and the slow down-challenge (VL §9.1) keep rising while the shown level waits; beyond-L8 rows |
| 7 | Courses | keys rows here; guitar, bass and drums share the measures (one engine); Ear stays standalone |
| 8 | Modules | §7 |
| 9 | Inputs | MIDI all; mic all but `place`; uncalibrated route: relative measures only |
| 10 | Day 1 | P0.1 tap-along at L0 is the first Time step once TC3 gives the Pulse L0–1 steps a first-unit path position (today path.ts holds `k-rhythm` back to later units); the Pulse row never shows 0 (the AheadTag rule) |
| 11 | Returner | untimed first take after a long gap (rubato rule); click level per item restarts one lower (memory `sparse-click-proposal`); levels never fall |
| 12 | Strong player | §3.5: two sessions per step at most; placement skips levels |
| 13 | Teacher view | §7 |
| 14 | Offline, reload, device switch | takes stored as today; a switch from MIDI to mic drops `place` only |
| 15 | Gaming | §10.3 |
| 16 | Wrongly held back | M2 fixed (P4.1); swing never asked below ♩60; odd meters never asked to thin; `place` never required while in shadow |
| 17 | Every number | sourced, kept from code, or **guess** with §10.4 |
| 18–19a | Screenshots, one screen, text fits | display changes (§5.5) wait for a mockup; at build, Hebrew + English at 390 px and 320 px with the longest lines |
| 20 | No two layers | the sparse-click notice reuses `clickNotice`; the re-tier is written once (contentTier and subRungs in one pass); T1 is log-only beside the frozen whole-take drift, deleted or promoted on Q4; bass `barDrift` and drums `gapMean` are different live measures, left in place and listed for a later conformance task (§5.3) |
| 21 | Amended specs | LBC §4.5–§4.7 (this commit), SPECS-INDEX (this commit); on acceptance, VAR §2.8 (`bar2`, `bar4`), CAL §3.9–§3.11, AM §3.6 (`takeLog` fields), KNOWN_EMPTY |
| 22 | Owner principles | one engine; mockup before display; Hebrew רמה; `<bdi>`; no emoji; no zeros; legends; text fits; one screen; pass rules frozen; verified theory; public-domain music only, nothing composed; timing cue always (count-in, click, now-cue, notice on sparse clicks); never a bare not-yet |

### 12a. Red team (fresh-context review, round 1, 2026-12-14)

A fresh-context investigator read the draft, the spec-check checklist, LBC, VAR, VL and the cited code. It found 18 findings, 1 of them a blocker. All are applied.

| # | Sev | Finding | Fix |
|---|---|---|---|
| B1 | blocker | §4.3 let Pulse items carry `pedal`, `place` and `swing`, against VAR §7 (time-family items: no pedal, swing or place); the swing floor ♩60 contradicted VAR §7's ♩90 | the Pulse row follows VAR §7; swing rides on `k-vocab`; place rides on other material; VAR §7's floor amended to LBC §6.3's ♩60 (§13) |
| 2 | major | T1 (drift over click-free bars) is undefined for `13` / `24` / `one`, which click in every bar | T1(b), the click dependence on unclicked beats; T1(a) only on `gap`, `bar2`, `bar4` |
| 3 | major | merging bass `barDrift` and drums `gapMean` into one module would move live verdicts | they stay; T1 is beside them, log-only; goldens pinned; unification listed for later |
| 4 | major | the sparse-click notice already exists (`clickNotice`); a new one would be a second layer | reused (M4, U3, TD9) |
| 5 | major | wiring for the new steps was missing (ROWS, subRungs, placement, level test, the path's `KEYS_LATER`) | the TC3 wiring list; Day 1 needs the first-unit path position |
| 6 | major | the fermata length and the rit. ramp were undefined; a ramp model would change verdict inputs | rit. / accel. as per-beat step ratios (existing `TempoChange`); the fermata split and re-anchored, golden-pinned (§5.3) |
| 7 | major | tap-along on the mic hears the playback; the strong beat was unmeasured | MIDI or screen tap only; the strong beat is asked, not measured |
| 8 | major | the 3 s limit contradicted `bar2`, `bar4`, `gap` and `24` at ♩36 | scoped to slow takes; `24` only at ♩40 or faster |
| 9 | major | compound 9/8 at L7 broke the "ABRSM breaks ties" rule (A6-S 9/8) | compound 9/8 → Subdivision L6; the aksak grouping marked [I] |
| 10 | major | note values and targets were not given per step | the U5 table (§3.3) |
| 11 | major | the beyond-L8 "no count-in" broke `timing-cue-always` | a one-bar count-in kept, the now-cue on |
| 12 | minor | LBC and SPECS-INDEX were not yet amended | applied in this commit |
| 13 | minor | `gap` written as 3 + 1 bars; `withThin` sets [1, 1] | one bar on, one silent |
| 14 | minor | the rung names collided with LBC R3 / R4; non-`thinnable` meters left U3 undefined | rungs renamed U1–U6; U3 skipped there, the full click is the grade |
| 15 | minor | T3 ignored the 25 ms mic floor | both floors stated |
| 16 | minor | §4 omitted by-ear, sing and memory, and the Time × Time pairs | added (§4.4) |
| 17 | minor | code citations off by one (analyze.ts:565 / 567, drumAnalyze.ts:277); analyze.ts:835 misdescribed | corrected |
| 18 | minor | "♩8 slower" is not a tempo; the Hebrew syllables did not match | rewritten |

Blockers left: **0**. A round 2 was not needed: the one blocker was a table contradiction with VAR, fixed as the reviewer proposed.

---|---|---|---|
| B1 | blocker | Pulse L4 required `place`, which VS §10 keeps in shadow (credits nothing), so L4 was unreachable | P4.1 (pause, then a tempo; A4-S) carries L4; `place` joins on Q1 |
| B2 | blocker | the first draft made T1 (bar drift) fail takes: a pass-rule change without data | T1 is shadow and feedback only; Q4 |
| 3 | major | "triplets measured" collided with swing: `measureSwing` on a triplet grid | swing ✗ on triplets and tuplets (§4.3), as VAR §2.8 |
| 4 | major | generated "rhythm studies" risked composed melody | closed cell list on technical material only (§3.4); test TD2 |
| 5 | major | changing time listed in both Subdivision L8 and Odd meters L8 | one owner: Odd meters (§2.4) |

| 7 | minor | the 9/8 aksak (2+2+2+3) and the compound 9/8 were confused | split: aksak = Odd meters L6, compound = Subdivision L7 (§1.1) |
| 8 | minor | bar drift written per instrument | one module (§5.3) |

Blockers left: **0**.

---

## 13. Amendments to other specs

- **LBC §4.5–§4.7** (applied in this commit): the rows of §2.1–§2.3 with the §2.4 differences, and a pointer to §3 for the in-level ladders.
- **VAR §2.8:** the click values `bar2` and `bar4` (LBC already names them); swing ✗ on triplet and tuplet grids, restated.
- **VAR §3.3:** the §4 rows that are new: `slow` × `pedal` ✓; `place` × `hands` ✗; slow × improvisation ✗ v1.
- **VAR §7:** the swing floor ♩90 → ♩60, as LBC §6.3 already decided.
- **VL §9.4:** T1 replaces "drift: `tempoDrift` over click-free bars" with the bar-drift slope (shadow); the frozen whole-take drift stays the verdict.
- **AM §3.6:** `takeLog` gains `t1…t7`.
- **CAL §3.9–§3.11:** the rows of §3.3; `k-rhythm-1` option 2 → L3.
- **subAreaLevels.ts KNOWN_EMPTY:** every `pulse@*` and `subdivision@*` row removed when TC3 lands.
- **SPECS-INDEX:** this spec's row (applied in this commit).

---

## 14. Owner questions (each with a default) — answered 2026-12-14: the owner approved every default

1. **Pulse Level 4 while "ahead / behind the beat" is still being tested in the background.** Default: Level 4 is met by "a pause, then back in tempo" plus the ♩50 slow record; "ahead / behind" joins once its background test ends.
   - עברית: ברמה 4 של <bdi>Pulse</bdi>: לעבור עם "עצירה וחזרה לטמפו" ועם הטמפו האיטי <bdi>♩50</bdi>, עד שבדיקת "לפני/אחרי הפעמה" תסתיים (ברירת מחדל)?
2. **Tapping the beat along a piece the app plays (Levels 0–1).** Default: it counts for Pulse, the way ABRSM and Trinity ask you to clap the pulse of a piece.
   - עברית: הקשה על הפעמה לצד יצירה שהאפליקציה מנגנת נספרת ל־<bdi>Pulse</bdi> ברמות 0–1 (ברירת מחדל)?
3. **16ths move from Level 2 to Level 3,** where ABRSM first asks for them. Default: yes. Your shown levels never fall.
   - עברית: להעביר את השש־עשריות מרמה 2 לרמה 3, כמו ב־ABRSM (ברירת מחדל: כן; הרמות שכבר הוצגו לא יורדות)?
4. **The new timing measures** (drift without the click, uneven 8ths and 16ths, triplets against duplets, group lengths in odd meters). Default: named in the feedback and logged in the background only; the pass windows stay as they are; you see the numbers after 10 sessions of Time practice.
   - עברית: המדדים החדשים מופיעים רק במשוב ונרשמים ברקע; חלונות המעבר לא משתנים; אחרי 10 אימוני זמן תראה את המספרים (ברירת מחדל)?

---

## Sources (fetched 2026-12-14)

- e-musicmaestro aural guides: ABRSM grades 1, 3, 4, 5, 6, 7, 8; Trinity grades 1, 4, 5, 6 — https://www.e-musicmaestro.com/auraltests/guides/
- Trinity College London, aural test parameters — https://www.trinitycollege.com/qualifications/music/resources/general-resources/aural/aural-test-parameters
- RCM, *Musicianship Addendum 2024* — https://teacherportal.rcmusic.com/ ; RCM *Piano Syllabus 2016* — https://files.rcmusic.com/sites/default/files/files/S41_PianoSyllabus_2016_online_f.pdf ; RCM "Ask an Examiner: Sight-Clapping Requirements"
- Dalcroze Society of America, "Quick reaction" — https://dalcrozeusa.org/teaching-technique/quick-reaction/
- GIML, "Rhythm content" — https://giml.org/mlt/lsa-rhythmcontent/
- F. T. van Vugt, H.-C. Jabusch, E. Altenmüller, *Frontiers in Psychology* 4:134 (2013) and 3:495 (2012) — https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2013.00134/full
- B. H. Repp, J. London, P. E. Keller, "Production and synchronization of uneven rhythms at fast tempi", *Music Perception* 23(1):61–78 (2005)
- Continuation-tapping drift — https://pmc.ncbi.nlm.nih.gov/articles/PMC9705557
- ABRSM 2025–26 and Trinity 2023 piano syllabi: as read for LBC §1 [V, 2026-12-14]; RST for Repp 2005 / 2006, London, Bååth, Miller, Berklee
