# The owner's sessions of 2026-12-13: Minuet in G and In May

Data: the server copy of the piece state (`toneturn_piece_state`, the plan log) and the take details
(`toneturn_take_details`), read-only, main calibration account. No device-only storage was needed.
Replays: `tests/pieceReplay1213.test.ts` (Minuet, fixture `tests/fixtures/minuetSession-2026-12-13.json`) and
`tests/pieceReplayInMay1213.test.ts` (In May, fixture `tests/fixtures/inMaySession-2026-12-13.json`). Neither fixture
holds personal ids.

## תקציר

- **באג הקצב (תוקן):** הקצב שבחרת ביד נשמר כמספר שנתות מעל הקצב של המאמן, ונשאר עד שלחצת "קצב המאמן". לכן הוא נוסף לכל צעד הבא של המאמן.
- **מה זה עשה במינואט:** העלית את הריצה המלאה ב־4 שנתות, מ־♩110 ל־♩126. בצעד הבא המאמן ביקש ♩140 בתיבות 8–9, והטייק רץ ב־♩168. זה בדיוק 120% מהיעד, התקרה של הבורר. אחר כך: ♩135→♩138 ו־♩140→♩144 (שנתה אחת).
- **התיקון:** בחירה ידנית חלה רק על הטייק שבחרת בו ועל החזרות שלו באותו צעד. כשהמאמן קובע צעד חדש, הבחירה מתאפסת, והטייק מתחיל בדיוק בקצב שהוכרז.
- ריצה נקייה בקצב שהעלית עדיין נספרת כראיה.
- **מינואט, התקדמות:** הריצה המלאה עלתה מ־♩122 אתמול ל־♩137 היום. זה 98% מ־♩140, וכל הריצות היו נקיות.
- **In May:** ריצה מלאה נקייה ב־♩96 (אתגר, בדיוק היעד) וב־♩112 (בקצב שלך, 117%) לא נספרו. בדיקת הריצה המלאה דילגה על כל אתגר ועל כל טייק בקצב עצמי.
- **In May, התיקון:** הריצות האלה נספרות עכשיו. יש שורה שאומרת את זה, וכרטיס חגיגה חד־פעמי בפעם הראשונה.
- **In May, תיבה 5:** היא באמת נכשלה בטייק ההוא: 2 צלילים שגויים ו־2 חסרים. אבל זה קרה ב־♩112 שנגרר מהבחירה הידנית, ולא בקצב ♩96 של המאמן. זה אותו באג.
- **כלל "נלמדה" לא שונה (מוקפא):** צריך שתי ריצות נקייות בשני אימונים. היצירה עומדת עכשיו על אחת משתיים.
- **הצעות לאישור:** ראו §7.

## 1. Minuet: the session, take by take

Target ♩140. Played bars 1–64 (repeats written out). 10 takes, 06:43–07:11 UTC (two screen sessions: 3 takes, then 7),
9 clean. "Coach's ask" is the scheduler's tempo before the take, from the replay (a visit forced onto the real bars
where the rebuilt opening differs; ±3 % at the opening).

| # | UTC | Bars | Coach's ask | Played | Own marks | Result |
|---|---|---|---|---|---|---|
| 1 | 06:43:41 | 32–33 | (opening visit) | 126 | – | clean (cold) |
| 2 | 06:44:05 | 32–33 | 130 | 130 | – | clean |
| 3 | 06:44:16 | 32–33 | 134 | 134 | – | clean |
| 4 | 06:47:06 | 1–64 | **110** | **126** | **+4** (set by hand) | clean |
| 5 | 06:48:24 | 8–9 | **≈136–140** | **168** | +4 carried (the 120 % cap) | missed: bar 8, D5 for A4 |
| 6 | 06:48:33 | 8–9 | ≈139–140 | **168** | +4 carried | clean |
| 7 | 07:05:57 | 1–64 | 126 | 132 | +1 (he lowered it) | clean |
| 8 | 07:06:43 | 12–13 | 135 | 138 | +1 carried | clean |
| 9 | 07:06:49 | 12–13 | **140** | **144** | +1 carried | clean |
| 10 | 07:11:01 | 1–64 | 137 | 137 | 0 ("Coach's tempo") | clean (1 wrong, 1 missing: passed) |

