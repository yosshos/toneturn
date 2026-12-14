# SPEC — Pedal: the damper, soft and sostenuto pedals as a measured, levelled Touch sub-area and variation axis (v1.1, 2026-12-14)

Doc status: canonical — v1.1, owner-approved 2026-12-14 with all 4 defaults of §15 (spec-check run, §11–§14); v1.1 records piano-depth D's pedal × improvisation proposal (last section); v1, the pedal skills sourced (ABRSM, Trinity, RCM; Banowetz, Rosenblum, Neuhaus, Gieseking-Leimer via a fetched survey), the CC64 / CC66 / CC67 measurement (today's windows keep the verdict; named faults in feedback; tempo-relative windows frozen until data), the L0–L8 + beyond table on SPEC-LEVELS-BY-COMBINATION's three components, the in-level step ladder per level (owner addition), pedal as a variation axis (values, conflicts, load), per-axis grading lines, piece variants, staff marks and legend, sims and tests; spec-check round 1 and red-team round 1 applied (3 blockers fixed); docs only, 4 owner questions open (2026-12-14)

Docs only. This spec changes no app code.

**Why (owner, 2026-12-14).** Pedal has been named only in passing: the Touch sub-area `pedal` "from Level 4" (subAreas.ts:72), one axis value in VAR §2.7, five rows in LBC §4.4. It was never specified in depth the way Touch dynamics and articulation or Time pulse were. Owner addition the same day: pedal must be **fully levelled**, with the L0–L8 (+ beyond) table **and** the difficulty steps a learner climbs inside each level, using the structure the other sub-areas use.

**Legend.**
- [V-web] read this session (2026-12-14) on the web; "secondary" means the claim was read in a source that cites the named author, not in the author's own book.
- [V-repo] verified earlier in a repo doc, or measured by existing code (named file:line).
- [A] owner decision. [I] app choice with no published source. [U] unverified: never a basis, never offered.
- **guess** marks a number with a calibration plan (§10.4).

**Reads with:** SPEC-VARIATIONS v2 (VAR), SPEC-VARIATION-LOAD v1 (VL), SPEC-VARIATION-STEPS v1 (VS), SPEC-LEVELS-BY-COMBINATION v1 (LBC, its §13a owner answers), SPEC-AREA-MEASURE v1.3 (AM), CALIBRATION-PIANO-GRADES (CAL), RESEARCH-CONCURRENT-AXES-2026-12-14 (RCA). The axis-depth audit of every other axis and sub-area is `docs/AUDIT-AXIS-DEPTH-2026-12-14.md`.

---

## תקציר בעברית

- פדל הופך לתת־תחום מלא ב־Touch: מדידה מ־MIDI (CC64, וגם CC66 ו־CC67); חלונות הזמן של היום נשארים, והמשוב אומר מה הוחמץ ובכמה מ״ש; טבלת רמות 0–8 ומעבר לה, ובתוך כל רמה סולם צעדים: בלי טמפו → החלפה פעם בתיבה → פעמיים בתיבה → בכל אקורד → עם בס זז → בטמפו של הרמה → עם ציר נוסף.
- ערכי הציר: פדל לגאטו (מסונכפ), פדל לפי ההרמוניה בלי סימון, חצי פדל, ובלי פדל (לגאטו באצבעות). פדל ישיר הוא תרגיל ברמה 2.
- במיקרופון הפדל לא נמדד (כמו Touch). לא נשמע טשטוש באמינות.
- משוב: שורה אחת שאומרת מה נמדד מול היעד, ובאיזו תיבה.
- 4 שאלות לבעלים, עם ברירת מחדל.

---

## 0. Summary

1. **Skills (§2).** Seven pedal skills, each tagged. The boards say little and late: Trinity sight-reading "simple pedalling" at G5, "needed, not always marked" at G6, "essential" at G7; ABRSM sight-reading right pedal at G6, una corda at G7; **RCM tests no pedal at all**, in technical tests or sight-reading, and lists Banowetz and K. U. Schnabel only as reading [V-web]. Technique names and style guidance come from a 2025 peer-reviewed survey that cites Banowetz, Neuhaus and Gieseking-Leimer [V-web secondary].
2. **Measurement (§3).** CC64 against note onsets, note-offs and the harmony change. **The clean verdict keeps today's windows** (pedal.ts, `tolBeat` included) on existing values. Four named faults, **late** (lift after the new chord, or the bass let go before the catch), **early** (down with the new chord), **held through** (blur) and **gap** (a dry break), are named in the feedback line with their ms and bar from day 1, **without changing what is clean**. Tempo-relative windows and gating on the new faults are a **frozen proposal** until real data (§3.3, Q3; resolution gate). Half pedal from continuous CC64 per device. CC67 kept; **CC66 captured** (new). The pedal state at take start is seeded. Mic: not measured, waived like Touch.
3. **Levels (§4).** LBC §4.4's five gating rows are kept and made concrete. L0–3 are practice and credit (the sub-area gates from L4). Each level has an **in-level ladder** (§5) of 4–6 steps.
4. **Axis (§6).** `pedal` gains values `harmonic` (unmarked, L6), `half` (L7, continuous pedal) and `dry` (finger legato, no pedal; L4) beside `legato` (L4); `direct` is a content step at L2, not a variation value. `dry` is the only value that combines with `artic`.
5. **Grading (§7).** One verdict per axis, ≥ 80 % of the changes (the existing share, kept); on the new `harmonic` and `half` values, extra lifts beyond the changes also fail the axis (anti-pumping). One line per miss naming the ms and the bar.
6. **Pieces (§8).** Variants "without pedal", "with legato pedal", "half pedal" filtered by piece style; credit Touch · pedal only.
7. **Marks (§9).** The existing "Ped." bracket renderer, plus ½ Ped., senza Ped. and sost. Ped. marks and four after-take marks, each in the legend.
8. **Sims and tests (§10).** 10 test files.

