# SPEC-READ-PREVIEW v0.2 (2026-12-22): a timed look before every measured sight-reading take

Doc status: canonical — v0.2: owner decisions 2026-12-22 (§11) and the look page design; built 2026-12-22. v0.1: owner report 2026-12-22 (no limit on the look before a reading take); replaces the look rule of SPEC-SIGHT-READING-LADDER §3.3 and the Look column of §4 (2026-12-22)

## 0. The problem, and what exists

- The owner, 2026-12-22: before a sight-reading take he can look at the music for as long as he likes, and try it on the keys. He wants an exact look time that depends on the passage's length, its complexity and the level.
- Code today: `Drill.prep` / `usePrep` (DrillTake.tsx) count down only on the quick-study drills (`kr-quick`, `kr-quick2`, bass, drums). At zero nothing starts, so the look stays unlimited; a reload restarts it.
  - The look rule in LADDER §3.3 / §4 ("a take after a longer look counts as practice") was never built.
- Real passage bands (`LEVEL_BARS`, `READ_BARS_CAP = 8`): stage c 6 bars at L0–L1, 8 from L2; stages a / b 4 (L0–1), 6 (L2–3), 8 (L4+).

## 1. The exam boards (piano sight-reading; research 2026-12-22)

| Board | Look | Try-out on the instrument | By grade | Source | Status |
|---|---|---|---|---|---|
| ABRSM | half a minute | yes ("try out any or all of the test") | same, Initial–G8 | Piano syllabus 2025–26 p.15 (third-party copy of the official PDF); the same in 2013–14 and 2023–24 | verified |
| Trinity | 30 s | yes ("practise any or all of it aloud"), not marked | one figure for all grades | Trinity blog, 2017, "Grade 1 supporting tests" | partly verified (official blog, not the syllabus) |
| RCM | none fixed: "the time it would take to comfortably read through the example" | not stated | grows with length | RCM Teacher Portal, Ask an Examiner | verified; try-out **unverified** |
| LCM (LCME) | up to 1 minute | yes ("may try parts of it") | same for all grades | LCME Piano Syllabus 2026, Component 4 | verified |
| AMEB | unknown (one second-hand 30 s claim) | unknown | unknown | no official source online (Manual of Syllabuses is paid) | **not verified** |