**What the owner saw.** After take 4 the coach's line was "Clean at ♩126, your tempo." That is the "126" he remembers.
The next brief named the coach's tempo for bars 8–9. The stepper and the take both used the carried +4 marks (♩168).
Takes 5–6 and 8–9 are the carry-over. Take 7 is the run after he stepped the choice down to +1.

## 2. The tempo bug: cause and fix

- **Cause.** `useOwnSteps` (src/ui/OwnTempo.tsx) kept the choice as metronome marks over the coach's ask, per screen and on
  this device, until "Coach's tempo" (owner rule of 2026-12-10/11). `pieceOwnTask` applied those marks to *every* next
  ask, so a raise on one take became an offset on all the takes after it. The brief (`briefOf`, from the coach's raw task)
  said the coach's tempo, and the take ran at ask + marks.
- **Fix (owner rule 2026-12-13).**
  - The choice is anchored to the ask it was made on: `ownAnchor` = bars + ♩, and `anchoredSteps`.
  - It holds for that take and for repeats at the same step.
  - It drops as soon as the coach names a new step (new bars or a new tempo), on screen and in storage.
  - A tap during a take applies to the next take served.
  - A choice stored before this change has no anchor and is dropped.
  - Engine untouched: a clean raised take is still a self-announced challenge, recorded as a clean take at the tempo
    played. The log shows takes 4, 6, 7, 8, 9 as clean at 126/168/132/138/144.
- **Scope.** The piece screen only. The other modules with the same control (Drills, licks, Encore) keep the screen-wide
  choice (proposal 1).

## 3. Minuet: progress and the tempo path

- Whole runs, clean:
  - 12-10: ♩85–91
  - 12-11: ♩90–108
  - 12-12: ♩99 → 122
  - 12-13: ♩126 (own) → 132 (own) → **137 (coach)**
- 137 is 98 % of the target. The first counted full run needs ♩140.
- Passages are ahead of the whole run, which is expected now that every bar is in: 32–33 clean to ♩134, 8–9 clean at ♩168,
  12–13 clean at ♩144.
- Stall: none in the engine. The gap from 06:48 to 07:05 (17 min) is off the instrument; the two take groups are logged as
  two screen sessions.
- After the fix, takes 5, 6, 8 and 9 would have started at the coach's ♩136–140. The owner's own raise on take 4 stays
  as evidence.

## 4. In May: why the clean run above the target was not recognised

Target ♩96, 32 bars, every part open since today's first take. The session, 07:23–07:29 UTC:

| UTC | Bars | ♩ | Kind | Result |
|---|---|---|---|---|
| 07:23–07:24 | 29–32 | 77 → 84 → 87 | visit (last part) | clean ×3 |
| 07:26:02 | 1–32 | 77 | whole run | clean |
| 07:27:16 | 1–32 | **96** | **coach's challenge** | **clean** (at the target) |
| 07:27:35 | 24–25 | 112 | own tempo | clean |
| 07:28:48 | 1–32 | **112** | **own tempo** | **clean** (117 % of the target) |
| 07:29:01 | 4–5 | 112 | own tempo (carried) | missed: bar 5, 2 wrong + 2 missing |

- **Cause.** The whole-run check in `coach.ts recordRep` required `!chal && !own`. Both clean whole runs at or above the
  target were one of those, so:
  - neither got the `full` mark;
  - no `fullRun` event fired;
  - the line was the challenge's or the own take's ("Challenge passed — clean at ♩96", "Clean at ♩112, your tempo");
  - the stage summary's whole-run tempo also ignored own runs.

  None of the other suspects was involved:
  - The completion target was the right one (♩96).
  - The music gate does not apply at this piece's level.
  - There is no stale trouble-bar list in the loop. The next visit is the scheduler's choice (§5).
- **Fix.** A clean whole-piece run at or above the target counts whoever chose the tempo (a clean take is evidence at the
  tempo played).
  - Its event carries the tempo, the target and `first`.
  - The line names the tempo against the target and what is left: "The whole piece clean at ♩112, above the ♩96 target.
    One more clean run in another session and it is learned."
  - A second run on the same day says "again… the next one that counts: in another session".
  - The piece's first such run, and the piece learned, show a one-time card in the games' and recap's celebration
    language (barline + Toni, one title, one line, Continue; no emoji, no confetti).
  - `pieceStageSummary` now counts own runs for `cur`.
- **Not changed: "learned".** The coordinator asked that one such run mark the piece learned. The rule is frozen and
  owner-approved:
  - LEARN_RUNS = 2 clean runs at the target, in two sessions.
  - The repertoire definition D11: two days with one cold run, or one cold run at ≥ 120 %.
  - The ♩112 run is 117 % and not cold, so even D11's margin does not apply.
  - The piece now stands at 1 of 2, stage 'tempo', `runsLeft` 1. See proposal 3.

## 5. In May: "sent back to fix a bar I played well"

- **The next visit was the scheduler's weakest-bar visit.** After the clean ♩96 run the coach chose bars 5–8, "Weakest now",
  for bar 5. Bar 5 was estimated at ≈♩113, above the ♩96 target, but it was still the lowest written bar. The loop always
  serves something, and nothing tells it that a piece clean at the target today has nothing left to fix this session.
- **Bar 5 was really wrong in the take that followed.** Bars 4–5 at ♩112:
  - bar 5 had 2 wrong and 2 missing notes; the take's accuracy was 0.67;
  - the judge's line was "Bar 5: notes were missing — slower, every note."
  - That take was at the hand-raised ♩112 carried into the coach's next step (§2), not the coach's ♩96.
  - With the fix it would have started at the coach's tempo.
- **Tried and backed out:** "keep runs". After the day's full run, serve only whole runs at the target, with no visits.
  It breaks four no-stall principles in the sweep:
  - I2: the same take more than 4 times;
  - I10: a challenge in every session;
  - I14: branch predicates;
  - I25: expert pacing.

  It needs a design decision (proposal 2), not a patch.

## 6. Tests

- `tests/pieceReplay1213.test.ts`:
  - the anchoredSteps rules;
  - the 12-13 Minuet session: the coach's ask vs the played tempo for every take;
  - the fixed screen starts every take after the raise at the coach's ask;
  - the raised clean takes are still logged as evidence.
- `tests/pieceReplayInMay1213.test.ts`:
  - the ♩96 challenge is the first full run (line + celebration);
  - the ♩112 own run says "again";
  - stage summary: 1 run left, whole run ♩112;
  - bar 5's real errors.
- Piece suite run: piece*, pieceReplay*, pieceMinuet*, pieceStage, practiceNoStall, challengeEverywhere, ownTempoSweep.
  All green.

## 7. Proposals (not built; for approval)

1. **The same anchor in every module with the own-tempo control**: Drills (both coaches), licks, Encore. The owner's rule
   reads as general: "when the coach names a tempo, the take starts at exactly that tempo". It is one hook, `useOwnSteps`
   with an anchor per module.
2. **After the day's counted full run, no weakest-bar visits on bars already over the target.** Options:
   - (a) climbing whole runs above the target, each clean run up one mark to the 120 % cap, with challenges still allowed
     (keeps "challenge rises without rank" and the no-stall sweep);
   - (b) a "done for today" end: "the whole piece is at the target; the run that learns it is next session".

   Either needs the sweep's I2/I10/I25 read for this state.
3. **Learned rule (owner decision; the rule is frozen).** If one clean in-session run well over the target should learn a
   piece, the minimal change is the existing D11 margin without the cold condition (≥ 120 % in any take). Today's ♩112
   (117 %) would still not pass it.
4. **The own-take line names the next tempo.** "Clean at ♩126, your tempo. Next: the coach's ♩140." The owner read the
   current line as the coach announcing ♩126.
5. **Minuet next session.** The whole run should open as the F6 warm-up and go straight back to ♩137. Two clean runs at
   ♩140 in two sessions learn it, and at 98 % that is plausibly this week.