**Resolution gate (spec-check step 0).** `churn.py 7` (run 2026-12-14 in the main checkout) reports DIMINISHING RETURNS on RECORD_MIN and RECORD_SHARE (each changed twice in 7 days). This spec touches neither. No pass rule moves: item pass, RECORD_MIN, RECORD_SHARE, the 80 % change share, the windows that decide a clean change, and the 3-records ladder stay frozen (memory `pass-rule-freeze`).
- **The one measure change that was proposed** (tempo-relative windows, new faults gating) has an intuition-only basis, a small delta (it changes the verdict only on changes faster than about one a beat: today's `k-pedal` steps run ♩50–84 with changes every 2–4 beats, so ≈ 0 takes a week for the owner), and a safety net (the promotion round, spaced review). By the gate it is **not built**: frozen as §3.3's proposal and logged in shadow (§10.4) until real-user data exists.
- **Learner-facing delta of what is built:** a MIDI learner with a pedal gets pedal content at every level L2–L8 (today L2, L4, L7 only, KNOWN_EMPTY at 5, 6, 8): about 10 new steps, ≈ 2–4 sessions a level from L4 (LBC's estimate for a gated area). Every miss names its ms and bar.
- **Cost:** ≈ 20 agent-hours, 10 test files (§12).
- **Safety net:** levels never fall (AM §2.6); a waived or empty cell is not required (SPEC-PRACTICE-BY-SUBAREA Q15); the promotion round.

---

## 1. The code today (redesign-v2 at aff0c3693)

| What | Where | Note for v1 |
|---|---|---|
| Grading | `analyzePedal`, pedal.ts:81 | styles `direct`, `legato`, `half`; windows in fixed ms: legato lift −200…+250 ms, catch +30…+450 ms; direct down −120…+200 ms, up before the next change + 60 ms; pass ≥ 80 % of changes |
| Half pedal | `analyzeHalf`, pedal.ts:37; `HALF_RANGE` [12, 58], `FULL_LIFT` 6, `continuousPedal` pedal.ts:34 | dip into 12–58 within −200…+450 ms, back ≥ 64 by +700 ms; a switch pedal is graded as legato and the line says so |
| Capture | DrillTake.tsx:1530–1548 | CC64: **every sample only on half-pedal drills**, transitions elsewhere; CC67 transitions; **CC66 not captured** (it reaches only the sound engine, piano.ts:1263) |
| MIDI input | midi.ts:167–183 | all CC values pass to listeners; `pedalInvert` flips CC64 |
| Touch hook | `pedalOf`, touch.ts:642 | graded where `goal.pedal` is set; elsewhere soft "blur" information over `harmonyChanges` (touch.ts:626) |
| Soft pedal | `unaCordaOf`, touch.ts:905 | soft information where a score writes una corda; no claim without CC67 |
| Content | `control-10` (L2, direct + legato), `k-pedal-1` legato through broken chords (L2), `k-pedal-2` syncopated (L4), `k-pedal-3` half over a held bass (L7, CAL move) | contentTier.ts:124, 203; keysPop.ts:224–313; ladders ♩56–84, ♩50–72; all 8-bar generated progressions of common pop / classical degrees |
| Empty cells | subAreaLevels.ts:57–59 | `pedal@5`, `pedal@6`, `pedal@8` |
| Marks | vfMarks.tsx:87–102 ("Ped." + bracket + change notch); perfMarks.ts:45 (`ped` in the legend order); phraseMarks.ts:224 (reading passages get pedal per harmony from L6); piece import piece/toDrill.ts:43 | one renderer, already in the "Marks" legend |
| Settings | SettingsScreen.tsx:1110 (pedal test: on/off only) | records no device flags |

**Three mismatches found.**
- AM §3.7 states "change within ½ beat of the mark, no blur over ¼ beat" and "half pedal (CC64 40–90)". The code uses fixed ms windows on drills, widened to ±½ beat (`goal.tolBeat`, pedal.ts:96–103) only on pieces and reading, and 12–58 for half pedal. This spec states the code as the rule and corrects AM §3.7 (§13).
- `pedalWas` starts `false` on every take (DrillTake.tsx:1534) and CC64 is stored only on change, so a pedal still down from the previous take loses its first lift (graded `no-up`). Fixed by seeding (§3.1).
- VAR §2.9 holds half pedal as [U] "whether the owner's device sends continuous CC64". The code already detects it per take (`continuousPedal`). v1 turns that into a per-device flag (§3.5).

---

## 2. The pedal skills (sources)

### 2.1 Where the boards ask for pedal [V-web]

| Board | Technical work | Sight-reading | Pieces |
|---|---|---|---|
| ABRSM 2025–26 | none | right pedal from G6; una corda G7 (LBC §1, A6-S, A7-S) | marked in the edition, any grade |
| Trinity 2023 | none | "simple pedalling" G5; "pedalling needed, not always marked" G6; "pedalling essential" G7–8 (LBC §1) | marked, any grade |
| RCM 2022 | **none** | **none** | marked; the syllabus's reading list names Banowetz, *The Pianist's Guide to Pedaling*, and K. U. Schnabel, *Modern Technique of the Pedal* (syllabus PDF, text search of the whole file, p.131) |

So the boards anchor **when** pedal is demanded unprompted (G5–G7), not **which technique**. The technique ladder below rests on the pedagogy sources and on [I].

### 2.2 The skills

| # | Skill | What it is | Source |
|---|---|---|---|
| S1 | **Direct (rhythmic, "straight") pedal** | down with the key, up before the next harmony; no join | Banowetz 1985 calls it the easiest pedal [V-web secondary: Al Bakri 2025, *Per Musi* 26, "Pedalization: types, characteristics, and techniques of the right piano pedal"]; Yamaha Music Educators, "Piano pedagogy: pedaling" [V-web] |
| S2 | **Legato (syncopated, overlapping) pedal** | lift as (or just after) the new chord sounds, press again just after; joins chords without blur | Yamaha page: three names for one technique, the change "just after the new notes sound"; too early leaves gaps, too late muddies [V-web]; Al Bakri 2025 ("late" pedal, after Venino 1921) [V-web secondary]; code `analyzePedal` legato [V-repo] |
| S3 | **Change on the harmony, not the bar line** | the pedal follows the harmonic rhythm, including anticipations | Trinity G6 "needed, not always marked" [V-web]; the musical reason (a change of harmony blurs) is the Yamaha page's [V-web]; `k-pedal-2` [V-repo] |
| S4 | **Half and partial pedal** | a partial lift that clears the upper strings while the low ones ring | Gieseking & Leimer and Gebhard, cited by Al Bakri 2025 [V-web secondary]; Neuhaus for the quarter pedal, same source [V-web secondary]; Yamaha page names half and quarter pedal [V-web]; no board names it [V-web, CAL §3.8] |
| S5 | **Flutter (vibrato) pedal** | quick shallow repeated lifts that thin the sound | Yamaha page; Al Bakri 2025 (after Lui 2020: needs advanced leg control) [V-web / secondary] |
| S6 | **No pedal: finger legato** | the line joined by the fingers alone, the pedal up | the skill is implied by every legato-unless-stated scale rule (ABRSM p.14, LBC §1) [V-web]; as a *style* claim for Bach it is **not** made: Al Bakri 2025 rejects "Bach with no pedal" and quotes Neuhaus on a Baroque pedal that is "careful and extremely economical" [V-web secondary] |
| S7 | **Una corda (CC67) and sostenuto (CC66)** | soft pedal: a colour; sostenuto: holds only the notes down at the press | ABRSM una corda in sight-reading G7 [V-web]; the Yamaha page calls both "under-utilized" and leaves them out [V-web]; MIDI numbers: CC64 sustain, CC66 sostenuto, CC67 soft [V-web Hass ch. 3 for CC64; others makers' manuals, VAR §2.7] |

### 2.3 Style differences (used only for piece variants, §8, and the copy)

| Style | Pedal | Source |
|---|---|---|
| Bach / Baroque | short, transparent, sparing; straight, half and quarter pedals; never a long legato wash | Al Bakri 2025 citing Neuhaus [V-web secondary]. The app never says "no pedal in Bach"; it offers "without pedal" as a finger-legato exercise only |
| Classical (Mozart, Haydn, early Beethoven) | short; mainly straight and late pedal at harmonic events, accents, cadences; never over staccato | Al Bakri 2025 (citing K. 545) [V-web secondary]; Rosenblum 1993, *Performance Practice Review* 6(2), a survey of pedalling from the 18th century — read as bibliography only [V-web, title and scope]; its "special effect until the 1820s" point is cited from *The Chopin Review* 2020 [V-web secondary] |
| Romantic | broad, central to the sound; legato pedal at every harmony, half pedal over held basses | Al Bakri 2025 [V-web secondary] |
| Jazz ballad | legato pedal per chord under left-hand voicings | [I]: no source fetched this session; copy makes no style claim |

**[U], held:** "ghost", "eighth" and "articulation" pedals (Al Bakri 2025 lists them, with no source or attributed to one teacher). Never offered.

---

## 3. Measurement

### 3.1 What a take records (MIDI)

- **CC64 every sample on every take of a pedal item** (today only on half-pedal drills). The stream is small (a pedal sends at most ~ 30–60 values a second while moving [I]), and it lets every analysis read depth. `transitions()` (pedal.ts:69) stays the on/off view.
- **CC67** as today; **CC66** captured the same way (new, DrillTake.tsx beside the CC67 branch).
- Note-ons **and note-offs** (already recorded) — the lost-bass fault needs the bass key's release.
- `pedalInvert` (midi.ts:169) stays the only polarity fix.
- **Seeding (red team B2).** midi.ts keeps the last CC64 value per device (one number). At zero of each take the capture writes a first event `{at: 0, down, value}` from it, so a pedal still down from the previous take (hands-free chaining) is known, and its first lift is seen.

### 3.2 The change point and the interval

For each harmony change at beat b (from `goal.pedal.changes`; on unmarked generated material from the generator's own known changes; on a piece from its engraved `pedalMarks` starts; never from `harmonyChanges` bass-line detection on unmarked real music, which counts passing bass notes, touch.ts:626):
- **T (verdict)** = the expected time of b (`expMs`), as today.
- **T (feedback)** = the onset of the **lowest new note of the new harmony, in either hand**, within ±½ beat of b; when that note is missing or wrong, the expected time. Feedback ms are reported from the played chord, so "120 ms late" means late against what the learner actually played.
- **Untimed takes** (the first take of a new step, memory `rubato-then-tempo`): there is no expected time. T = the played new-harmony onset, I = ∞ (every window at today's value), the order of changes from the notes. If a change's notes are not played, that change is not judged.
- **I** = the time to the next change (or to the end), in ms.

### 3.3 Windows

**The verdict (built): today's windows, unchanged.** Drills use pedal.ts's ms windows (below, "Today"); pieces and reading keep `tolBeat` (±½ beat, never tighter). Nothing that is clean today becomes unclean.

**The proposal (frozen until data; Q3).** Each window becomes `clamp(f × I, lo, hi)`, with today's value as `hi` and `tolBeat` kept as a floor where set. At slow tempi nothing changes; at fast changes the windows shrink with the music [I; fractions **guess**]. It is logged in shadow (§10.4) and goes live only on an owner decision with the shadow numbers in hand.

| Value | Event | Proposed window (relative to T) | Today (pedal.ts, the verdict) |
|---|---|---|---|
| `legato` | lift | from −clamp(0.15 I, 80, 200) to +clamp(0.20 I, 100, 250) ms | −200…+250 |
| `legato` | catch (down) | from **+30 ms** to +clamp(0.35 I, 150, 450) ms, **and before the new bass key is released** | +30…+450 |
| `direct` | down | −clamp(0.10 I, 60, 120) … +clamp(0.15 I, 80, 200) ms | −120…+200 |
| `direct` | up | before the next T + 60 ms | same |
| `half` | partial lift | dip into the device's half zone (§3.5) within −clamp(0.15 I, 80, 200) … +clamp(0.30 I, 150, 450); back ≥ 64 by +clamp(0.5 I, 300, 700) | −200…+450 / +700 |
| `dry` | none | CC64 below 64 for the whole take (continuous pedal: below the device's half-zone floor) | — |

- **+30 ms** is kept as the earliest catch: dampers need time to fall, so a catch sooner re-takes the old sound [V-repo pedal.ts; the reason is the Yamaha page's "too early … too late" in reverse: too *soon* a catch = blur [V-web]]. Its exact value is a **guess** kept from code.
- **Worked example.** Changes once a bar at ♩60 in 4/4: I = 4000 ms, so every window sits at today's value. Changes every beat at ♩120: I = 500 ms: lift −80…+100, catch +30…+175. Today's +450 ms catch accepts a pedal that comes down nearly at the *next* change; the shadow log will show how often that happens.

### 3.4 Faults (named in feedback; one per change, in this order)

The verdict of a change is today's (`analyzePedal`). The fault is the **name** the feedback line gives to a change, and the shadow log's record. A change that is clean by today's windows gets no fault line, except `lost-bass` and `gap`, which are shown as a "Why?" note, never as a miss.

| Fault | Applies to | Test | Learner meaning |
|---|---|---|---|
| `held` (no change across a harmony) | `legato`, `harmonic`, `direct` | pedal down at T − 150 ms and no lift in the lift window | blur: two harmonies ring together |
| `late-lift` | `legato`, `harmonic` | the lift after the lift window | blur at the start of the new chord |
| `early-catch` | `legato`, `harmonic` | the catch before +30 ms | the old sound caught again |
| `lost-bass` | `legato`, `harmonic` | the new bass key released **before its written value ends and before the catch** | the bass drops out |
| `late-catch` | `legato`, `harmonic` | the catch after the catch window, the bass still held | a dry moment |
| `gap` | `legato`, `harmonic` | the lift comes before T and the score has **no written rest** there, and nothing sounds for > **40 ms** (**guess**), counted from the notated sounding time | an audible hole |
| `no-catch` | all pedal-down values | no catch before the next change | dry from here |
| `late-down` / `blur` | `direct` | as today | as today |
| `full-lift` / `no-half` / `late-back` | `half` | as `analyzeHalf` today, against the device zone | as today |
| `extra-lift` | `harmonic`, `half` (new values only) | lifts that fall in no change window, counted over the take | pumping instead of following the harmony |
| `pedal-down` | `dry` | CC64 ≥ 64 at a note onset | the pedal was used |

- **Precedence.** One fault per change: the first row that applies. `lost-bass` comes before `late-catch` because the cause is the hand, not the foot.
- **Anti-pumping (red team B1).** On `harmonic` and `half` (new values, so no existing verdict moves), the axis is **not met** when extra lifts exceed **½ × the number of changes** (**guess**; calibration §10.4). On `legato` and `direct` extra lifts stay harmless to the verdict (frozen) and are named in "Why?" only.
- Every fault carries its **signed ms offset** from the nearest edge of today's window (or the gap length) and its bar.

### 3.5 Half pedal and the device flags

- **Flags, per device, re-verified per session (red team #11).** `pedal` = a CC64 event seen this session or in the device's last 3 sessions; `pedalContinuous` = a CC64 value between 7 and 120 seen (`continuousPedal`, pedal.ts:34); `cc66`, `cc67` likewise. The flags live on the device (memory `device-settings`).
- **A flag change applies from the next session**, never mid-ladder: a learner whose pedal is found continuous on Tuesday keeps Tuesday's L7 requirement until the next session.
- **The owner's Kawai ES920 is not assumed either way**: it is detected [U device; the code supports both].
- **Device zone.** The half zone is device-specific (the CC value where dampers start to touch differs by maker [I]). The Settings pedal test gains one step, "press the pedal slowly all the way, then lift slowly", which records the device's min and max. The zone is then `[min + 0.10 × span, min + 0.45 × span]` (**guess**; on a 0–127 pedal this is ≈ 13–57, today's [12, 58]). Without the step, today's [12, 58] applies.
- **On a switch pedal** half values are never candidates (§6), and the L7 pedal cell is waived as LBC §4.4 says (Q1 asks whether to substitute instead).

### 3.6 CC66 and CC67

- **Una corda (CC67):** where a passage writes *una corda*, the take checks CC67 ≥ 64 under those notes and up at *tre corde* (today `unaCordaOf`, soft information). v1 makes it **graded in reading and pieces from L7 on a device that has sent CC67** (ABRSM A7-S); never a drill variation (a colour switch, VAR §2.9).
- **Sostenuto (CC66):** pressed after a bass is struck and while it is held; the bass rings, the upper notes stay clean. Measure: CC66 down within the bass note's held time and before its note-off, held to the marked end. **Credit only, beyond L8**, on a device that has sent CC66; never a gate. No board asks for it.

### 3.7 The microphone

- **Not measured.** Under the pedal the release is not heard, and blur in a room recording cannot be told from reverberation, string resonance or the learner's own legato at a level a grade could rest on [I]. micTouch.ts already excludes pedal (MIC_TOUCH header).
- **Could be detected later:** a held-through harmony shows as the old chord's partials still present after the new onset (chroma overlap). That needs its own validation study on real pianos and phones; it is **not** part of v1 [U].
- **So:** pedal is MIDI-only, **waived on mic** like Touch. A mic learner never sees pedal values or the Touch · pedal gate (AM: Touch is MIDI-only). The intro mini-lesson already says so (familyKeysGuitar.ts:106).
- **MIDI without a pedal:** with the `pedal` flag off (§3.5) the sub-area is **waived** for that learner (R3-style waiver, LBC §3: "no offerable item on this learner's input"), and the Touch · pedal row shows one line, no zero: "Needs a sustain pedal" / "צריך פדל". A learner with a pedal who has not pressed it yet is in the same state; the first CC64 turns the gate on **from the next session** (§3.5), and from then on the gate follows the normal promotion rule (AM §2.3) for the level the learner is heading for. Shown levels never fall (AM §2.6).

---

## 4. Per-level table L0–L8 + beyond

Columns as LBC §4: **(a)** the grade (what is new, cumulative), **(b)** k_req (other axes in the same take), **(c)** the fast target on textured material (×r(L) on the material's target, LBC §2.3) and the slow floor (none: no source names a slow pedal demand, and slow changes are easier [I]). The (a) rows **keep LBC §4.4** and make them concrete; the differences are listed in §13.

| L | (a) new grade | Values | (b) | (c) | Anchors |
|---|---|---|---|---|---|
| 0–1 | none (no pedal content; finger legato is articulation) | — | — | — | the boards start pedal at G5–G6 |
| 2 | practice (content steps, credit only): direct pedal on block chords; legato pedal once a bar (`control-10`, `k-pedal-1`) | — (content, not variation values) | 0 | ×1 | CAL §3.8 "OK as practice"; pieces with pedal marks from Initial, optional [V-web, CAL] |
| 3 | practice: legato pedal once a bar over a moving left hand | — | 0 | ×1 | [I] |
| **4** | **gate**: legato pedal at each harmony, **once a bar** then with changes inside the bar (`k-pedal-2`, as today), marked; the bass held through the catch; finger legato with the pedal up (`dry`) | `legato`, `dry` | 1 | ×1 | T5-S simple pedalling; A6-S right pedal (one level early, as VAR §2.10 and LBC §4.4) |
| 5 | changes **twice a bar** with a moving bass, marked | `legato` | 1 | ×0.92 | T5-S; LBC §4.4 L5 |
| 6 | **unmarked**: the pedal follows the harmony (marks at the start only, then none; the chord chart, then none) | `harmonic` | 1 | ×0.83 | T6-S "needed, not always marked"; A6-S |
| 7 | **half pedal** over a held bass (continuous pedal); **waived on a switch pedal** (LBC §4.4; Q1) | `half` | 1 | ×0.81 | T7-S "essential"; CAL `k-pedal-3` → L7 |
| 8 | legato or harmonic pedal under a `loud-shape` with a `balance` (melody over accompaniment, PD Romantic sections) | as L4–L7 | 2 | ×0.80 | T8-S; LBC §2.2 (pedal L8 = 3 axes within K) |
| 8+ | beyond-zone records (LBC §13a): pedal + 2 axes at higher tempo ratios; flutter and sostenuto as practice; **k = 3 only once PD10 shows material that holds it** | + `flutter` (practice), sostenuto | 2 (3 later) | ×0.80 | RCA ceiling 3–4 |

**Monotonic** (LBC §2.5, red team #5): each row's **scope is at least as hard** as the row below (density, marks, texture, half depth), k_req and F are non-decreasing, and there is no slow floor. Value sets are not literal supersets (L7 asks `half`, not `dry`), as LBC §2.5 already allows ("a record at tier ≥ t counts at t"). The L7 waiver on a switch pedal never makes L7 easier than L6: the cell is simply not required. Test PD1.

**Una corda** is graded in reading and pieces from L7 (§3.6); it is a reading mark (LBC R5 lists pedal among the mark kinds from L4), not a row of this table.

---

## 5. In-level steps (owner addition)

### 5.1 The structure, as Touch and Time use it

A learner climbs inside one level through **three layers**, the same ones every Touch and Time sub-area has:
1. **Content steps:** the drill steps at that content tier, in a fixed order (as `control-3…5` at dynamics L2, the `k-rhythm` steps, the `k-odd` steps at L6–7). Each step is a separate item family, all 12 keys.
2. **Per item:** untimed first (memory `rubato-then-tempo`), then the tempo ladder from the start to the item's target (the one tempo engine, `stepCap`, the learner's rate; memory `tempo-step-inputs`).
3. **The combination:** from L4, the level's k_req other axes on a mastered base, started at `COMBO_START` × ρ̂ × base and climbed to the ceiling, mastered in 2 sessions (VL §5). That is what R3 (`combo`) reads.

The step-down (VS §2.3) moves one axis down after misses; the item's own ladder handles the tempo.

### 5.2 The dimensions a pedal step moves

| Dim | Easier → harder | Why it is harder |
|---|---|---|
| **D density** | once a bar → twice a bar → every beat / every chord → irregular (anticipations, harmonic rhythm changing) | less time I: windows shrink (§3.3), the foot must move more often |
| **X texture** | block chords → broken chords (RH) → moving bass (LH 8ths, Alberti) → melody over accompaniment, both hands | the bass is released sooner (lost-bass risk), more notes per window, the ear must find the change |
| **M marks** | marked every change → marked at the start only → unmarked | the learner decides where |
| **C cue** | chord chart above the staff → no chart | the harmony must be read or heard |
| **T tempo** | untimed → start → the level's target ×r(L) | as every item |
| **A axes** | alone → + k_req(L) | the combination |

### 5.3 The ladder per level (step ids are proposals; ✓ = exists today)

Each line is one content step, in climbing order. Every step runs untimed → tempo ladder → target. The last line of each gating level is the combination R3 reads. **One step id has one content tier** (contentTier.ts); no step is listed at two levels (red team #4).

| L | Step | D | X | M | Material | Id (tier) |
|---|---|---|---|---|---|---|
| 2 | P2.1 direct, then legato pedal, block chords | 1/bar | block | marked | common progressions (existing generator) | `control-10` ✓ (2) |
| 2 | P2.2 legato pedal, RH broken chords | 1/bar | broken | marked | same | `k-pedal-1` ✓ (2) |
| 3 | P3.1 legato pedal over a LH moving bass (root–5th) | 1/bar | moving bass | marked | generator | `k-pedal-4` new (3) |
| 4 | P4.1 legato, broken chords with a held bass that must be caught (lost-bass named) | 1/bar | broken + held bass | marked | generator | `k-pedal-5` new (4) |
| 4 | P4.2 changes inside the bar and on the "and" of 4 | irregular | chords + top line | marked | generator | `k-pedal-2` ✓ (4, unchanged) |
| 4 | P4.3 `dry`: a chord-and-top-line texture joined by the fingers, pedal up | 1/bar | block / broken | senza Ped. | generator (chords only) | `k-pedal-6` new (4) |
| 4 | P4.4 legato pedal on a melody-over-accompaniment section | varied | melody + acc. | engraved marks | PD library sections with engraved pedal (§5.4 check) | piece sections |
| 4 | P4.5 any of P4.1–P4.4 + 1 mastered axis (`loud-shape`, `balance rh-over` or `click`) at ×1 | | | | | combination (R3) |
| 5 | P5.1 twice a bar, block | 2/bar | block | marked | generator | `k-pedal-7` new (5) |
| 5 | P5.2 twice a bar, moving bass | 2/bar | moving bass | marked | generator | `k-pedal-8` new (5) |
| 5 | P5.3 + 1 axis at ×0.92 | | | | | combination |
| 6 | P6.1 marks on the first two changes only, chord chart shown | 1–2/bar | broken | start only | generator (known changes) | `k-pedal-9` new (6) |
| 6 | P6.2 no marks, no chart, harmony every beat or two | 1–2/beats | broken + moving bass | none | generator (known changes) | `k-pedal-10` new (6) |
| 6 | P6.3 a PD section with engraved pedal, the marks hidden, graded against them | varied | melody + acc. | hidden | PD library (§5.4 check) | piece sections |
| 6 | P6.4 + 1 axis at ×0.83 | | | | | combination |
| 7 | P7.1 half pedal, held tonic bass, chords twice a bar | 2/bar | pedal point | ½ Ped. | generator | `k-pedal-3` ✓ (7) |
| 7 | P7.2 half pedal, dominant pedal point, chords every beat | 1/beat | pedal point | ½ Ped. | generator | `k-pedal-3` new option (7) |
| 7 | P7.3 + 1 axis at ×0.81 | | | | | combination |
| 8 | P8.1 harmonic pedal under a crescendo, melody over accompaniment | varied | melody + acc. | hidden | PD Romantic sections (§5.4 check) | piece sections |
| 8 | P8.2 P8.1 with `balance` (k = 2) at ×0.80 | | | | | combination |
| 8+ | flutter in a marked passage; sostenuto; higher tempo ratios | | | | PD library | beyond records |

- **Material rule (red team #6, #12).** Generators make **chord textures only** (block, broken, moving bass, pedal point) over common progressions, as `PEDAL_PROGS` and `POP_PROGS` do today. **No generated melody**: every melody-over-accompaniment step is a public-domain library section (memories `no-claude-composed-music`, `us-copyright-law`). Unmarked steps grade against the generator's **known** changes or a piece's **engraved** marks, never against bass-line harmony detection. Bach chorales are **not** used for pedal (their bass moves by passing notes, and Baroque pedal is sparing, §2.3).

### 5.4 Library check before P4 (a prerequisite, not a guess)

P4.4, P6.3 and P8.1 need PD pieces whose imported score carries engraved pedal (`p.pedal`, piece/toDrill.ts:43). The build's first task counts them by level and style. A cell with fewer than 3 such pieces stays KNOWN_EMPTY-waived for its piece step, and the level's generator steps carry it; the spec promises no piece step the library cannot supply.

- **Fills KNOWN_EMPTY** `pedal@5` (P5.1–5.2), `pedal@6` (P6.1–6.2) and `pedal@8` (P8.1, subject to §5.4). The calibration test (`calibCells.test.ts`) drops them when the steps land.
- **Order is fixed** (lowest D, then X, then M). The selector (VAR §4) never offers step n + 1 of a level before step n has one clean take at its start tempo [I]; this mirrors the content order of `control` and `k-rhythm`. Placement and the level test still skip whole levels (VS §2.7).
- **A strong learner** (memory `heart-of-the-app`): clean on the first timed take at target → that step is done for the level after its second session (VL §5.4's exit); no climb is forced.

---

## 6. Pedal as a variation axis

### 6.1 Values (amends VAR §2.7 and §2.10)

| Value | What | Opens (item level) | Valid material | Device |
|---|---|---|---|---|
| `direct` | down with each chord, up before the next | **content only** (L2 steps); not a variation value, because VL §2 opens a value against the sub-area's working level W, which is 0 below the first gate (red team #9) | — | pedal |
| `legato` | change after each new harmony | L4 (unchanged) | ≥ 4 harmony changes, chords or broken chords or melody + acc. | pedal |
| `harmonic` | `legato` with no marks drawn | L6 | as `legato` | pedal |
| `half` | partial lift at each change over a held bass | L7 | a held bass (pedal point) under ≥ 4 upper changes | **continuous** pedal |
| `dry` | no pedal; finger legato | L4 | chord or melody + acc. texture that the fingers can join (no interval in one hand > an octave between joined notes [I]) | pedal **live this session** (a CC64 event this session or the Settings test passed this session); otherwise practice only, because an unplugged pedal and a foot kept off look the same (red team B2) |
| `flutter` | held [U] as a graded value; practice beyond L8 only | 8+ | marked passages | continuous |

**Never** on a scale, arpeggio run or any line with no harmony change (VAR §2.7).

### 6.2 Which items carry it

- **Chord progressions** (`cadences`, `voicings`, `k-vl`, `k-keys`, `k-sharm` connect steps): `legato`, `harmonic`.
- **Arpeggios** as broken-chord textures only when hands together and harmony changes ≥ 4 (not single-chord arpeggio runs).
- **Ballad left hand** (`k-lh`, `accomp`, `k-ctx:cx-ballad`, `k-reharm:rh-ballad`): `legato`, `harmonic`, `half` over pedal points.
- **Melody with chords** (`k-tex`, `k-harm`): `legato`, `harmonic`, `dry`.
- **Pieces:** §8.
- **Sight-reading** passages: the pedal mark is drawn from L6 (phraseMarks.ts:224, `markAllowed('ped')`) and graded as `legato` with `tolBeat` from L6 on a pedal device. LBC R5 lists pedal in the L4–6 mark group; this spec sets its start at **L6**, where the code draws it (amendment, §13).

### 6.3 Conflicts (amends VAR §3.3)

| Pair | Rule | Why |
|---|---|---|
| any pedal-down value × `artic` / `artic-shape` | ✗ (unchanged) | the pedal hides note-off |
| `dry` × `artic` `legato` | ✓, and natural | `dry` makes the length measurable |
| `dry` × `artic` `staccato` | ✓ | as above |
| pedal × `swing` | ✗ (unchanged) | [I] |
| pedal × `place` | ✗ (unchanged) | placement reads onsets that the pedal catch timing is graded against |
| pedal × `accent` | ✓, except `half` × accents (a half change under an accent clouds the accent) ✗ [I] | |
| pedal × `loud` / `loud-shape` | ✓ | the L8 row |
| pedal × `balance` | ✓ | melody over acc. is the pedal texture |
| pedal × `click` | ✓; `harmonic` × `one` / `gap` ✗ below L7 [I] | two "find it yourself" demands at once |
| pedal × `hand-split` | ✗ | the bass hand defines the change |
| pedal × licks / improvisation constraints | ✗ in v1 [I] | improvisation material has no fixed harmony changes to grade |

### 6.4 Load cost

- **Per-axis prior:** VL §3.2's table by the gap g = W(pedal) − open(value). No pedal-only number.
- No pedal-only surcharge: change density is part of the content step (§5.3), so its cost already shows in the base's clean tempo μ (VL §3.3).
- **Interaction:** γ learned (VL §6). The expected strongest coupling is pedal × `loud-shape` (foot and arm weight move together); the sim PD6 checks that a learned γ there does not leak into pedal's alone share.

---

## 7. Grading and feedback

### 7.1 Verdict

- **Drill steps keep `analyzePedal`'s own pass** (≥ 80 % of changes, any count, pedal.ts:98, 115), unchanged. Every `k-pedal` and `control-10` item has 8 or more changes.
- **A variation take** writes one `AxisVerdict` (LBC §6A.1): `ok` when ≥ **80 %** of the changes are clean (the same share), measured (`n` = 1) only on material with ≥ 4 changes — that is VAR §7's material validity (a value is never offered below it), not a pass rule.
- The first change (the first chord, catch only) counts as one change, as today.
- A dropped pedal (no CC64 at all on a pedal-down value, after the seed of §3.1) makes the take practice only: no `ax`, not counted (VAR §4 item 1). After two such takes in a row the screen asks once: "Is the pedal connected?" / "הפדל מחובר?".
- `dry` is met when no note onset falls under CC64 ≥ 64 (≥ 95 % of the notes, **guess**: one brush of the foot is forgiven), on a pedal live this session (§6.1).
- `harmonic` and `half` also need extra lifts ≤ ½ × changes (§3.4).
- **Severity** (LBC §6A.3): (0.8 − clean share) ÷ 0.8; ties by the larger mean |ms offset|.
- **Credit:** Touch · pedal cell at `comboTier` (LBC R1); load-weighted per §6A.4.

### 7.2 Lines (one per miss, ≤ 2 shown, en / he; the worst change first, by bar)

The line names the measured ms, the target window (today's windows, §3.3; on pieces ±½ beat) and the fix. "120 ms late" means 120 ms past the window's edge. Bars are numbers in `<bdi>`.

| Fault | en | he |
|---|---|---|
| `late-lift` | "Pedal changed 120 ms late at bar 3 (aim: within 250 ms of the chord): lift as the new chord sounds." | "הפדל הוחלף באיחור של 120 מ״ש בתיבה 3 (יעד: עד 250 מ״ש מהאקורד): הרימו כשהאקורד החדש נשמע." |
| `held` | "Pedal held through the change at bar 5: two chords blurred. Lift and press again at each new chord." | "הפדל נשאר לחוץ בהחלפה בתיבה 5: שני אקורדים התערבבו. הרימו ולחצו שוב בכל אקורד חדש." |
| `early-catch` | "Pedal down with the chord at bar 2 (10 ms; aim 30–450 ms after): wait a moment, then press." | "הפדל ירד יחד עם האקורד בתיבה 2 (10 מ״ש; יעד 30–450 מ״ש אחרי): חכו רגע ואז לחצו." |
| `lost-bass` | "Bass let go before the pedal at bar 4: hold the bass until the pedal is down." | "הבס שוחרר לפני הפדל בתיבה 4: החזיקו את הבס עד שהפדל למטה." |
| `late-catch` | "Pedal down 600 ms after the chord at bar 6 (aim within 450 ms): press sooner after the lift." | "הפדל ירד 600 מ״ש אחרי האקורד בתיבה 6 (יעד עד 450 מ״ש): לחצו מהר יותר אחרי ההרמה." |
| `gap` | "A 90 ms silence before bar 7: keep the old chord down until you lift." | "שקט של 90 מ״ש לפני תיבה 7: החזיקו את האקורד הקודם עד ההרמה." |
| `no-catch` | "No pedal after bar 3: press again after each lift." | "אין פדל אחרי תיבה 3: לחצו שוב אחרי כל הרמה." |
| `full-lift` | "Full lift at bar 2: only half-way up, so the low note rings on." | "הרמה מלאה בתיבה 2: רק עד חצי, כדי שהצליל הנמוך ימשיך." |
| `pedal-down` (`dry`) | "Pedal used in bars 3–4: join these notes with the fingers alone." | "השתמשתם בפדל בתיבות 3–4: חברו את הצלילים באצבעות בלבד." |
| diagnostic redirect | "You used direct pedal; this one changes after the chord." | "השתמשתם בפדל ישיר; כאן מחליפים אחרי האקורד." |
| `extra-lift` | "11 extra lifts between changes: change only when the harmony does." | "11 הרמות מיותרות בין ההחלפות: החליפו רק כשההרמוניה מתחלפת." |
| met (new value only) | "Pedal clean at 9 of 10 changes. Counts for Touch · Pedal." | "פדל נקי ב־9 מתוך 10 החלפות. נספר עבור Touch · Pedal." |

- Hebrew: ms written מ״ש; area names English in `<bdi>`; no list inside an isolate (CLAUDE.md).
- **No zero lines:** a take with 0 clean changes says what to do, never "0/10" (memory `no-discouraging-zeros`).
- **Diagnostic redirect** (LBC R8): a take that is clean as `direct` on a `legato` item says "You used direct pedal; this one changes after the chord." and credits `direct`'s cell, never a pass of `legato`.
- **"Why?"** shows a pedal lane under the staff: the CC64 curve (depth on continuous devices), the change points, the windows shaded, the faults marked (needs a mockup, §9.3).

---

## 8. Piece variants

Extends LBC §6.2 (V-ped) with two rows and a style filter.

| Variant | Axis | Credits | Offered on |
|---|---|---|---|
| **V-dry** "Without pedal: finger legato" | `dry` | Touch · pedal (and `artic legato` when it shares the take) | Baroque and Classical pieces with legato lines (e.g. a Bach two-part invention, a Clementi sonatina slow movement); never a Romantic piece whose texture needs pedal (a wide left hand: §6.1 rule) |
| **V-ped** "Pedal with each harmony" (exists) | `legato` / `harmonic` | Touch · pedal | pieces whose imported score has **engraved pedal marks** (the ground truth; §5.4), ≥ 4 changes, no staccato in the pedalled bars; the marks hidden at `harmonic` |
| **V-half** "Half pedal over the bass" | `half` | Touch · pedal | Romantic pieces with engraved half-pedal or pedal-point passages (a held bass under changing upper harmony); continuous pedal only |

- **Style filter** (§2.3): Baroque → V-dry only (a short direct pedal is a style choice, not a graded variant); Classical → V-dry or V-ped (never over staccato bars); Romantic → V-ped, V-half; jazz ballad (lead-sheet pieces) → V-ped.
- **Copy never names a style rule** ("Bach is played without pedal" is not true, §2.2 S6).
- Each variant is its own tempo record per piece (LBC §6.1), ceiling = the learned tempo; it never touches `rep.learned`.
- The "Variants" row on the piece page (LBC §6.6) gains the glyphs "Ped." (V-ped), "senza Ped." (V-dry), "½ Ped." (V-half), each in its legend.

---

## 9. Screen marks

### 9.1 In the staff (one renderer, vfMarks.tsx)

| Mark | Drawn | New? | Standard |
|---|---|---|---|
| "Ped." + line + up-hook | a pedal span | exists | standard bracket notation [V-repo vfMarks; the bracket form is the common modern one] |
| change notch (∧ in the line) | a change inside the span | exists | same |
| "½ Ped." at the span start | a half-pedal span | **new** | [I] (editions vary: "½ Ped.", "1/2 P."); the legend explains it |
| "senza Ped." over the first system | a `dry` take | **new** | the Italian "senza pedale" [I copy; the term is common] |
| "sost. Ped." + line | sostenuto (beyond L8) | **new** | [I] |
| "una corda" / "tre corde" | exists (`uc` note field) | exists | standard terms |

- **At `harmonic`** no pedal marks are drawn; the goal line says "Pedal with the harmony: no marks".
- **Text fits** (memory `text-fits-buttons`): the marks are staff text, sized in staff spaces (perfMarks.ts); "senza Ped." fits one line at 390 px.

### 9.2 Legend (the existing "Marks" legend, PERF_ORDER)

- `ped`: "Pedal down · ∧ = change" / "פדל למטה · ∧ = החלפה".
- `ped-half` (new): "½ Ped. = lift only half-way" / "½ Ped. = הרמה רק עד חצי".
- `senza` (new): "senza Ped. = no pedal" / "senza Ped. = בלי פדל".
- After a take, the result marks at the chord (touch marks): `blur` (exists), and new `pedal-late`, `pedal-early`, `bass-lost`, `gap`, each with one legend line. Every set of marks has its legend (CLAUDE.md).

### 9.3 Mockup needed

The after-take pedal lane (§7.2 "Why?") and the three new marks are **display changes**: a mockup (Hebrew + English, 390 px and 1280 px) goes to the owner before the build (CLAUDE.md "build screens from the approved mockup"). This spec does not invent the lane's design; build chunk P5 waits for it.

---

## 10. Sims and tests

Tests reference the constants (`HALF_RANGE`, `FULL_LIFT`, the 0.8 share, the window values in pedal.ts), never their numbers.

### 10.1 Unit

| # | File | Proves |
|---|---|---|
| PD1 | `tests/pedalLevels.test.ts` | the §4 table as data (`expr.ts` / `levelReq.ts`): scope monotone (LBC §2.5), k_req and ×r as LBC, L7 waived on a switch device, beyond-L8 k = 2 |
| PD2 | `tests/pedalWindows.test.ts` | the **verdict is unchanged**: every existing pedal test fixture grades exactly as before (windows, `tolBeat`, 80 % share); the shadow window function returns today's values at I ≥ 4000 ms and the shrunk values at 500 ms, and is never read by the verdict |
| PD3 | `tests/pedalFaults.test.ts` | each §3.4 fault from synthetic CC64 + note streams: precedence, signed ms and bar; `lost-bass` only before the written value ends; no `gap` at a written rest; `extra-lift` count; `dry`; the seed event at take start (a pedal held from the previous take) |
| PD4 | `tests/pedalDevice.test.ts` | flags `pedal`, `pedalContinuous`, `cc66`, `cc67` per device, re-verified per session (3-session window), applied from the next session; the Settings slow-press zone |
| PD5 | `tests/pedalAxisFits.test.ts` | §6.3 matrix in `fits`; `dry` × `artic` ✓; pedal refused on a scale; `direct` never a variation candidate |

### 10.2 Sims (the real functions: `analyzePedal`, the selector, `promote()`)

| # | File | Proves |
|---|---|---|
| PD6 | `tests/pedalLearner.sim.test.ts` | over 30 sessions: (a) a late-lifter (lift +300 ms) is named `late-lift` with its ms in ≥ 95 % of failed takes; (b) a bass-dropper is named `lost-bass` first; (c) a strong player clean from the first take finishes each level's steps in 2 sessions, with no forced climb; (d) a pumper (lifts every 400 ms) fails `harmonic` and `half` and is told `extra-lift` |
| PD7 | `tests/pedalInLevel.sim.test.ts` | the §5.3 order (step n + 1 only after step n's first clean take); every level reachable on a continuous device, and L7 waived on a switch device; the R3 combination holds k_req mastered axes; KNOWN_EMPTY `pedal@5/6` filled |
| PD8 | `tests/pedalMicWaive.test.ts` | mic and pedal-less MIDI learners: no pedal value offered, the gate waived, "Needs a sustain pedal", no zero; a learner whose first CC64 comes mid-week gets the gate from the next session only |
| PD9 | `tests/pedalPieceVariants.test.ts` | the §8 filter on the real library: a Bach invention → V-dry only; a Romantic piece with engraved pedal → V-ped (and V-half on a continuous device); a staccato section → no V-ped |
| PD10 | `tests/pedalBeyondFeasible.test.ts` | over the real material, the share of pedal items that hold pedal + 2 and pedal + 3 axes under `fits`; beyond-L8 k = 3 opens only when ≥ 10 items hold it [I] |

### 10.3 Adversarial step (spec-check §2)

**No pass rule moves**, so the frozen pass sims (`measureSim`, RECORD_MIN, RECORD_SHARE) stand. The one new per-take gate is the 80 % change share applied to variation takes. Its map from a per-change success rate p to a clean take (binomial, computed 2026-12-14):

| Changes | p = 0.3 | p = 0.5 | p = 0.7 | p = 0.9 |
|---|---|---|---|---|
| 4 | 0.008 | 0.06 | 0.24 | 0.66 |
| 8 | 0.001 | 0.04 | 0.26 | 0.81 |
| 16 | 0.000 | 0.01 | 0.25 | 0.93 |

- The lucky-sloppy learner (p ≤ 0.5 a change) almost never gets a clean take, well under the 0.4 gate.
- A memoriser gains nothing: the foot must meet each change in time, and the generators rotate key and progression (all 12 keys, 3 progressions).
- A genuine learner at p = 0.9 is clean on most takes and is not slowed. The item pass then applies its own frozen rule over takes.
- The ≥ 4 changes floor matters: at 4 changes one miss fails the take, so pedal items carry 8 or more (all do today).

### 10.4 Shadow log and calibration (no live change)

- Every pedal take logs, per change, today's verdict, the proposed §3.3 verdict and the §3.4 fault. **Nothing goes live from it automatically.** When the owner has used pedal steps in ≥ 10 sessions, the counts are shown to him (disagreements by fault and tempo) with Q3.
- The calibration accounts (memory `calibration-accounts`) on the ES920 re-fit the guesses: the window fractions, the 40 ms gap, the +30 ms floor, the half-zone shares and the extra-lift ratio, from the clean-take distributions (the 90th percentile of clean offsets sets an edge).
- Bluetooth output latency (memory `owner-setup`) does not touch pedal timing: CC64 and the notes come over the same MIDI line, and feedback ms are measured from the played chord (§3.2).

---

## 11. spec-check answers (checklist §1)

| # | Question | Answer |
|---|---|---|
| 1 | Evidence unit, clean, numbers per level | a change; clean by today's windows (§3.3); a take clean at ≥ 80 % of changes; per level the content and tempo of §4 and §5.3 |
| 2 | Pass rule | unchanged: drill item pass (frozen), sessions ≥ 2 h apart (`COLD_GAP_H`); combinations mastered in 2 sessions (VL §5.4) |
| 3 | Memory vs skill | the foot's timing cannot be memorised from the notes; items rotate key and progression; pieces' variants are variants of learned pieces by design (LBC §6), and their freshness decay is LBC's |
| 4 | Take → tier → level | `comboTier` (LBC §2.4) through `creditOf` and `promote()`; no second scorer; `analyzePedal` stays the one grader |
| 5 | Ready, round, level; retry; decay | as AM §2.3 and §4 (records, round in a later session, `retryWait`, refresh after 60 days); a Touch round draws pedal combination items (LBC R6) |
| 6 | Challenge keeps rising | the §5.3 ladder and the tempo climb keep rising while the shown level waits; beyond L8 records (LBC §13a) |
| 7 | Courses | keys only. Guitar, bass, voice and Ear have no sustain pedal; drums' hi-hat pedal is CC4, a separate measure (midi.ts:11) |
| 8 | Modules | key session / By key (pedal steps of the key's chord material), By topic (Touch · Pedal), daily workout (Touch share), licks (✗, §6.3), Encore (✗: no grading), piece coach (written pedal graded with `tolBeat`, as today), level test (whole levels, no combinations), rounds (LBC R6), My song (✗: mic or free play, no ground truth), games (✗) |
| 9 | Inputs | MIDI with a pedal: all; MIDI without: waived, "Needs a sustain pedal"; mic: waived, "Not measured with the microphone" (VAR §5.1) |
| 10 | Day 1 | a beginner sees no pedal until L2 practice steps; the Touch · Pedal row reads "From Level 4" (the AheadTag rule), never 0 |
| 11 | Returner 2 weeks / 3 months | the device flags hold for 3 sessions, so a returner after 2 weeks with the pedal still plugged sees it on the first CC64; untimed first take after a long gap as any item (rubato rule); levels never fall |
| 12 | Strong player | §5.3: clean from the first timed take → the step is done after its second session; placement skips whole levels |
| 13 | Teacher view | the Touch · Pedal sub-area row and the per-take fault lines, through the existing result kinds (SPEC-TEACHER-VIEW §4.2); no new writer |
| 14 | Offline, reload, device switch | takes are stored as today; the flags are per device, so a switch to a keyboard without a pedal waives pedal for that session without touching records |
| 15 | Gaming | §11a below |
| 16 | Wrongly held back | a switch pedal (L7 waived); no pedal (waived); a pedal not yet pressed (gate from the next session); a fast-change take is never failed by the frozen proposal |
| 17 | Every number | sourced, kept from code, or **guess** with §10.4's plan |
| 18–19a | Screenshots, one screen, text fits | display changes (§9) wait for a mockup; at build, Hebrew + English at 390 px and 320 px with the longest lines (the `extra-lift` and `lost-bass` lines) |
| 20 | No two layers | the shadow window function is **log-only** and is deleted, or replaces the live windows, on the Q3 decision; `pedalWas = false` start is replaced by the seed; the soft "blur" path in `pedalOf` (touch.ts:658–668) stays for non-pedal items, the one grader for pedal items is `analyzePedal` |
| 21 | Amended specs | §13 and SPECS-INDEX |
| 22 | Owner principles | one engine; the approved mockup before display; Hebrew רמה; `<bdi>` for area names; no emoji; no zeros; legends; text fits; one screen; pass rules frozen; verified theory; PD music only, no composed music; timing cue always; hands-free; never a bare not-yet (every line names measured vs target) |

### 11a. Adversarial learners

1. *Holds the pedal down all take on a `legato` item:* every change `held`; never clean.
2. *Never touches the pedal:* no CC64 after the seed → practice only, then "Is the pedal connected?" once.
3. *Pumps the pedal every beat on `harmonic` or `half`:* `extra-lift` fails the axis (§3.4). On `legato` and `direct` (frozen) extra lifts are named in "Why?" only, and those values are below the unmarked levels anyway.
4. *Uses `direct` on a `legato` item:* the diagnostic redirect (§7.2).
5. *Half-pedal item on a switch pedal:* never offered; L7 waived.
6. *Mic learner:* never offered, never gated.
7. *Unplugs the pedal to farm `dry`:* `dry` needs a pedal live this session (§6.1).
8. *Plays the bass short under legato pedal:* `lost-bass` only when the key comes up before its written value ends and before the catch.

---

## 12. Build chunks (agent-hours, padded)

| # | Chunk | h |
|---|---|---|
| P0 | library check (§5.4): count PD pieces with engraved pedal by level and style | 1 |
| P1 | capture: the seed, CC64 every sample on pedal items, CC66; per-session device flags; Settings slow-press zone | 3 |
| P2 | `analyzePedal`: §3.4 faults with ms and bar (feedback only), `dry`, `extra-lift` on the new values, the shadow log | 4 |
| P3 | `expr.ts` rows and `fits` (§6), the §4 table in `levelReq.ts` | 3 |
| P4 | content: `k-pedal-4…10` generators (chord textures only), `k-pedal-3` new option, piece-section wiring | 5 |
| P5 | marks and lines: ½ Ped., senza Ped., sost. Ped., result marks, legend, copy en/he — **after the mockup** | 3 |
| P6 | tests PD1–PD10 | 3 |

---

## 13. Amendments to other specs (applied when this spec is accepted)

- **VAR §2.7, §2.10:** the value table of §6.1 (`legato` L4, `dry` L4, `harmonic` L6, `half` L7; `direct` content only); half pedal leaves VAR §2.9's held list (measured per device, §3.5); una corda stays a mark only (§3.6).
- **VAR §3.3:** the §6.3 rows (pedal × `hand-split`, × licks, `half` × accents, `harmonic` × sparse click, `dry` × `artic`).
- **VL §2:** no change needed: every pedal variation value opens at or above the sub-area's first gate (L4), so W is defined.
- **LBC §4.4:** concrete rows of §4 (L2–L3 practice content, L4 with `dry` and the held bass, L5 with a moving bass, L6's marks-to-none ladder, the L7 waiver kept, beyond-L8 at k = 2 until PD10); the in-level ladder §5.3.
- **LBC R5:** the pedal mark kind in sight-reading starts at **L6** (where phraseMarks.ts draws it), not in the L4–6 group's first level.
- **AM §3.7:** "within ½ beat … no blur over ¼ beat" becomes the code's rule (drill ms windows; ±½ beat on pieces and reading); "CC64 40–90" becomes the device half zone (§3.5).
- **CAL §3.8:** L3, L5, L6 and L8 rows added.
- **subAreaLevels.ts KNOWN_EMPTY:** `pedal@5`, `@6` removed when P4 lands; `@8` when §5.4 finds its pieces.
- **SPECS-INDEX:** this spec's row.

**Differences from LBC §4.4** (listed per CLAUDE.md): L4 adds `dry` and the held-bass step; L5 adds a moving bass; L6 becomes a 3-step ladder from marked-at-start to hidden marks (generated known changes and engraved piece marks, not harmony detection); L7 keeps the waiver (Q1 asks about a substitute); L8 keeps "under a `loud-shape` with a `balance`"; L2–L3 gain practice steps; a beyond-L8 row.

---

## 14. Red-team findings (round 1, 2026-12-14)

A fresh-context investigator read the draft, the spec-check checklist and the code. 15 findings, 3 blockers; all applied.

| # | Sev | Finding | Fix |
|---|---|---|---|
| B1 | blocker | Pumping the pedal passes the unmarked level, because extra lifts were "harmless" | `extra-lift` fails `harmonic` and `half` (§3.4); named in "Why?" on the frozen values |
| B2 | blocker | `pedalWas` starts `false` each take, so a pedal held from the last take loses its first lift; `dry` cannot tell an unplugged pedal from a foot kept off | the seed (§3.1); `dry` needs a pedal live this session (§6.1) |
| B3 | blocker | The windows tightened slow takes too (`tolBeat` ignored; new faults gating; T moved to the played onset), while claiming "no change" | the verdict stays today's (`tolBeat` kept, T expected); faults feedback-only; the proposal frozen and logged (§3.3, §10.4) |
| 4 | major | `k-pedal-1` at two levels; moving `k-pedal-2` would empty L4 | one tier per id; `k-pedal-2` stays at L4; new ids (§5.3) |
| 5 | major | The L7 substitute was easier than L6; value sets not monotone | L7 waived as LBC (Q1); monotone by scope (§4) |
| 6 | major | Unmarked chorales graded on bass-line detection contradict §2.3, and engraved marks were assumed | generated known changes and engraved marks only; no chorales; library check §5.4 |
| 7 | major | Untimed takes and a missing bass left T and I undefined | §3.2 |
| 8 | major | `lost-bass` and `gap` misfire on short basses and written rests; applicability unstated | §3.4 table and precedence |
| 9 | major | `direct` / `dry` opened below the first gate, where VL's W is 0; the load surcharge and LBC R5 were not amended | `direct` content only, `dry` L4; surcharge dropped; R5 amended (§13) |
| 10 | major | The resolution gate was not run; the shadow criteria contradicted each other | churn run; the window change not built; the shadow is log-only (§0, §10.4) |
| 11 | major | Device flags set once forever; the gate could appear mid-ladder | per-session flags, applied from the next session (§3.5) |
| 12 | major | Generated melody-over-accompaniment comes close to composed music | chord textures only; melodies from the PD library (§5.3) |
| 13 | minor | The ≥ 4 changes rule changed today's pass | drill steps keep `analyzePedal`'s pass; ≥ 4 is material validity (§7.1) |
| 14 | minor | Checklist gaps, missing Hebrew, a wrong line cite | §11; Hebrew added; subAreas.ts:72 |
| 15 | minor | Pedal + 3 axes is rarely feasible beyond L8 | k = 2 until PD10 shows material |

Blockers left: **0**. Round 2 was not needed for a blocker; the majors were applied as the red team suggested.

---

## 15. Owner questions (each with a default) — answered 2026-12-14: the owner approved every default

1. **L7 on an on/off pedal.** Half pedal cannot be measured on a switch pedal. Default: **waive** the L7 pedal cell, as LBC already says. The alternative is a substitute that is harder than L6, such as unmarked changes every beat with a held bass.
   - עברית: ברמה 7 עם פדל הפעלה/כיבוי בלבד: לוותר על דרישת חצי הפדל (ברירת מחדל), או לבחון תחליף קשה יותר מרמה 6?
2. **"Without pedal" (finger legato) credit.** Default: it credits Touch · Pedal from L4 and counts as one of the level's distinct records, never as the only one.
   - עברית: נגינה בלי פדל (לגאטו באצבעות) נספרת ל־Touch · Pedal מרמה 4, אבל לא לבדה (ברירת מחדל)?
3. **Tighter windows for fast pedal changes.** Today a fast change may land the pedal up to 450 ms late and still count. Default: **keep today's windows**, log the tighter ones in the background, and show you the numbers after 10 sessions of pedal practice.
   - עברית: להשאיר את חלונות הזמן של היום, לרשום ברקע חלונות צרים יותר, ולהציג לך את המספרים אחרי 10 אימוני פדל (ברירת מחדל)?
4. **Una corda and sostenuto.** Default: una corda graded in reading and pieces from Level 7 when your piano sends it; sostenuto practice only, beyond Level 8.
   - עברית: אונה קורדה נבדקת מרמה 7 בקריאה וביצירות; סוסטנוטו רק כתרגול מעבר לרמה 8 (ברירת מחדל)?

---

## Sources (fetched 2026-12-14)

- Yamaha Music Educators, "Piano pedagogy: pedaling", https://hub.yamaha.com/music-educators/instruments/piano/piano-pedagogy-pedaling
- T. Al Bakri, "Pedalization: types, characteristics, and techniques of the right piano pedal", *Per Musi* 26 (2025), https://www.scielo.br/j/pm/a/nYGZJ4y7jFBZHYLWfhkh85x/?lang=en (cites Banowetz 1985, Gieseking & Leimer, Gebhard, Neuhaus 1987, Carreño 1919, Venino 1921, Lui 2020)
- RCM, *Piano Syllabus 2022 Edition*, https://teacherportal.rcmusic.com/ (whole-text search: pedal only in the reading list, p.131)
- S. P. Rosenblum, "Pedaling the Piano: A Brief Survey from the Eighteenth Century to the Present", *Performance Practice Review* 6(2), 1993, https://scholarship.claremont.edu/ppr/vol6/iss2/8 (bibliographic record only)
- J. Banowetz, *The Pianist's Guide to Pedaling*, Indiana University Press 1985 (bibliographic record; content via Al Bakri)
- ABRSM 2025–26 and Trinity 2023 piano syllabi: as read for LBC §1 [V-web, 2026-12-14]
---

## Amendments from the piano-depth sections (v1.1, 2026-12-14)

Applied from the amendment lists of SPEC-PIANO-DEPTH v1's six sections. Where a pair rule here differs from the one matrix, SPEC-VARIATION-LOAD §18 (data `docs/piano-depth/matrix.json`) wins: it is the spec of record for every pair.

- **§6.3 (D §9), as a proposal only.** Pedal × improvisation becomes △ from L6 on the ballad stages 6f and 8c, graded against the chart's known changes. **v1 stays ✗**, and so does the matrix. The proposal enters only with an owner OK and a stage pedal measure (SPEC-PIANO-DEPTH Q23).
- The matrix agrees with §6.3 on every pedal cell. Its only additions are cells §6.3 does not have: `pedal` × `slow` ✓ (T), × `oddmeter` items ✗ [I] (T), and the per-sub-area rows of VL §18.3.