So: the common window is 30–60 s with try-out allowed; only RCM scales with the passage; no board scales by density (the app's own design).

## 2. The rule: seconds of look

`look = clamp( round5( stageF × (B + bars × s(L) × D) ), MIN[stage], MAX[stage] )`

| Constant | Value | Reason |
|---|---|---|
| B (orient: clef, key, metre, tempo word) | 5 s | **guess** |
| s(L), s per plain bar | 2.4 − 0.1·L (L0 2.4 … L8 1.6) | the level makes the reader faster; ABRSM keeps 30 s while length grows from 4 to 16+ bars. Slope is a **guess** |
| D, density | 1 + the terms below | **guess** weights; the shape follows the boards' parameters (hands, rhythm, keys, accidentals) |
| · hands together | +0.30 | two staves at once |
| · chords | +0.15 (2 notes a hand), +0.30 (3+) | |
| · note values | +0.05 per onset above 4 a bar (mean, both hands), at most +0.40; +0.10 if any tie, dot, tuplet or syncopation | |
| · key signature | +0.04 per ♯/♭ | |
| · accidentals | +0.10 per accidental a bar (mean), at most +0.30 | |
| · clef change or 8va | +0.10 | |
| stageF | a 2.0 · b 1.0 · c 1.0 | stage a is the learning rung (LADDER's 60–120 s); **guess** |
| MIN / MAX, b and c | 12 s / 60 s | 60 = LCME's limit; 12 **guess** (clef, key, metre and one bar) |
| MIN / MAX, a | 30 s / 120 s | LADDER §4's stage-a range |
| round5 | nearest 5 s | calm display; at most 2.5 s change |

The input is `previewFacts(drill)`, computed from the drill's own notes, never from labels.

Calibration target: the median stage-c look over L2–L6 lands within 30–40 s, the boards' band. This gets checked on the two calibration accounts after 2 weeks of real takes. The rule also feeds the 2027-01-08 shadow review.

### 2.1 Worked examples (real bands)

| Passage | D | Look |
|---|---|---|
| L0 c: 6 bars, RH alone, C, about 3 onsets a bar | 1.00 | 5 + 6×2.4 = 19.4 → **20 s** |
| L0 a: 4 bars, same | 1.00 | 2 × (5 + 9.6) = 29.2 → **30 s** (MIN) |
| L2 c: 8 bars, together, D (2♯), 5 onsets, ties | 1 + .30 + .05 + .10 + .08 = 1.53 | 5 + 8×2.2×1.53 = 31.9 → **30 s** |
| L4 c: 8 bars of 6/8, together, 2-note chords, B♭, 6 onsets, dotted, 0.5 acc a bar | 1 + .30 + .15 + .10 + .10 + .08 + .05 = 1.78 | 5 + 8×2.0×1.78 = 33.5 → **35 s** |
| L5 b: 8 bars, together, LH 2-note chords, A♭ (4♭), 7 onsets, syncopation, 0.5 acc | 1.91 | 5 + 8×1.9×1.91 = 34.0 → **35 s** |
| L8 c: 8 bars, 3-part chords, D♭ (5♭), 9 onsets, ornaments, 1 acc a bar, clef change | 2.35 | 5 + 8×1.6×2.35 = 35.1 → **35 s** |
| L8 c, plain: 8 bars, one hand, C | 1.00 | 5 + 12.8 = 17.8 → **20 s** (the level counts) |
| L8 c later at 24 bars (after the cap lifts) | 2.35 | 95 → **60 s** (MAX) |

## 3. Behaviour

1. **At zero.** The count-in starts by itself: the hands-free rule, no tap. The score stays on screen through the count-in and the take, as in the exams. A countdown never shows "0".
2. **Start now.** One button in the take frame, en "Start" / he "התחל", starts the count-in at once. It reuses the frame's existing start control.
3. **Keys during the look:** allowed, as at ABRSM, Trinity and LCME. Reasons:
   - The real hole was the unlimited time, and 20–35 s is too short to rehearse a passage at tempo.
   - Trying out notes is part of the skill the boards test.
   - Notes played before the count-in are never graded; grading starts at the count-in, and `PRE_ROLL_MS` is unchanged.
   - A key press does not start the take.
4. **Leaving or reloading during the look burns the passage.**
   - The look's deadline is stored as an absolute time with the take state (never-lose-progress store), keyed by item and salt.
   - On return, the burned passage is never served again: the take index moves on, so the next salt is a new passage.
   - The burned passage gets no more time. The new passage gets its own full look.
   - In the level test and the promotion round, a step's second burn counts as that step's miss (stops passage shopping). The first burn is free, since a phone call happens.
   - LADDER §1.2's "the same content after a reload" stays for every other flow.
5. **A retake of the same passage** (after a miss, in practice) has no look clock: it is already seen, so it is practice.

## 4. Where it applies

| Flow | Look clock |
|---|---|
| Level test, reading section | yes (stage c) |
| Promotion round, reading takes | yes (stage c) |
| Sight-reading practice: By key fresh slot, By topic, stages a / b / c | yes, by stage |
| Daily workout sight dose | yes (stage c) |
| Quick-study drills (`kr-quick`, `kr-quick2`, bass, drums) | yes, via this engine: their fixed `prep` goes |
| Repertoire "Read it first", piece coach, My song, Listen / Show me, a retake | **no**, stays untimed (practice) |
| By-ear items | n/a: they have the hearings rule (AUDIT-BY-EAR §4.2) |

## 5. Display

- One small countdown in the existing take frame's line (`TakeLine` `what` slot): en "Look · 25 s", he "הצצה · <bdi>25</bdi> שנ׳".
- No new layer or panel. The `drill-prep` block (hint plus mega button) is deleted.
- No colour-only signal and no flashing.
- Build it from a mockup first (CLAUDE.md), with Hebrew and English screenshots at 390 px and 1280 px.
- The take frame's legend gains one line for the countdown (symbol-legend rule).

## 6. Accessibility (13+)

- WCAG 2.2.1 Timing Adjustable: the look is "essential" to a timed reading test, but an extension is still offered.
- Settings › Accessibility › "More reading time": ×1.5 or ×2 on every look, MAX included. Boards grant access arrangements; the details per board are **unverified**.
- Screen readers announce the time at the start, at 10 s and at the count-in only.
- Reduced motion: a number only, with no ring animation.
- Large text: the countdown stays one line inside the frame.

## 7. Existing levels and records

- No retroactive change: every stored take, item pass and level stays as it is. The rule applies to takes made after the build.
- LADDER §3.3's "a take after a longer look counts as practice" is superseded: with the count-in at zero, no take starts late.
- "Listen / Show me → practice" stays.
- Pass rules are untouched (frozen); this is a take condition, not a threshold.

## 8. The engine seam (one engine)

- `src/engine/reading/preview.ts`, pure:
  - `previewFacts(drill): PreviewFacts`, with bars, hands, max chord size, onsets a bar, rhythm figures, key signature, accidentals a bar, clef or 8va;
  - `lookSeconds(facts, { level, stage, instrument, ext }): number | null` (null = untimed flow).
- Density weights are a table per instrument. Piano is §2. Guitar, bass, drums and voice fill theirs in their own specs:
  - hands → strings or positions (guitar), voices (drums);
  - voice: one line; try-out is humming, **unverified** for the boards.
- `useLookClock(drill, look)` (UI) replaces `usePrep`. It holds the absolute deadline, Start now and burn-on-leave.
- Delete, with grep proof in the build report: `Drill.prep`, `usePrep`, `prepped`, `.drill-prep`, and the `prep:` fields in keysFirst, keysRead2, bass, drumSong, drumMore, drumTheory and slice.

## 9. Spec check and the adversarial pass

- Gate 0: `churn.py` is missing from the worktree. Learner-facing cost: about 10–25 s less look per measured take. Build cost: about 4–6 agent-hours, 3–5 test files.
- Measurement: no pass rule changes, the evidence unit is unchanged, and memory is handled by fresh salt plus the burn rule.
- Courses: piano now; the others through §8's table. Inputs: MIDI and mic the same; the clock does not depend on input.
- Journeys:
  - Day 1 (L0) gets 20 s, a calm number.
  - A returner gets the same rule.
  - A strong player placed high gets shorter plain looks.
  - The teacher view shows "More reading time" when it is on.
- Adversarial:
  - (1) Press Start, then Back, to preview a passage: the burn plus the second-burn miss in the test and round. In practice it costs nothing to gain.
  - (2) Rehearse during the look: bounded by the time, as at the boards.
  - (3) Turn on ×2 forever to read easier: allowed, as an access arrangement. See Q3.
  - (4) A wrongly held back slow reader: stage a gives 30–120 s, and stages b and c never fall below 12 s.
  - (5) A density miscount from labels: facts come from the notes only.
  - (6) A clock drift on a background tab: the deadline is absolute (`Date.now`), so the clock never pauses while hidden. A hidden page counts as leaving.
- Hole found and fixed in this pass: a reload kept the same salt (LADDER §1.2), which would hand back the burned passage. Fixed by moving the take index (§3.4).

## 10. Owner questions (each with a recommended default)

1. Keys during the look: **allowed**, as at ABRSM, Trinity and LCME (default). The alternative is muted, with the take counting as practice if played.
2. A second burn in the level test or round counts as a miss. Default: **yes**, and the first burn is free.
3. "More reading time" ×1.5 / ×2 counts toward the level, as an access arrangement. Default: **yes**, shown in the teacher view.
4. Stage a's look: 2 × the formula, 30–120 s. Default: **yes**.
5. MAX 60 s for long L8 pages. Default: **60 (LCME)**; revisit when the 8-bar cap lifts.

## 11. Owner decisions 2026-12-22 (they override the sections above where they differ)

- **The look page.** For a fresh reading passage the look is its own page state on the take frame. The score gets the whole screen. Only a slim top line stays: the title, tempo, hands and the countdown, the start line, and a legend line for the countdown. One Start button stays. The header block, task card, tempo and count-in rows, chips, MIDI row and links are hidden. This replaces §5's "one small countdown in the take line".
  - The passage is engraved so the WHOLE of it fits. 8 bars on a grand staff fit at 390×844 and at 1280×860 (required).
  - A longer passage gets the largest legible fit (staff gap at least 6 px), whole lines only, with a page mark ("Lines 1–4 of 10").
  - When the look ends (the time, Start or the sustain pedal), the normal take view appears and the count-in starts.
- **Q1:** keys may be tried during the look. A key does NOT start the take. Start is by the button or the sustain pedal.
- **Q2:** a second burn on the same step counts as a miss. The first burn is free.
- **Q3** ("More reading time"): NOT built. §6's extension is dropped.
- **Q4:** yes, stage a gets double time (30–120 s). **Q5:** yes, 60 s is the maximum for stages b and c.
- **The first meeting of any passage** (approved; not only reading: a new drill, a new piece section): a key does not start the count-in. Start or the pedal does. A repeat of the same passage starts on any key, as before. Each state says which in one line:
  - first meeting: en "Try freely. Start with the button or pedal", he "נסו בחופשיות. מתחילים בכפתור או בדוושה";
  - a repeat: en "Press any key to start", he "לחצו על מקש כלשהו כדי להתחיל".
  - One shared path: DrillTake through `ui/LookPage.tsx`.
- **Leaving or reloading during a look burns the passage** (storage/lookStore.ts).

### 11.1 As built

- Engine seam: `src/engine/reading/preview.ts`, with `previewFacts`, `lookSeconds`, `lookOf`, `passageKey` and a `LOOK_WEIGHTS` table per instrument. Guitar, bass, drums and voice read the piano's one-line terms until their own specs.
- UI:
  - `src/ui/LookPage.tsx`: `useLook` (absolute deadline, burn on leave and on a hidden page), `usePedalStart`, `StartWay` and the page itself;
  - `src/ui/lookLayout.ts`: the engraving plan.
- Store: `src/storage/lookStore.ts`, device-local. It holds passages met (one practice session, 2 h), open looks and burns per scope.
- `Drill.prep`, `usePrep`, `prepped` and `.drill-prep` are deleted. Quick studies carry `quickStudy: true`, and the engine sets their seconds.
- A passage met in this practice session (2 h) gets no look and starts on any key. A by-ear call or an improvisation stage counts as met per item, because its notes are new every take.
- Layout (coordinator review 2026-12-22): at most 4 bars a line, staff gap 6 to 16 px; the title once (its hand tag dropped; the hands follow the tempo), up to two lines, never cut.
- Fit proof: `#/dev/look?lang=he|en&bars=8|20[&stage=a]` (dev only) draws real generated k-read passages, hands together; e2e `readLook.spec.ts` measures it. 8 bars fit whole at 390x844 (2 bars a line, gap 7.4 px) and at 1280x860 (4 a line, gap 12.4 px). 20 bars fit whole at 1280 (4 a line, gap 6.3 px); on a phone they page, 3 of 10 lines at a time (gap 7.4 px).
- Stage a (`RubatoTake`) runs the same look: double time, "Free time" where the tempo stands, and its legend says the take starts (free time has no count-in).
- Not built yet: Q2's second burn as a miss inside a promotion round (the level test counts it).
